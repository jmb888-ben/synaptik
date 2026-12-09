(() => {
  'use strict';

  const canvas = document.querySelector('#vitruve-effects');
  const image = canvas.parentElement.querySelector('img');
  const ctx = canvas.getContext('2d');
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const width = 1000;
  const height = 562.5;
  const gain = .7;
  let visible = false;
  let frame = 0;
  let last = 0;
  let time = 3.6;

  function makeRoute(points, offset) {
    let total = 0;
    const segments = points.slice(1).map(([x, y], i) => {
      const [fromX, fromY] = points[i];
      const length = Math.hypot(x - fromX, y - fromY);
      const start = total;
      total += length;
      return {fromX, fromY, x, y, length, start};
    });
    return {segments, total, offset};
  }

  const routes = [
    makeRoute([[506,134.2],[698,134.2],[736.3,98],[772.1,98]], .2),
    makeRoute([[540,188.4],[595.7,240.9],[781.5,240.9]], 2.8),
    makeRoute([[516.5,381.1],[714.8,381.1],[729.3,395.8],[766.5,395.8]], 5.3),
    makeRoute([[488,129],[481.5,129],[449.2,96.9],[320,96.9],[168.2,319.8],[151,319.8]], 8.2)
  ];

  function pointAlong(route, distance) {
    const part = route.segments.find(segment => distance <= segment.start + segment.length) ?? route.segments.at(-1);
    const fraction = Math.max(0, Math.min(1, (distance - part.start) / part.length));
    return [part.fromX + (part.x - part.fromX) * fraction, part.fromY + (part.y - part.fromY) * fraction];
  }

  function spark(x, y, size, alpha) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, `rgba(187,248,255,${alpha})`);
    glow.addColorStop(.24, `rgba(95,222,247,${alpha * .54})`);
    glow.addColorStop(1, 'rgba(63,185,224,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  function scan() {
    const progress = (time % 9) / 9;
    const y = 52 + progress * 452;
    const light = Math.sin(progress * Math.PI) * gain;
    const strip = ctx.createLinearGradient(0, y - 22, 0, y + 13);
    strip.addColorStop(0, 'transparent');
    strip.addColorStop(.59, `rgba(53,180,215,${.16 * light})`);
    strip.addColorStop(.64, `rgba(105,225,249,${.52 * light})`);
    strip.addColorStop(.7, `rgba(53,180,215,${.13 * light})`);
    strip.addColorStop(1, 'transparent');
    ctx.save();
    ctx.beginPath();
    ctx.arc(500, 254, 226, 0, tau);
    ctx.clip();
    ctx.fillStyle = strip;
    ctx.fillRect(274, y - 22, 452, 35);
    ctx.restore();
  }

  function draw() {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (motionPreference.matches || !image.naturalWidth) return;
    scan();
    for (const route of routes) {
      const progress = ((time + route.offset) % 7.4) / 7.4;
      if (progress >= .78) continue;
      const distance = progress / .78 * route.total;
      const alpha = Math.min(1, progress * 14, (.78 - progress) * 13) * gain;
      for (let i = 7; i >= 0; i--) {
        const [x, y] = pointAlong(route, distance - i * 4);
        spark(x, y, i ? 3.1 : 7, alpha * (i ? .45 * (1 - i / 8) : 1));
      }
    }
    for (const offset of [0, Math.PI]) {
      const angle = time * .24 + offset;
      ctx.strokeStyle = `rgba(126,231,247,${gain * .56})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(500, 254, 227.3, angle - .24, angle);
      ctx.stroke();
      spark(500 + 227.3 * Math.cos(angle), 254 + 227.3 * Math.sin(angle), 6, gain * .74);
    }
    const beat = (1 + Math.cos(time * 1.7)) / 2;
    spark(500, 254, 11 + beat * 8, gain * (.28 + beat * .48));
  }

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    draw();
  }

  function tick(now) {
    time += last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    const shouldRun = visible && !document.hidden && !motionPreference.matches && image.naturalWidth > 0;
    if (shouldRun && !frame) frame = requestAnimationFrame(tick);
    if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }

  motionPreference.addEventListener('change', () => {
    draw();
    syncPlayback();
  });
  image.addEventListener('load', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas);
  resize();
})();
