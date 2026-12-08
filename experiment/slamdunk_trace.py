"""Read-only trace of selected intermediate results from an upstream SLAM run."""

import os
from pathlib import Path

import numpy as np
import torch


def rgb(frame):
    return (frame.uimg.cpu().numpy() * 255).round().clip(0, 255).astype(np.uint8)


def pointmap_image(points, height, width):
    return points.reshape(height, width, 3)[::6, ::6].cpu().numpy()


class Trace:
    def __init__(self, directory):
        self.directory = directory
        self.next_time = None

    @classmethod
    def from_environment(cls):
        path = os.environ.get("SLAMDUNK_TRACE_DIR")
        if not path:
            return None
        directory = Path(path)
        directory.mkdir(parents=True, exist_ok=True)
        return cls(directory)

    def snapshot(self, frame, timestamp, keyframes, mode, pair=None, final=False):
        event_path = self.directory / f"graph-{frame.frame_id:05}.npz"
        event = {}
        if event_path.is_file():
            with np.load(event_path) as data:
                event = dict(data)
        if self.next_time is None:
            self.next_time = timestamp
        on_interval = timestamp >= self.next_time
        if not (on_interval or len(event.get("loop_edges", [])) or final):
            return
        if on_interval:
            self.next_time += (int((timestamp - self.next_time) / 0.5) + 1) * 0.5

        image = rgb(frame)
        height, width = image.shape[:2]
        result = dict(frame_id=frame.frame_id, timestamp=timestamp, mode=mode, rgb=image)
        count = len(keyframes)
        key_ids = keyframes.dataset_idx[:count].cpu().numpy()
        poses = keyframes.T_WC[:count, 0].cpu().numpy()
        result['trajectory'] = poses[:, :3]
        if mode in ('init', 'tracked', 'relocalized'):
            current_pose = poses[-1] if key_ids[-1] == frame.frame_id else frame.T_WC.data.cpu().numpy().reshape(-1)
            result['camera'] = current_pose[:3]

        # Sample the actual canonical maps with the same transform and confidence cutoff as PLY export.
        stride = 8 if count <= 40 else 12
        cloud = []
        colors = []
        for index in range(count):
            keyframe = keyframes[index]
            points = keyframe.X_canon.reshape(height, width, 3)[::stride, ::stride].reshape(-1, 3)
            confidence = keyframe.get_average_conf().reshape(height, width)[::stride, ::stride]
            valid = confidence.reshape(-1).cpu().numpy() > 1.5
            cloud.append(keyframe.T_WC.act(points).cpu().numpy()[valid])
            colors.append(rgb(keyframe)[::stride, ::stride].reshape(-1, 3)[valid])
        points = np.concatenate(cloud)
        colors = np.concatenate(colors)
        valid = np.isfinite(points).all(axis=1)
        result.update(points=points[valid], colors=colors[valid])

        if pair is not None:
            keyframe, current_points, key_points, current_indices, used, before, after, relative = pair
            result.update(
                key_id=keyframe.frame_id,
                key_rgb=rgb(keyframe),
                current_pointmap=pointmap_image(current_points, height, width),
                key_pointmap=pointmap_image(key_points, height, width),
                before_fusion=pointmap_image(before, height, width),
                after_fusion=pointmap_image(after, height, width),
                relative_position=relative.data.cpu().numpy().reshape(-1)[:3],
            )
            key_pixels = torch.where(used.reshape(-1))[0]
            result['match_count'] = len(key_pixels)
            # One match per occupied cell keeps the visible lines spread across the keyframe.
            key_pixels = key_pixels.cpu().numpy()
            cells = (key_pixels // width * 5 // height) * 7 + (key_pixels % width * 7 // width)
            _, chosen = np.unique(cells, return_index=True)
            selected = key_pixels[chosen]
            result['matches'] = np.column_stack((selected, current_indices[selected.tolist()].cpu().numpy()))

        result.update(event)
        np.savez(self.directory / f"frame-{frame.frame_id:05}.npz", **result)

    def before_solve(self, graph, keyframes, candidates, index, previous_size):
        key_ids = keyframes.dataset_idx[:len(keyframes)].cpu().numpy()
        edges = zip(graph.ii[previous_size:].cpu().tolist(), graph.jj[previous_size:].cpu().tolist())
        prior_candidates = set(candidates) - {index, index - 1}
        accepted = [[left, right] for left, right in edges if left in prior_candidates and right == index]
        if not prior_candidates:
            return None
        return dict(
            graph_ids=key_ids,
            candidate_ids=key_ids[sorted(prior_candidates)],
            loop_edges=np.array(accepted, dtype=np.int32).reshape(-1, 2),
            before_solve=keyframes.T_WC[:len(keyframes), 0, :3].cpu().numpy(),
        )

    def after_solve(self, event, keyframes, index):
        if event is None:
            return
        after = keyframes.T_WC[:len(keyframes), 0, :3].cpu().numpy()
        np.savez(self.directory / f"graph-{int(event['graph_ids'][index]):05}.npz", after_solve=after, **event)
