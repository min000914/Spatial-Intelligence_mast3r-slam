#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)
upstream="$root/.experiment/MASt3R-SLAM"
python="$root/.experiment/venv/bin/python"
dataset="$root/.experiment/datasets/tum/rgbd_dataset_freiburg1_room"
downloads="$root/.experiment/downloads"
run_id="${1:?Usage: bash experiment/run_demo.sh RUN_ID [FRAME_LIMIT] [SUBSAMPLE]}"
limit="${2:-0}"
subsample="${3:-2}"

if [[ ! "$run_id" =~ ^[A-Za-z0-9_-]+$ || ! "$limit" =~ ^[0-9]+$ || ! "$subsample" =~ ^[12]$ ]]; then
  echo 'Use an alphanumeric run ID, a nonnegative frame limit and a subsample of 1 or 2.' >&2
  exit 2
fi

cd "$upstream"
commit=$(git rev-parse HEAD)
if [[ "$commit" != e6f4e3d474fad0e11f561482012be864ba8c3f17 ]]; then
  echo 'The recording patch expects the upstream commit documented in experiment/README.md.' >&2
  exit 2
fi

patch="$root/experiment/upstream-trace.patch"
if git apply --check "$patch" 2>/dev/null; then
  git apply "$patch"
elif ! git apply --reverse --check "$patch"; then
  echo 'The upstream checkout differs from the recording patch.' >&2
  exit 2
fi

for name in MASt3R_ViTLarge_BaseDecoder_512_catmlpdpt_metric{.pth,_retrieval_trainingfree.pth,_retrieval_codebook.pkl}; do
  if [[ ! -s "$downloads/$name" ]]; then
    echo "Missing checkpoint $name" >&2
    exit 2
  fi
done
if [[ ! -e checkpoints ]]; then
  ln -s "$downloads" checkpoints
fi

output="$root/.experiment/runs/$run_id"
mkdir -p "$(dirname "$output")"
mkdir "$output"
cfg=config/eval_no_calib.yaml
if [[ "$subsample" == 1 ]]; then
  cfg="$output/full-rate.yaml"
  printf 'inherit: "config/eval_no_calib.yaml"\ndataset:\n  subsample: 1\n' > "$cfg"
fi

export PYTHONPATH="$root/experiment${PYTHONPATH:+:$PYTHONPATH}"
export SLAMDUNK_TRACE_DIR="$output/trace"
export OPENBLAS_NUM_THREADS=1
export OMP_NUM_THREADS=2
"$python" - "$output/provenance.json" "$commit" "$subsample" "$limit" "$run_id" <<'PY'
import json
import sys
from pathlib import Path

import torch
import mast3r_slam_backends

output, commit, subsample, limit, run = sys.argv[1:]
gpu = torch.cuda.get_device_name()
print(f'Running on {gpu}, PyTorch {torch.__version__}, CUDA {torch.version.cuda}', flush=True)
metadata = dict(sequence='TUM RGB-D · freiburg1_room', run=run, commit=commit, gpu=gpu,
                pytorch=torch.__version__, cuda=torch.version.cuda, calibration=False,
                subsample=int(subsample), frameLimit=int(limit))
Path(output).write_text(json.dumps(metadata, ensure_ascii=False) + '\n')
PY

"$python" -u main.py --dataset "$dataset" --config "$cfg" --no-viz --save-as "$run_id" --demo-frames "$limit"
