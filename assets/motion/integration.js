(() => {
  const frames = document.querySelectorAll('.syn-motion-frame');
  if (!('IntersectionObserver' in window)) return;
  const visibility = new WeakMap();
  const update = (frame, visible) => {
    frame.contentWindow?.postMessage({ channel: 'synaptik-motion', visible }, location.origin);
  };
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const visible = isIntersecting && intersectionRatio >= .03;
      visibility.set(target, visible);
      update(target, visible);
    }
  }, { threshold: [.03] });
  for (const frame of frames) {
    frame.addEventListener('load', () => update(frame, visibility.get(frame) ?? false));
    observer.observe(frame);
  }
})();
