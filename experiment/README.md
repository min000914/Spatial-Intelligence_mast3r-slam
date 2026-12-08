# Freiburg1 Room 실행 재현

페이지는 MASt3R-SLAM을 `freiburg1_room`의 전체 RGB 시퀀스에 실행해 만든 결과를 사용합니다. 공식 `eval_no_calib.yaml` 설정에서 RGB 프레임 두 장마다 한 장을 처리했고, 추론은 RTX 6000 Ada 한 장에서 Python 3.11, PyTorch 2.5.1, CUDA 12.1로 실행했습니다. [TUM RGB-D 데이터](https://webshare.cvg.cit.tum.de/g/rgbd/dataset/) · [고정한 MASt3R-SLAM 커밋](https://github.com/rmurai0610/MASt3R-SLAM/tree/e6f4e3d474fad0e11f561482012be864ba8c3f17)

## 준비

저장소 루트에서 공식 소스와 전체 서브모듈을 `.experiment/MASt3R-SLAM`에 받습니다. 프로젝트에서 사용한 CUDA 12.1 환경을 만드는 명령입니다.

```bash
mkdir -p .experiment/downloads .experiment/datasets/tum
git clone --recurse-submodules https://github.com/rmurai0610/MASt3R-SLAM.git .experiment/MASt3R-SLAM
git -C .experiment/MASt3R-SLAM checkout e6f4e3d474fad0e11f561482012be864ba8c3f17
git -C .experiment/MASt3R-SLAM submodule update --init --recursive
uv venv --python 3.11 .experiment/venv
uv pip install --python .experiment/venv/bin/python --index https://download.pytorch.org/whl/cu121 'torch==2.5.1' 'torchvision==0.20.1'
uv pip install --python .experiment/venv/bin/python 'setuptools==70.0.0' wheel ninja 'numpy==1.26.4' 'cython<3' 'opencv-python<4.12' packaging
CUDA_HOME=/usr/local/cuda-12.1 TORCH_CUDA_ARCH_LIST=8.9 MAX_JOBS=4 uv pip install \
  --python .experiment/venv/bin/python --no-build-isolation \
  -e .experiment/MASt3R-SLAM/thirdparty/mast3r -e .experiment/MASt3R-SLAM/thirdparty/in3d -e .experiment/MASt3R-SLAM
```

공식 README의 추론·검색 체크포인트 세 개를 `.experiment/downloads/`에 둡니다. TUM 아카이브에서 `rgbd_dataset_freiburg1_room/`을 `.experiment/datasets/tum/`에 풉니다. 이 실행은 `rgb.txt`와 `rgb/`를 사용합니다. [체크포인트 다운로드](https://github.com/rmurai0610/MASt3R-SLAM/tree/e6f4e3d474fad0e11f561482012be864ba8c3f17#installation) · [Freiburg1 Room 아카이브](https://cvg.cit.tum.de/rgbd/dataset/freiburg1/rgbd_dataset_freiburg1_room.tgz)

## 실행과 내보내기

`CUDA_VISIBLE_DEVICES`에 사용할 GPU 한 장을 지정합니다. 아래 예시의 `0`은 장치 번호입니다. 첫 번째 실행은 처리 프레임 48개로 설치와 기록을 확인하고, 두 번째 실행은 전체 시퀀스를 처리합니다.

```bash
CUDA_VISIBLE_DEVICES=0 bash experiment/run_demo.sh smoke 48
CUDA_VISIBLE_DEVICES=0 bash experiment/run_demo.sh freiburg1-room

run=.experiment/runs/freiburg1-room
result=.experiment/MASt3R-SLAM/logs/freiburg1-room/rgbd_dataset_freiburg1_room
OPENBLAS_NUM_THREADS=1 .experiment/venv/bin/python experiment/export_demo.py \
  "$run/trace" "$result.ply" "$result.txt" "$run/provenance.json" "$run/web"
```

실행 이름마다 별도의 결과 폴더가 생깁니다. 내보낸 `web/`의 내용이 `docs/assets/replay/`의 배포 파일입니다. `manifest.js`는 각 스냅샷의 시간, 현재 프레임과 키프레임 번호, 단계별 이미지 경로를 연결합니다. 정규 스냅샷 사이에 채택된 재방문 연결과 마지막 프레임도 기록합니다.

기록 패치는 추론·매칭·최적화 결과를 관찰합니다. 대응선은 추적 최적화에 사용된 대응점의 일부이고, 루프 그림의 보라색 선은 해당 백엔드 갱신에서 실제 채택된 비인접 키프레임 연결입니다. 점군 이미지는 표시용으로 표본을 뽑았으며, 최종 표지는 공식 PLY와 키프레임 궤적에서 그립니다. 이 실행의 정렬 전 위치는 단안 추정 좌표입니다.

TUM RGB-D 입력은 Sturm 외의 CC BY 4.0 자료입니다. 공식 MASt3R-SLAM에 적용하는 기록 패치는 업스트림 저작권 표시와 라이선스를 따릅니다. [TUM 데이터 라이선스](https://cvg.cit.tum.de/data/datasets/rgbd-dataset#license) · [MASt3R-SLAM 라이선스](UPSTREAM-LICENSE.md)
