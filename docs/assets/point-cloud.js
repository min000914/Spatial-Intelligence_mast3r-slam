(() => {
  const canvas = document.querySelector('#scene-map');
  const context = canvas.getContext('2d');
  if (!context) return;

  const floor = ['#404d81', '#5965a2', '#767cc0', '#787bc1', '#9499d8'];
  const walls = ['#575291', '#7168ab', '#8f7dd0', '#a89ae6', '#bbb0ee'];
  const surfaces = ['#4f638b', '#6589a8', '#739bb6', '#8daecc', '#9fc2d5'];
  const objects = ['#776390', '#a07da4', '#b592af', '#c6a4c1', '#d1b4ce'];
  const points = [];
  let seed = 4057;

  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Sample small, unevenly spaced points on each surface of a schematic room.
  function samplePlane(origin, across, up, spacing, palette, keep = () => true) {
    const columns = Math.ceil(Math.hypot(...across) / spacing);
    const rows = Math.ceil(Math.hypot(...up) / spacing);

    for (let column = 0; column < columns; column++) {
      for (let row = 0; row < rows; row++) {
        const u = (column + random()) / columns;
        const v = (row + random()) / rows;
        if (!keep(u, v) || random() < 0.08) continue;

        points.push({
          position: origin.map((value, axis) => value + across[axis] * u + up[axis] * v),
          color: palette[Math.floor(random() * palette.length)],
          size: 0.45 + random() * 0.95,
        });
      }
    }
  }

  function sampleBox(x, y, z, width, depth, height, palette) {
    const flatX = [width, 0, 0];
    const flatY = [0, depth, 0];
    const vertical = [0, 0, height];
    samplePlane([x, y, z + height], flatX, flatY, 0.06, palette);
    samplePlane([x, y + depth, z], flatX, vertical, 0.07, palette);
    samplePlane([x + width, y, z], flatY, vertical, 0.07, palette);
  }

  function isWall(u, v) {
    const window = u > 0.28 && u < 0.71 && v > 0.33 && v < 0.83;
    const frame = Math.abs(u - 0.5) < 0.008 || Math.abs(v - 0.58) < 0.014;
    return !window || frame;
  }

  samplePlane([-5.3, -3.2, 0], [10.6, 0, 0], [0, 6.4, 0], 0.105, floor);
  samplePlane([-5.3, -3.2, 0], [10.6, 0, 0], [0, 0, 2.8], 0.081, walls, isWall);
  samplePlane([-5.3, -3.2, 0], [0, 6.4, 0], [0, 0, 2.8], 0.09, walls);
  sampleBox(-4.95, -2.85, 0, 1.05, 3.15, 0.85, surfaces);
  sampleBox(-3.75, -2.95, 0, 1.25, 0.62, 1.65, objects);
  sampleBox(2.1, -2.8, 0, 2.65, 0.7, 0.85, surfaces);
  sampleBox(3.3, -2.68, 0.85, 0.9, 0.2, 0.55, objects);
  sampleBox(-1.8, -1.45, 0.78, 3.1, 1.35, 0.12, objects);
  sampleBox(-1.66, -0.35, 0, 0.14, 0.14, 0.78, surfaces);
  sampleBox(1.04, -0.35, 0, 0.14, 0.14, 0.78, surfaces);
  sampleBox(-1.66, -1.33, 0, 0.14, 0.14, 0.78, surfaces);
  sampleBox(1.04, -1.33, 0, 0.14, 0.14, 0.78, surfaces);
  sampleBox(-0.87, -1.22, 0.9, 0.84, 0.13, 0.49, surfaces);
  sampleBox(1.95, 1.38, 0, 2.05, 1.25, 0.53, surfaces);
  sampleBox(3.71, 1.4, 0.53, 0.29, 1.2, 0.53, objects);

  function viewCoordinates([x, y, z]) {
    const across = 0.885 * x - 0.466 * y;
    const away = 0.466 * x + 0.885 * y;
    return { x: across, y: 0.48 * away - 0.877 * z, depth: 0.877 * away + 0.48 * z };
  }

  const projectedPoints = points.map(({ position, ...style }) => ({ ...viewCoordinates(position), ...style }));
  projectedPoints.sort((a, b) => a.depth - b.depth);

  const route = [
    [-4.3, 2.38, 0.93], [-3.4, 1.55, 1.02], [-2.2, 0.86, 1.08],
    [-0.85, 0.69, 1.08], [0.45, 0.63, 1.1], [1.52, 0.13, 1.11],
    [1.96, -0.88, 1.15], [1.66, -1.83, 1.15], [0.49, -2.24, 1.2],
    [-0.87, -2.21, 1.17], [-2.17, -1.75, 1.12], [-2.81, -0.81, 1.06],
  ];

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    context.fillStyle = '#393c62';
    for (let x = 16; x < width; x += 24) {
      for (let y = 16; y < height; y += 24) context.fillRect(x, y, 1, 1);
    }

    const scale = Math.min(width / 13.1, height / 8.6);
    const originX = width * 0.5;
    const originY = height * 0.62;
    const pointScale = Math.max(0.4, Math.min(1.35, scale / 42));
    context.globalAlpha = 0.8;
    for (const point of projectedPoints) {
      const size = point.size * pointScale;
      context.fillStyle = point.color;
      context.fillRect(originX + point.x * scale, originY + point.y * scale, size, size);
    }
    context.globalAlpha = 1;

    const track = route.map((position) => {
      const { x, y } = viewCoordinates(position);
      return { x: originX + x * scale, y: originY + y * scale };
    });
    context.beginPath();
    context.moveTo(track[0].x, track[0].y);
    track.slice(1).forEach(({ x, y }) => context.lineTo(x, y));
    context.strokeStyle = '#d8ff9e';
    context.lineWidth = 1.6;
    context.shadowColor = '#bdff76';
    context.shadowBlur = 8;
    context.stroke();
    context.shadowBlur = 0;

    track.forEach(({ x, y }, index) => {
      context.beginPath();
      context.arc(x, y, index % 3 === 0 ? 3 : 1.8, 0, Math.PI * 2);
      context.fillStyle = '#e4ffb6';
      context.fill();
    });
  }

  draw();
  new ResizeObserver(draw).observe(canvas);
})();
