(() => {
  const lab = document.getElementById("desk-lab");
  if (!lab) return;

  const forward = lab.querySelector("#desk-forward");
  const weight = lab.querySelector("#desk-weight");
  const marker = lab.querySelector("[data-desk-marker]");
  const polygons = Array.from(lab.querySelectorAll("[data-desk-points]"), polygon => ({
    polygon,
    vertices: polygon.dataset.deskPoints.split(" ").map(point => point.split(",").map(Number))
  }));

  // Didactic camera and depth values. Both cameras face straight ahead.
  const principalPoint = 100;
  const focalLength = 300;
  const cornerX = 0.6;
  const originalDepth = 3;
  const oldWeight = 3;
  const modelError = 0.10;
  const percent = new Intl.NumberFormat("ko-KR", { style: "percent", maximumFractionDigits: 1 });

  function project(axis, depth, travel) {
    return principalPoint + focalLength * axis / (depth - travel);
  }

  function writeAll(selector, text) {
    lab.querySelectorAll(selector).forEach(node => { node.textContent = text; });
  }

  function renderMovement() {
    const travel = forward.valueAsNumber;
    const trueDepth = originalDepth - travel;
    const estimate = trueDepth + modelError;
    const u = project(cornerX, originalDepth, travel);
    marker.setAttribute("transform", "translate(" + u + " 100)");
    for (const { polygon, vertices } of polygons) {
      polygon.setAttribute("points", vertices.map(([x, y, z]) =>
        project(x, z, travel).toFixed(2) + "," + project(y, z, travel).toFixed(2)
      ).join(" "));
    }

    writeAll("[data-desk-b-pixel]", "(" + Math.round(u) + ", 100)");
    writeAll("[data-desk-u]", String(Math.round(u)));
    writeAll("[data-desk-true-depth]", trueDepth.toFixed(2));
    writeAll("[data-desk-estimate]", estimate.toFixed(2));
    writeAll("[data-desk-shift]", travel.toFixed(2));
    lab.style.setProperty("--desk-travel", (100 * travel / originalDepth) + "%");
    lab.querySelector("#desk-movement").value = travel.toFixed(2) + " m";
    forward.setAttribute("aria-valuetext", travel.toFixed(2) + " 미터");
  }

  function renderWeight() {
    const confidence = weight.valueAsNumber;
    const combinedWeight = oldWeight + confidence;
    const newShare = confidence / combinedWeight;
    const transformedDepth = originalDepth + modelError;
    const fused = (oldWeight * originalDepth + confidence * transformedDepth) / combinedWeight;
    lab.querySelector("#desk-weight-value").value = String(confidence);
    writeAll("[data-desk-c]", String(confidence));
    writeAll("[data-desk-sum]", String(combinedWeight));
    writeAll("[data-desk-old-share]", percent.format(1 - newShare));
    writeAll("[data-desk-new-share]", percent.format(newShare));
    writeAll("[data-desk-result]", fused.toFixed(3));
    lab.style.setProperty("--desk-new-share", (newShare * 100) + "%");
  }

  renderMovement();
  renderWeight();
  lab.querySelectorAll("[data-desk-control]").forEach(control => { control.hidden = false; });
  forward.addEventListener("input", renderMovement);
  weight.addEventListener("input", renderWeight);
})();
