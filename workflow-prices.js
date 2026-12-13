const priceFormat = new Intl.NumberFormat(document.documentElement.lang);
for (const price of document.querySelectorAll('.sp-price')) {
  const digits = [...price.childNodes].find(node =>
    node.nodeType === Node.TEXT_NODE && /[0-9]/.test(node.data)
  );
  if (!digits) continue;
  const original = digits.textContent;
  const amount = Number(original.replace(/[\s,]/g, ''));
  const card = price.closest('.sp-card, .sp-monthly') || price.parentElement;
  let frame;
  function resetPrice() {
    cancelAnimationFrame(frame);
    digits.textContent = original;
  }
  function animatePrice() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    resetPrice();
    digits.textContent = '0000 ';
    const start = performance.now();
    function count(now) {
      const t = Math.max(0, Math.min(1, (now - start - 80) / 720));
      if (t >= 1) return resetPrice();
      const value = Math.floor(amount * (1 - (1 - t) ** 2));
      digits.textContent = (value < 1000 ? String(value).padStart(4, '0') : priceFormat.format(value)) + ' ';
      frame = requestAnimationFrame(count);
    }
    frame = requestAnimationFrame(count);
  }
  card.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') animatePrice();
  });
  card.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') resetPrice();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && matchMedia('(hover: none) and (pointer: coarse)').matches) {
      animatePrice();
      visibility.unobserve(price);
    }
  }, { threshold: .6 });
  visibility.observe(price);
}
