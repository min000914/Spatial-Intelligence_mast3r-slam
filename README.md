# SLAMDunk · MASt3R-SLAM

공간지능특론 수업의 MASt3R-SLAM 논문 해설 페이지입니다. 한 대의 카메라에서 받은 연속 RGB 영상이 궤적과 밀집 지도로 이어지는 과정과, 광선 방향을 이용한 대응점 탐색을 설명합니다. [원논문](https://openaccess.thecvf.com/content/CVPR2025/papers/Murai_MASt3R-SLAM_Real-Time_Dense_SLAM_with_3D_Reconstruction_Priors_CVPR_2025_paper.pdf)

## 로컬에서 보기

`docs/index.html`을 브라우저로 열면 실습까지 사용할 수 있습니다. HTTP로 확인하려면 저장소 루트에서 아래 명령을 실행한 뒤 `http://localhost:8000`을 엽니다.

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

| 수정할 내용 | 파일 |
| --- | --- |
| 본문, 파이프라인 도식, 실험 표, 출처, 기여, 피드백 | [`docs/index.html`](docs/index.html) |
| 글꼴, 색상, 모바일 배치 | [`docs/assets/styles.css`](docs/assets/styles.css) |
| 표지의 합성 점군과 카메라 경로 | [`docs/assets/point-cloud.js`](docs/assets/point-cloud.js) |
| 광선 실습 계산과 값 표시 | [`docs/assets/ray-demo.js`](docs/assets/ray-demo.js) |

스타일과 스크립트는 `./assets/...` 상대경로를 사용합니다. GitHub Pages에서는 저장소 이름이 URL 경로에 붙습니다. Pretendard Variable 1.3.9 글꼴은 페이지와 함께 제공됩니다. [글꼴 원본](https://github.com/orioncactus/pretendard/tree/v1.3.9) · [OFL 라이선스](docs/assets/Pretendard-OFL.txt)

## GitHub Pages에 공개하기

1. 로컬 초안을 검토한 뒤 개인 계정에 빈 공개 저장소 `slamdunk-mast3r-slam`을 만듭니다. 로컬 `main`을 그 저장소의 `origin`에 연결해 푸시합니다.

   ```bash
   git remote add origin https://github.com/OWNER/slamdunk-mast3r-slam.git
   git push -u origin main
   ```

2. 저장소의 **Settings → Pages**에서 **Deploy from a branch**를 고르고 `main`과 `/docs`를 선택합니다. 표시된 Pages 주소를 로그인하지 않은 브라우저에서 열어 페이지와 에셋을 확인합니다. [GitHub Pages 배포 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages?apiVersion=2022-11-28)
3. **Settings → Collaborators**에서 팀원의 GitHub 아이디를 초대합니다. 각자 수정 브랜치를 만들고 PR에 변경 사항과 확인 내용을 적습니다. `main`에 병합되면 Pages에 반영됩니다. [공동 작업자 초대](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/repository-access-and-collaboration/inviting-collaborators-to-a-personal-repository)

과제 안내, 발표 원본, 로컬 논문 PDF는 `.gitignore`에 등록되어 있습니다. 공개할 때는 프로젝트 소스와 공개 가능한 실험 결과물을 커밋합니다.

## 실험 결과와 피드백 추가하기

현재 페이지의 Table 4·7은 원논문 보고값이고, 표지 점군과 광선 실습은 설명용입니다. 팀이 TUM 시퀀스를 실행한 뒤에는 결과를 별도 섹션에 추가하고, 데이터 시퀀스와 구간, 입력 조건, 환경, 실행 명령과 설정을 함께 기록합니다. 발표 피드백과 팀원별 작업은 페이지의 **출처와 기여**에서 실제 기록을 확인해 갱신합니다.
