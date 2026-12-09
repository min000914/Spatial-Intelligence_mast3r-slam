(() => {
  function connect(id, callback) {
    const field = document.getElementById(id);
    if (!field) return;
    field.addEventListener('change', () => callback(field.selectedOptions[0]));
    field.closest('[data-vf-tools]').hidden = false;
  }

  const infer = document.getElementById('vf-infer');
  connect('vf-view', option => {
    const photo = infer.querySelector('[data-vf-rgb]');
    const points = infer.querySelector('[data-vf-pointmap]');
    const frame = option.dataset.frame;
    photo.src = './assets/method-photos/front-' + option.value + '.webp';
    photo.alt = '팀 촬영 프레임 #' + frame;
    points.src = './assets/method-photos/front-' + option.value + '-points.webp';
    points.alt = '프레임 #' + frame + '의 픽셀 배열에서 얻은 3D 점군';
    infer.querySelector('[data-vf-frame]').textContent = '사진 #' + frame;
    for (const key of ['xyz', 'c', 'q']) {
      infer.querySelector('[data-vf-' + key + ']').textContent = option.dataset[key];
    }
  });

  const match = document.getElementById('vf-match');
  connect('vf-match-choice', option => {
    const key = option.dataset.key.split(',').map(Number);
    const current = option.dataset.current.split(',').map(Number);
    for (const [name, [x, y], offset] of [['key', key, 0], ['current', current, 528]]) {
      const ring = match.querySelector('[data-vf-ring="' + name + '"]');
      ring.setAttribute('cx', x + offset);
      ring.setAttribute('cy', y);
      const loupe = match.querySelector('[data-vf-loupe="' + name + '"]');
      loupe.setAttribute('viewBox', [x - 38, y - 20, 76, 40].join(' '));
      loupe.querySelector('[data-vf-cross]').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
      match.querySelector('[data-vf-address="' + name + '"]').textContent = '(' + x + ', ' + y + ')';
    }
    for (const line of match.querySelectorAll('[data-vf-line] line')) {
      line.setAttribute('x1', key[0]);
      line.setAttribute('y1', key[1]);
      line.setAttribute('x2', current[0] + 528);
      line.setAttribute('y2', current[1]);
    }
    for (const key of ['qkey', 'qcurrent', 'weight']) {
      match.querySelector('[data-vf-' + key + ']').textContent = option.dataset[key];
    }
  });

  const pose = document.getElementById('vf-pose');
  connect('vf-pose-choice', option => {
    const [x, z] = option.value === 'first' ? [0.60, 0.80] : [0.28, 0.96];
    const tipX = 99 + 110 * x;
    const tipY = 141 - 110 * z;
    pose.querySelector('[data-vf-trial-ray]').setAttribute('d', 'M99 141 L' + tipX + ' ' + tipY);
    const tip = pose.querySelector('[data-vf-trial-tip]');
    tip.setAttribute('cx', tipX);
    tip.setAttribute('cy', tipY);
    pose.querySelector('[data-vf-rayvec]').textContent = '(' + x.toFixed(2) + ', ' + z.toFixed(2) + ')';
    pose.querySelector('[data-vf-residual]').textContent = (x * x + (1 - z) ** 2).toFixed(2);
  });

  const fusion = document.getElementById('vf-fusion');
  connect('vf-fusion-choice', option => {
    const [x, y] = option.dataset.pixel.split(',').map(Number);
    for (const pin of fusion.querySelectorAll('[data-vf-same]')) {
      pin.style.left = ((x + 0.5) / 512 * 100) + '%';
      pin.style.top = ((y + 0.5) / 288 * 100) + '%';
    }
    for (const key of ['before', 'after']) {
      const values = option.dataset[key].split(',');
      fusion.querySelectorAll('[data-vf-' + key + ']').forEach((cell, i) => {
        cell.textContent = values[i];
      });
    }
    fusion.querySelector('[data-vf-fusion-c]').textContent = option.dataset.c;
    fusion.querySelector('[data-vf-change]').textContent = option.dataset.shift;
  });
})();
