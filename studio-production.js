(() => {
  const timeline = document.querySelector("[data-workflow]");
  if (!timeline) return;

  const steps = Array.from(timeline.querySelectorAll("[data-workflow-step]"));
  const nodes = steps.map((step) => step.querySelector(".workflow-node"));
  const track = timeline.querySelector(".workflow-track");
  const fill = timeline.querySelector(".workflow-track-fill");
  const marker = timeline.querySelector(".workflow-marker");
  if (nodes.length < 2 || nodes.some((node) => !node) || !track || !fill || !marker) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let activeIndex = -1;
  let trackHeight = 0;
  let frame = 0;

  const update = () => {
    frame = 0;
    const readingLine = window.innerHeight * 0.45;
    const centers = nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return rect.top + rect.height / 2;
    });
    const first = centers[0];
    const height = centers[centers.length - 1] - first;
    const distance = Math.min(height, Math.max(0, readingLine - first));
    const nearest = centers.reduce((closest, center, index) =>
      Math.abs(center - readingLine) < Math.abs(centers[closest] - readingLine) ? index : closest, 0);

    if (height !== trackHeight) {
      track.style.height = height + "px";
      trackHeight = height;
    }
    track.hidden = height <= 0;

    if (!reducedMotion.matches && height > 0) {
      fill.style.transform = "scaleY(" + (distance / height) + ")";
      marker.style.transform = "translate(-50%, " + distance + "px) translateY(-50%)";
    }

    if (nearest === activeIndex) return;
    steps.forEach((step, index) => {
      const active = index === nearest;
      step.classList.toggle("is-active", active);
      step.classList.toggle("is-complete", index < nearest);
      if (active) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
    activeIndex = nearest;
  };

  const scheduleUpdate = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  reducedMotion.addEventListener("change", scheduleUpdate);

  const resizeObserver = new ResizeObserver(scheduleUpdate);
  steps.forEach((step) => resizeObserver.observe(step));
  scheduleUpdate();
})();
