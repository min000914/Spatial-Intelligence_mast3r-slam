(() => {
  const fixedPoint = [3, 0, 4];
  const plot = document.querySelector('#ray-plot');
  const slider = document.querySelector('#depth-scale');
  const indicator = document.querySelector('#scale-value');
  const movingMarker = document.querySelector('#point-b');
  const pointValue = document.querySelector('#point-value');
  const distanceValue = document.querySelector('#point-distance');
  const errorValue = document.querySelector('#ray-error');

  function unitVector(point) {
    const length = Math.hypot(...point);
    return point.map((component) => component / length);
  }

  function update() {
    const scale = slider.valueAsNumber;
    const movingPoint = fixedPoint.map((coordinate) => coordinate * scale);
    const [x, , z] = movingPoint;
    const displacement = movingPoint.map((coordinate, axis) => coordinate - fixedPoint[axis]);
    const distance = Math.hypot(...displacement);
    const firstRay = unitVector(fixedPoint);
    const secondRay = unitVector(movingPoint);
    const squaredRayError = firstRay.reduce((sum, coordinate, axis) => {
      return sum + (coordinate - secondRay[axis]) ** 2;
    }, 0);

    indicator.value = `${scale.toFixed(1)}×`;
    slider.setAttribute('aria-valuetext', `${scale.toFixed(1)}배`);
    movingMarker.style.setProperty('--point-x', `${10 + x * 7.25}%`);
    movingMarker.style.setProperty('--point-z', `${10 + z * 7.25}%`);
    pointValue.textContent = `(${x.toFixed(1)}, 0, ${z.toFixed(1)})`;
    distanceValue.textContent = distance.toFixed(2);
    errorValue.textContent = squaredRayError.toFixed(2);
  }

  slider.addEventListener('input', update);
  update();
  plot.hidden = false;
})();
