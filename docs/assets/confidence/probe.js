(() => {
  const lab = document.getElementById('confidence-lab');
  const grid = window.SLAMDunkConfidence;
  if (!lab || !grid) return;

  const uInput = lab.querySelector('#score-u');
  const vInput = lab.querySelector('#score-v');
  const marks = lab.querySelectorAll('[data-score-point]');
  const modes = lab.querySelectorAll('[data-score-mode]');
  const heat = lab.querySelector('#score-heatmap');
  const views = {
    geometry: { title: '위치 신뢰도 C', scale: '낮음 1.0 · 높음 6.5 이상' },
    matching: { title: '매칭 신뢰도 Q', scale: '낮음 0 · 높음 16 이상' },
  };

  function formatScore(value) {
    if (value < 0.001) return value.toPrecision(3);
    return value.toFixed(4);
  }

  function displayPoint() {
    const u = uInput.valueAsNumber;
    const v = vInput.valueAsNumber;
    const index = (v / grid.stride) * grid.width + u / grid.stride;
    lab.style.setProperty('--score-x', ((u + 0.5) / 512) * 100 + '%');
    lab.style.setProperty('--score-y', ((v + 0.5) / 288) * 100 + '%');
    lab.querySelector('#score-address').textContent = '(' + u + ', ' + v + ')';
    lab.querySelector('#score-c').textContent = formatScore(grid.geometry[index]);
    lab.querySelector('#score-q').textContent = formatScore(grid.matching[index]);
    for (const button of marks) button.setAttribute('aria-pressed', String(button.dataset.scorePoint === u + ',' + v));
  }

  function selectPoint(u, v) {
    const quantize = (n, count) => grid.stride * Math.max(0, Math.min(count - 1, Math.round(n / grid.stride)));
    uInput.value = quantize(u, grid.width);
    vInput.value = quantize(v, grid.height);
    displayPoint();
  }

  for (const button of marks) {
    button.addEventListener('click', () => selectPoint(...button.dataset.scorePoint.split(',').map(Number)));
  }
  for (const surface of lab.querySelectorAll('[data-score-surface]')) {
    surface.addEventListener('click', event => {
      const bounds = surface.getBoundingClientRect();
      selectPoint((event.clientX - bounds.left) / bounds.width * 512 - 0.5,
        (event.clientY - bounds.top) / bounds.height * 288 - 0.5);
    });
  }
  for (const button of modes) {
    button.addEventListener('click', () => {
      const mode = button.dataset.scoreMode;
      heat.src = './assets/confidence/' + mode + '.png';
      heat.alt = '기준 사진의 픽셀별 ' + views[mode].title + ' 분포';
      lab.querySelector('#score-map-label').textContent = views[mode].title;
      lab.querySelector('#score-scale-label').textContent = views[mode].scale;
      for (const other of modes) other.setAttribute('aria-pressed', String(other === button));
    });
  }
  uInput.addEventListener('input', displayPoint);
  vInput.addEventListener('input', displayPoint);
  for (const group of lab.querySelectorAll('[data-score-control]')) group.hidden = false;
  displayPoint();
})();
