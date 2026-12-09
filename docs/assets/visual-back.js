(() => {
  const base = './assets/method-photos/';
  const selection = document.getElementById('bv-reused');
  if (selection) {
    const lesson = selection.closest('.bv-lesson');
    const previousMatches = 40;
    function updateSelection() {
      const duplicates = selection.valueAsNumber;
      const unique = previousMatches - duplicates;
      const smaller = Math.min(previousMatches, unique) / 100;
      lesson.querySelector('[data-bv-unique]').textContent = String(unique);
      const cells = lesson.querySelector('[data-bv-cells]');
      cells.style.setProperty('--rows', Math.floor(unique / 10) * 10 + '%');
      cells.style.setProperty('--rest', unique % 10 * 10 + '%');
      lesson.querySelector('#bv-repeat-value').value = duplicates + '회';
      selection.setAttribute('aria-valuetext', duplicates + '회');
      lesson.querySelector('[data-bv-fraction]').textContent = unique + ' ÷ 100 = ' + smaller.toFixed(2);
      lesson.querySelector('[data-bv-decision]').textContent = smaller < 0.333
        ? '0.333 미만 → 현재 사진을 새 키프레임으로 등록'
        : '0.333 이상 → 기존 키프레임을 계속 사용';
    }
    selection.addEventListener('input', updateSelection);
    updateSelection();
    lesson.querySelector('[data-bv-key-control]').hidden = false;
  }

  function activateChoices(selector, apply) {
    const group = document.querySelector(selector);
    if (!group) return;
    const buttons = Array.from(group.querySelectorAll('button'));
    buttons.forEach(button => {
      button.addEventListener('click', () => {
        for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
        apply(button);
      });
    });
    group.hidden = false;
  }

  const loopFrames = {
    '73': ['과거 키프레임', '2.44초', '바닥의 원형 물체와 오른쪽의 검은 의자가 보이는 과거 프레임 #73'],
    '89': ['과거 키프레임', '2.97초', '오른쪽 의자와 바닥 물체를 다시 포착한 과거 프레임 #89'],
    '1068': ['바로 전 키프레임', '35.67초', '현재 사진보다 조금 앞선 실내 시점 #1068']
  };
  activateChoices('[data-bv-loop-controls]', button => {
    const id = button.dataset.bvLoop;
    const [kind, time, alt] = loopFrames[id];
    const image = document.getElementById('bv-loop-a');
    image.src = base + 'back-room-' + id + '.webp';
    image.alt = alt;
    document.getElementById('bv-loop-a-cap').textContent = kind + ' #' + id + ' · ' + time;
  });

  // Camera centers saved by the graph solver at the #1078 update.
  const poseFrames = {
    '0': { time: '0.00초', before: [0, 0, 0], after: [0, 0, 0], alt: '첫 키프레임 #0의 실제 작업실 사진' },
    '651': { time: '21.74초', before: [-6.106132, 0.50489974, -1.3097218], after: [-6.134439, 0.4998706, -1.3112389], alt: '처리 프레임 #651의 실제 창가 사진' },
    '1078': { time: '36.005초', before: [0.40575087, -0.04435264, 0.23538366], after: [0.40453792, -0.03216228, 0.23920731], alt: '과거 장면과의 재방문 연결을 확인한 프레임 #1078의 사진' }
  };
  function positionText(xyz) {
    return xyz.map(value => value.toFixed(5).replace('-', '−')).join(', ');
  }
  activateChoices('[data-bv-pose-controls]', button => {
    const id = button.dataset.bvPose;
    const frame = poseFrames[id];
    const image = document.getElementById('bv-pose-image');
    image.src = base + 'back-room-' + id + '.webp';
    image.alt = frame.alt;
    document.getElementById('bv-pose-caption').textContent = '#' + id + ' · ' + frame.time + '에 촬영한 장면';
    document.getElementById('bv-before').textContent = positionText(frame.before);
    document.getElementById('bv-after').textContent = positionText(frame.after);
    const delta = Math.hypot(...frame.after.map((value, i) => value - frame.before[i]));
    document.getElementById('bv-pose-delta').textContent = delta.toFixed(5);
    const marker = document.getElementById('bv-selected-pose');
    marker.style.left = (Number(id) / 1078 * 100) + '%';
    marker.style.bottom = (delta / 0.03 * 100) + '%';
  });

  const views = { angle: '비스듬히 본', plan: '위에서 XZ 평면으로 본', side: 'XY 평면에 투영한' };
  activateChoices('[data-bv-view-controls]', button => {
    const view = button.dataset.bvView;
    const image = document.getElementById('bv-cloud-view');
    image.src = base + 'back-cloud-' + view + '.webp';
    image.alt = '팀이 촬영한 실내의 컬러 점군을 ' + views[view] + ' 그림. 금색 원은 같은 한 점의 화면 위치다.';
  });
})();
