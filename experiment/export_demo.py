"""Render a recorded MASt3R-SLAM run as small, static timeline assets."""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from plyfile import PlyData


MAP_SIZE = (840, 490)
PAIR_SIZE = (960, 360)


class View:
    def __init__(self, points, size, camera, route=None, roll=0):
        self.size = np.asarray(size)
        forward = np.asarray(camera) / np.linalg.norm(camera)
        right = np.cross([0, -1, 0], forward)
        right /= np.linalg.norm(right)
        down = np.cross(right, forward)
        angle = np.deg2rad(roll)
        cosine, sine = np.cos(angle), np.sin(angle)
        right, down = cosine * right - sine * down, sine * right + cosine * down
        self.basis = np.column_stack((right, down, forward))
        finite = points[np.isfinite(points).all(axis=1)]
        if not len(finite):
            finite = np.array([[-1, -1, -1], [1, 1, 1]])
        projected = (finite @ self.basis)[:, :2]
        lower, upper = np.quantile(projected, [0.01, 0.99], axis=0)
        if route is not None:
            path = (route @ self.basis)[:, :2]
            lower = np.minimum(lower, path.min(axis=0))
            upper = np.maximum(upper, path.max(axis=0))
        self.center = (lower + upper) / 2
        self.scale = min((self.size - 64) / np.maximum(upper - lower, 1e-5))

    def project(self, points):
        projected = points @ self.basis
        xy = (projected[:, :2] - self.center) * self.scale + self.size / 2
        return xy, projected[:, 2]

    def render(self, points, colors, route=None, cursor=None, edges=None):
        width, height = self.size
        pixels = np.empty((height, width, 3), dtype=np.uint8)
        pixels[:] = [17, 20, 32]
        pixels[16::24, 16::24] = [41, 46, 63]
        valid = np.isfinite(points).all(axis=1)
        xy, depth = self.project(points[valid])
        order = np.argsort(depth)[::-1]
        xy = np.rint(xy[order]).astype(int)
        colors = np.clip(colors[valid][order] * 0.9 + 22, 0, 255).astype(np.uint8)
        for dx, dy in ((0, 0), (0, 1), (1, 0)):
            x, y = xy[:, 0] + dx, xy[:, 1] + dy
            inside = (x >= 0) & (x < width) & (y >= 0) & (y < height)
            pixels[y[inside], x[inside]] = colors[inside]
        image = Image.fromarray(pixels)
        draw = ImageDraw.Draw(image)
        if route is not None and len(route):
            coordinates = [tuple(point) for point in self.project(route)[0]]
            if len(coordinates) > 1:
                draw.line(coordinates, fill='#171c28', width=6, joint='curve')
                draw.line(coordinates, fill='#d8fb91', width=3, joint='curve')
            for x, y in coordinates:
                draw.ellipse((x - 2, y - 2, x + 2, y + 2), fill='#e6ffa9')
            if edges is not None:
                for left, right in edges:
                    draw.line([coordinates[left], coordinates[right]], fill='#bf9eff', width=4)
        if cursor is not None:
            x, y = self.project(cursor[None])[0][0]
            draw.ellipse((x - 6, y - 6, x + 6, y + 6), fill='#deffa5', outline='#171c28', width=2)
        return image


def save(image, path):
    image.save(path, format='WEBP', quality=78, method=4)
    return path.name


def combine(first, second):
    image = Image.new('RGB', (first.width + second.width + 4, max(first.height, second.height)), '#292b3c')
    image.paste(first, (0, 0))
    image.paste(second, (first.width + 4, 0))
    return image


