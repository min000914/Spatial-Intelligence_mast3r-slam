(() => {
  const demo = window.SLAMDUNK_DEMO;
  if (!demo || !demo.frames.length) return;

  const { frames, metadata, loopIndex } = demo;
  const card = document.querySelector('#replay-card');
  const slider = document.querySelector('#replay-time');
  const position = document.querySelector('#replay-position');
  const playButton = document.querySelector('#replay-play');
  const loopButton = document.querySelector('#replay-loop');
  const panel = document.querySelector('#replay-views');
  const stateLabel = document.querySelector('#replay-state');
  const rgb = document.querySelector('#replay-rgb');
  const map = document.querySelector('#replay-map');
  const mapCaption = document.querySelector('#replay-map-caption');
  const stageButtons = document.querySelectorAll('[data-stage]');
  const stageTitle = document.querySelector('#replay-stage-title');
  const stageDescription = document.querySelector('#replay-stage-description');
  const stageFigure = document.querySelector('#replay-stage-figure');
  const stageImage = document.querySelector('#replay-stage-image');
  const stageCaption = document.querySelector('#replay-stage-caption');
  const leftLabel = document.querySelector('#replay-left-label');
  const rightLabel = document.querySelector('#replay-right-label');
  const paperLink = document.querySelector('#replay-paper-section');
  const rayLink = document.querySelector('#replay-ray-link');
  const source = 'https://openaccess.thecvf.com/content/CVPR2025/papers/Murai_MASt3R-SLAM_Real-Time_Dense_SLAM_with_3D_Reconstruction_Priors_CVPR_2025_paper.pdf';
  const last = frames.length - 1;
  const number = new Intl.NumberFormat('ko-KR');
  const status = {
    init: '첫 프레임으로 지도 초기화',
    tracked: '자세 추적 완료',
    lost: '추적 유실',
    reloc: '재위치 추정 중',
    relocalized: '재위치 추정 완료',
  };
  const stages = {
    pair: {
      title: '비교할 두 RGB 프레임', page: 3, paper: '논문 §3.1',
      description: '연속 영상에서 현재 프레임을 활성 키프레임과 비교한다. 키프레임은 이전 관측을 대표하며, 여러 현재 프레임에 재사용된다.',
      labels: (frame) => [`키프레임 #${frame.keyframe}`, `현재 프레임 #${frame.id}`],
      caption: () => '왼쪽은 기준 사진, 오른쪽은 현재 사진이다. 추적 코드는 현재 사진을 첫 입력, 기준 사진을 두 번째 입력으로 사용한다.',
    },
    pointmaps: {
      title: '픽셀을 공통 좌표계의 3D 점으로', page: 3, paper: '논문 §3.1',
      description: 'MASt3R는 각 영상의 픽셀에 3D 좌표를 예측한다. 두 예측을 현재 카메라의 좌표계에 표현하면 위치와 광선 방향을 비교할 수 있다.',
      labels: (frame) => [`키프레임 #${frame.keyframe}의 예측`, `현재 프레임 #${frame.id}의 예측`],
      caption: () => '같은 방향과 축척에서 본 두 pointmap. 각 점의 색은 해당 RGB 픽셀에서 가져왔다.',
    },
    matches: {
      title: '광선과 특징으로 찾은 대응점', page: 3, paper: '논문 §3.2 · Fig. 2',
      description: '선 하나는 두 사진에서 같은 표면을 보았다고 추정한 픽셀 한 쌍이다. 방향으로 후보를 찾고 주변 특징으로 다듬은 뒤, 유효한 쌍을 자세 추정에 쓴다.',
      labels: (frame) => [`키프레임 #${frame.keyframe}`, `현재 프레임 #${frame.id}`],
      caption: (frame) => `자세 추정에 사용한 유효 대응 ${number.format(frame.matchCount)}개 중 화면에 고르게 분포한 일부를 선으로 표시했다.`,
    },
    fusion: {
      title: '같은 키프레임 픽셀의 3D 위치 갱신', page: 5, paper: '논문 §3.3 · 식 (8)',
      description: '키프레임의 한 픽셀에는 기존 3D 위치가 저장돼 있다. 그 픽셀에 대한 새 예측을 키프레임 좌표계로 옮겨 두 위치의 신뢰도 가중 평균을 구한다.',
      labels: (frame) => [`키프레임 #${frame.keyframe} · 융합 전`, `키프레임 #${frame.keyframe} · 융합 후`],
      caption: () => '같은 좌표계와 축척에서 비교한 융합 전후. 오른쪽 연두색 점은 추정한 현재 카메라 위치다.',
    },
    loop: {
      title: '재방문 연결로 키프레임 궤적 조정', page: 4, paper: '논문 §3.4–3.5 · Fig. 3',
      description: '새 키프레임이 과거 장소를 다시 보면 후보를 검색한다. 대응점으로 검증된 연결을 그래프에 더하고 키프레임 자세를 함께 최적화한다.',
      labels: () => ['전역 최적화 직전', '전역 최적화 직후'],
      caption: (frame) => `보라색은 이번에 채택된 연결이다. ${frame.loopEdges.map(([from, to]) => `프레임 #${from} ↔ #${to}`).join(', ')}. 최적화 전후 키프레임 위치 변화의 최댓값은 추정 좌표계에서 ${frame.poseShift.toFixed(3)}이다.`,
    },
  };

  const assets = './assets/replay/';
  const loads = new Map();
  let index = 0;
  let stage = 'pair';
  let revision = 0;
  let playing = false;
  let timer;

  function loadAsset(name) {
    if (!name) return Promise.resolve();
    if (!loads.has(name)) {
      const pending = new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve();
        image.onerror = () => reject(new Error(name));
        image.src = assets + name;
      }).catch((error) => {
        loads.delete(name);
        throw error;
      });
      loads.set(name, pending);
    }
    return loads.get(name);
  }

  function setImage(element, name, alt) {
    element.src = assets + name;
    element.alt = alt;
  }

  function missingStage(frame, selectedStage) {
    if (selectedStage === 'loop') {
      if (frame.candidateCount) return `후보 ${frame.candidateCount}개를 검사했다. 이 시점에 새로 채택된 재방문 연결은 없다.`;
      return '이 시점에는 새 재방문 연결이 기록되지 않았다.';
    }
    return '이 시점은 추적 상태를 회복하는 구간이다. 정상 추적 중에 계산하는 두 영상의 중간 결과는 다른 시점에서 확인할 수 있다.';
  }

  function stop() {
    playing = false;
    window.clearTimeout(timer);
    playButton.textContent = index === last ? '처음부터 재생' : '재생';
  }

  function advance() {
    if (index === last) {
      stop();
      return;
    }
    const next = frames[index + 1];
    Promise.all([loadAsset(next.rgb), loadAsset(next.map), loadAsset(next[stage])]).catch(() => {});
    timer = window.setTimeout(() => {
      index += 1;
      render();
    }, Math.max(70, (next.time - frames[index].time) * 1000));
  }

  async function render() {
    const request = ++revision;
    window.clearTimeout(timer);
    const frame = frames[index];
    const selected = stages[stage];
    const asset = frame[stage];
    slider.value = index;
    slider.setAttribute('aria-valuetext', `${frame.time.toFixed(2)}초, 프레임 ${frame.id}`);
    position.value = `${frame.time.toFixed(2)} / ${frames[last].time.toFixed(2)} s`;
    for (const button of stageButtons) button.setAttribute('aria-pressed', button.dataset.stage === stage);
    panel.setAttribute('aria-busy', 'true');
    stateLabel.textContent = `프레임 #${frame.id} · 불러오는 중`;
    try {
      await Promise.all([loadAsset(frame.rgb), loadAsset(frame.map), loadAsset(asset)]);
    } catch {
      if (request !== revision) return;
      stop();
      panel.setAttribute('aria-busy', 'false');
      stateLabel.textContent = '이 시점의 이미지를 불러오지 못했습니다. 시간 위치를 다시 선택해 주세요.';
      return;
    }
    if (request !== revision) return;

    setImage(rgb, frame.rgb, `프레임 #${frame.id}의 실제 사무실 RGB 영상`);
    setImage(map, frame.map, `프레임 #${frame.id} 시점의 컬러 점군과 키프레임 궤적`);
    mapCaption.textContent = index === last ? `최종 컬러 점군과 키프레임 ${metadata.keyframes}개의 궤적` : '누적 점군과 키프레임 궤적';
    const event = frame.loop ? ` · 재방문 연결 ${frame.loopEdges.length}개 채택` : '';
    stateLabel.textContent = `프레임 #${frame.id} · ${status[frame.status]}${event}`;
    stageTitle.textContent = selected.title;
    if (frame.status === 'init' && !asset) {
      stageTitle.textContent = '첫 사진 한 장으로 기준 지도 만들기';
      stageDescription.textContent = '첫 사진을 양쪽 입력으로 사용해 초기 포인트맵과 그 신뢰도를 저장한다. 다음 시점부터 새 사진을 이 키프레임과 비교한다.';
    } else {
      stageDescription.textContent = asset ? selected.description : missingStage(frame, stage);
    }
    stageFigure.hidden = !asset;
    if (asset) {
      const [left, right] = selected.labels(frame);
      leftLabel.textContent = left;
      rightLabel.textContent = right;
      stageCaption.textContent = selected.caption(frame);
      setImage(stageImage, asset, `${selected.title}. 왼쪽 ${left}, 오른쪽 ${right}.`);
    }
    if (frame.status === 'init' && !asset) {
      paperLink.href = 'https://openaccess.thecvf.com/content/CVPR2025/supplemental/Murai_MASt3R-SLAM_Real-Time_Dense_CVPR_2025_supplemental.pdf#page=2';
      paperLink.textContent = '보충자료 §9 · 초기화';
    } else {
      paperLink.href = `${source}#page=${selected.page}`;
      paperLink.textContent = selected.paper;
    }
    rayLink.hidden = stage !== 'matches';
    panel.setAttribute('aria-busy', 'false');
    if (playing) advance();
  }

  slider.max = last;
  slider.addEventListener('input', () => {
    index = slider.valueAsNumber;
    stop();
    render();
  });
  playButton.addEventListener('click', () => {
    if (playing) {
      stop();
      return;
    }
    if (index === last) index = 0;
    playing = true;
    playButton.textContent = '일시정지';
    render();
  });
  document.querySelector('#replay-last').addEventListener('click', () => {
    index = last;
    stop();
    render();
  });
  if (loopIndex !== null) {
    loopButton.hidden = false;
    loopButton.addEventListener('click', () => {
      index = loopIndex;
      stage = 'loop';
      stop();
      render();
    });
  }
  for (const button of stageButtons) {
    button.addEventListener('click', () => {
      stage = button.dataset.stage;
      render();
    });
  }
  for (const link of document.querySelectorAll('a[href="#matching"]')) {
    link.addEventListener('click', () => { document.querySelector('#matching').open = true; });
  }
  document.querySelector('#replay-metadata').textContent =
    `${metadata.sequence}의 전체 RGB 목록을 공식 구현으로 실행했다. 처리한 첫 프레임부터 마지막 프레임까지 ${frames[last].time.toFixed(1)}초다. RGB 프레임을 ${metadata.subsample}장마다 1장씩 처리했고 카메라 내부 보정값은 입력하지 않았다. ${metadata.gpu} · PyTorch ${metadata.pytorch} · CUDA ${metadata.cuda}.`;
  document.querySelector('#replay-source').href = `https://github.com/rmurai0610/MASt3R-SLAM/tree/${metadata.commit}`;
  card.hidden = false;
  render();
})();
