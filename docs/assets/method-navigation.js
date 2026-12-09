(() => {
  const method = document.getElementById('pipeline');
  if (!method) return;
  const steps = Array.from(method.querySelectorAll('details.guide-step'));
  const allButton = method.querySelector('[data-method-toggle]');
  if (!allButton) return;

  function describeAction() {
    const areAllOpen = steps.every(step => step.open);
    allButton.textContent = areAllOpen ? '8단계 모두 접기' : '8단계 모두 펼치기';
  }
  function showLinkedStep() {
    const step = steps.find(item => '#' + item.id === window.location.hash);
    if (step && !step.open) {
      step.open = true;
      step.scrollIntoView({block:'start'});
    }
  }

  for (const step of steps) step.addEventListener('toggle', describeAction);
  allButton.addEventListener('click', () => {
    const next = steps.some(step => !step.open);
    for (const step of steps) step.open = next;
    describeAction();
  });
  window.addEventListener('hashchange', showLinkedStep);
  showLinkedStep();
  allButton.hidden = false;
  describeAction();
})();
