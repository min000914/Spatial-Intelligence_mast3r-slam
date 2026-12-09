# SLAMDunk · MASt3R-SLAM

공간지능특론 수업의 MASt3R-SLAM 논문 해설 페이지입니다. 한 대의 카메라에서 받은 연속 RGB 영상이 궤적과 밀집 지도로 이어지는 과정과, 광선 방향을 이용한 대응점 탐색을 설명합니다. [원논문](https://openaccess.thecvf.com/content/CVPR2025/papers/Murai_MASt3R-SLAM_Real-Time_Dense_SLAM_with_3D_Reconstruction_Priors_CVPR_2025_paper.pdf)

## 로컬에서 보기

내 컴퓨터에 복제한 경우 `docs/index.html`을 브라우저로 열면 실습까지 사용할 수 있습니다. HTTP로 미리 보려면 저장소 루트에서 아래 명령을 실행합니다.

```bash
python3 -m http.server 8765 --bind 127.0.0.1 --directory docs
```

- 내 컴퓨터에서 실행했다면 `http://localhost:8765`를 엽니다.
- VS Code Remote - SSH로 GPU 서버에서 실행했다면 명령 팔레트에서 `Forward a Port`를 실행하고 `8765`를 입력합니다. **Ports** 탭의 **Forwarded Address**를 내 컴퓨터 브라우저에서 엽니다. [VS Code Remote - SSH 포트 포워딩](https://code.visualstudio.com/docs/remote/ssh#_temporarily-forwarding-a-port)
- `Address already in use`가 나오면 `8765` 대신 빈 포트를 선택하고 같은 번호를 포워딩합니다.

| 수정할 내용 | 파일 |
| --- | --- |
| 본문, 방법 8단계, 실험 표, 출처와 기여 | [`docs/index.html`](docs/index.html) |
| 글꼴, 색상, 모바일 배치 | [`docs/assets/styles.css`](docs/assets/styles.css) |
| 실데이터 타임라인의 조작과 단계별 설명 | [`docs/assets/timeline.js`](docs/assets/timeline.js) |
| 최종 점군·궤적과 타임라인 이미지 생성 | [`experiment/README.md`](experiment/README.md) |
| 책상 모서리 실습과 가중 평균 | [desk-lab.js](docs/assets/desk-lab.js) · [화면 구성](docs/assets/desk-lab.css) |
| 휴대폰 영상 실험 그림 | [phone-run](docs/assets/phone-run/) · [단계별 사진과 점군](docs/assets/method-photos/) |
| 실제 픽셀의 C·Q 지도와 표본 | [confidence](docs/assets/confidence/) |
| 8단계의 조작과 수치 표시 | [1–4단계](docs/assets/visual-front.js) · [5–8단계](docs/assets/visual-back.js) |
| 광선 실습 계산과 값 표시 | [`docs/assets/ray-demo.js`](docs/assets/ray-demo.js) |

스타일과 스크립트는 `./assets/...` 상대경로를 사용합니다. GitHub Pages에서는 저장소 이름이 URL 경로에 붙습니다. Pretendard Variable 1.3.9 글꼴은 페이지와 함께 제공됩니다. [글꼴 원본](https://github.com/orioncactus/pretendard/tree/v1.3.9) · [OFL 라이선스](docs/assets/Pretendard-OFL.txt)

## GitHub Pages에 공개하기

팀 저장소의 GitHub Pages는 `main` 브랜치의 `/docs`를 사용합니다. 로컬에서 변경을 검토한 뒤 승인한 내용을 병합하면 [팀 프로젝트 페이지](https://min000914.github.io/Spatial-Intelligence_mast3r-slam/)에 반영됩니다.

## 실행 결과와 피드백 갱신하기

타임라인은 TUM RGB-D `freiburg1_room`을 팀이 실행한 결과입니다. 공식 코드의 출력과 함께 기록한 중간 결과에서 `docs/assets/replay/`의 웹용 이미지를 생성합니다. 실행 재현 방법과 데이터 출처는 [실험 안내](experiment/README.md)에 있습니다. Table 4·7은 원논문 보고값입니다. 표지와 방법 실습에는 RTX 4090 서버에서 처리한 팀 휴대폰 영상을 사용합니다. 신뢰도 지도는 현재 프레임 #1078과 짝지어 얻은 기준 키프레임 #1068의 512 × 288 출력입니다. 숫자 조회용 표본은 가로·세로 6픽셀 간격으로 보관합니다. 추적에 사용한 대응 수, 융합 전후의 좌표, 최종 점군의 크기는 해당 실행의 기록에서 가져왔습니다.