def image_pair(key, current, matches=None):
    height, width = current.shape[:2]
    scale = min(1, 448 / width)
    size = (round(width * scale), round(height * scale))
    first = Image.fromarray(key).resize(size, Image.Resampling.LANCZOS)
    second = Image.fromarray(current).resize(size, Image.Resampling.LANCZOS)
    image = combine(first, second)
    if matches is None:
        return image
    draw = ImageDraw.Draw(image)
    palette = ('#d8f995', '#a8c4ff', '#ffc1a4', '#e4b7ff')
    for number, (left, right) in enumerate(matches):
        p = ((left % width) * scale, (left // width) * scale)
        q = (first.width + 4 + (right % width) * scale, (right // width) * scale)
        color = palette[number % len(palette)]
        draw.line([p, q], fill=color, width=1)
        for x, y in (p, q):
            draw.ellipse((x - 2, y - 2, x + 2, y + 2), fill=color, outline='#182135')
    return image


def pointmap_pair(first, second, first_rgb, second_rgb, cursor=None):
    first = first.reshape(-1, 3)
    second = second.reshape(-1, 3)
    first_color = first_rgb[::6, ::6].reshape(-1, 3)
    second_color = second_rgb[::6, ::6].reshape(-1, 3)
    route = cursor[None] if cursor is not None else None
    view = View(np.concatenate((first, second)), (PAIR_SIZE[0] // 2, PAIR_SIZE[1]), (0.48, -0.32, -1.0), route)
    return combine(view.render(first, first_color), view.render(second, second_color, cursor=cursor))


def load_final(ply_path, trajectory_path):
    cloud = PlyData.read(ply_path)['vertex'].data
    cloud = cloud[::max(1, len(cloud) // 155_000)]
    points = np.column_stack([cloud[channel] for channel in ('x', 'y', 'z')])
    colors = np.column_stack([cloud[channel] for channel in ('red', 'green', 'blue')])
    trajectory = np.loadtxt(trajectory_path, ndmin=2)[:, 1:4]
    if not len(points) or not len(trajectory) or not np.isfinite(trajectory).all():
        raise ValueError('Expected a reconstructed point cloud and a finite trajectory')
    return points, colors, trajectory


def export(trace, ply, trajectory, provenance, directory):
    directory.mkdir(parents=True, exist_ok=True)
    points, colors, route = load_final(ply, trajectory)
    snapshots = sorted(trace.glob('frame-*.npz'))
    if len(snapshots) < 2:
        raise ValueError('Expected more than one recorded frame')
    view = View(points, MAP_SIZE, (0.65, -1.6, 0.6), route, roll=28)
    with np.load(snapshots[-1]) as last:
        final_image = save(view.render(points, colors, route, last.get('camera')), directory / 'final.webp')
    metadata = json.loads(provenance.read_text())
    metadata['keyframes'] = len(route)
    frames = []
    best_loop = None
    best_loop_gap = 0
    start = None
    for index, snapshot in enumerate(snapshots):
        with np.load(snapshot) as data:
            stamp = float(data['timestamp'])
            if start is None:
                start = stamp
            frame_id = int(data['frame_id'])
            prefix = f'f{frame_id:04}'
            frame = dict(id=frame_id, time=round(stamp - start, 3), timestamp=stamp, status=str(data['mode']))
            image = Image.fromarray(data['rgb'])
            frame['rgb'] = save(image, directory / f'{prefix}-rgb.webp')
            frame['map'] = final_image if index == len(snapshots) - 1 else save(
                view.render(data['points'], data['colors'], data['trajectory'], data.get('camera')),
                directory / f'{prefix}-map.webp',
            )
            if 'key_id' in data:
                current, key = data['rgb'], data['key_rgb']
                frame['keyframe'] = int(data['key_id'])
                frame['matchCount'] = int(data['match_count'])
                frame['pair'] = save(image_pair(key, current), directory / f'{prefix}-pair.webp')
                frame['matches'] = save(image_pair(key, current, data['matches']), directory / f'{prefix}-matches.webp')
                frame['pointmaps'] = save(
                    pointmap_pair(data['key_pointmap'], data['current_pointmap'], key, current),
                    directory / f'{prefix}-pointmaps.webp',
                )
                frame['fusion'] = save(
                    pointmap_pair(data['before_fusion'], data['after_fusion'], key, key, data['relative_position']),
                    directory / f'{prefix}-fusion.webp',
                )
            if 'candidate_ids' in data:
                frame['candidateCount'] = len(data['candidate_ids'])
            edges = data.get('loop_edges')
            if edges is not None and len(edges):
                ids = data['graph_ids']
                frame['loopEdges'] = ids[edges].tolist()
                gap = max(frame_id - other for other, _ in frame['loopEdges'])
                if gap > best_loop_gap:
                    best_loop, best_loop_gap = index, gap
                before, after = data['before_solve'], data['after_solve']
                frame['poseShift'] = round(float(np.linalg.norm(after - before, axis=1).max()), 5)
                positions = np.concatenate((before, after))
                local_view = View(positions, (480, 350), (0.36, -1.0, -0.32), positions)
                empty = np.empty((0, 3))
                frame['loop'] = save(combine(
                    local_view.render(empty, empty, before, edges=edges),
                    local_view.render(empty, empty, after, edges=edges),
                ), directory / f'{prefix}-loop.webp')
            frames.append(frame)
    if any(a['time'] >= b['time'] for a, b in zip(frames, frames[1:])):
        raise ValueError('Timeline timestamps must strictly increase')
    bundle = dict(metadata=metadata, final=final_image, loopIndex=best_loop, frames=frames)
    (directory / 'manifest.js').write_text(
        'window.SLAMDUNK_DEMO = ' + json.dumps(bundle, ensure_ascii=False, separators=(',', ':')) + ';\n',
    )
    print(f'Exported {len(frames)} observed timestamps and {sum("loop" in frame for frame in frames)} loop events.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for argument in ('trace', 'ply', 'trajectory', 'provenance', 'directory'):
        parser.add_argument(argument, type=Path)
    args = parser.parse_args()
    export(args.trace, args.ply, args.trajectory, args.provenance, args.directory)
