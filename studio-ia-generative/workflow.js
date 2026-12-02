(() => {
  const timeline = document.querySelector("[data-workflow]");
  if (!timeline) return;

  const steps = Array.from(timeline.querySelectorAll("[data-workflow-step]"));
  const nodes = steps.map((step) => step.querySelector(".workflow-node"));
  const marker = timeline.querySelector(".workflow-marker");
  if (!steps.length || !nodes.every(Boolean) || !marker) return;

  const measureTrack = () => {
    const timelineTop = timeline.getBoundingClientRect().top + window.scrollY;
    const first = nodes[0].getBoundingClientRect();
    const last = nodes[nodes.length - 1].getBoundingClientRect();
    const start = first.top + window.scrollY + first.height / 2 - timelineTop;
    const end = last.top + window.scrollY + last.height / 2 - timelineTop;
    timeline.style.setProperty("--workflow-track-top", start + "px");
    timeline.style.setProperty("--workflow-track-height", Math.max(1, end - start) + "px");
  };

  const setActiveStep = (activeIndex) => {
    const progress = steps.length > 1 ? activeIndex / (steps.length - 1) : 1;
    timeline.style.setProperty("--workflow-progress", String(progress));
    timeline.style.setProperty("--workflow-progress-position", (progress * 100) + "%");
    steps.forEach((step, index) => {
      const active = index === activeIndex;
      step.classList.toggle("is-active", active);
      step.classList.toggle("is-complete", index < activeIndex);
      if (active) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
    });
  };

  measureTrack();
  window.addEventListener("resize", measureTrack, { passive: true });

  if (!("IntersectionObserver" in window)) return;
  const observer = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => {
        const center = window.innerHeight / 2;
        const distance = (entry) => Math.abs((entry.boundingClientRect.top + entry.boundingClientRect.bottom) / 2 - center);
        return distance(a) - distance(b);
      });
    if (!visible.length) return;
    const index = steps.indexOf(visible[0].target);
    if (index >= 0) setActiveStep(index);
  }, { rootMargin: "-42% 0px -42% 0px", threshold: 0 });
  steps.forEach((step) => observer.observe(step));
})();