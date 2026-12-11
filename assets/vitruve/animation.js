(() => {
  'use strict';

  const canvas = document.querySelector('#vitruve-effects');
  if (!canvas) return;
  const desktop = matchMedia('(min-width: 1061px)');
  const image = canvas.parentElement.querySelector('img');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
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

  // Tile positions are measured on the 1200 px-wide reference plate. Keep every border and label fixed.
  const plates = {
    head: { file: 'tete', revision: '41' },
    ship: { file: 'xwing', tile: [182, 154], cols: 12, box: [84, 98, 91, 77] },
    eye: { file: 'paupiere', tile: [328, 176], cols: 5, box: [929, 81, 214, 115] },
    knee: { file: 'genou', revision: '41', tile: [336, 216], cols: 7, box: [922, 407, 223, 143] }
  };
  let loading = false;
  let detailsReady = false;
  let detailTime = 0;
  let lastPaint = 0;

  function prepareDetails() {
    if (loading) return;
    loading = true;
    Promise.all(Object.values(plates).map(async plate => {
      const sprite = new Image();
      const url = new URL(plate.file + '.webp', import.meta.url);
      if (plate.revision) url.searchParams.set('v', plate.revision);
      sprite.src = url.href;
      await sprite.decode();
      plate.sprite = sprite;
    })).then(() => {
      detailsReady = true;
      if (visible && !document.hidden) draw();
    }).catch(() => { /* Keep the original scanning animation if an atlas cannot load. */ });
  }

  function drawPlate(plate, value, count) {
    const [tw, th] = plate.tile;
    const [x, y, w, h] = plate.box;
    const whole = Math.floor(value);
    function paint(index) {
      ctx.drawImage(plate.sprite, (index % plate.cols) * tw, Math.floor(index / plate.cols) * th,
        tw, th, x / 1.2, y / 1.2, w / 1.2, h / 1.2);
    }
    paint(whole % count);
    const fraction = value - whole;
    if (fraction > .01) {
      ctx.globalAlpha = fraction;
      paint((whole + 1) % count);
      ctx.globalAlpha = 1;
    }
  }

  function drawHead(t) {
    // The left tile is a clean background. Rotate the single original drawing on the right.
    const sprite = plates.head.sprite;
    const sw = sprite.naturalWidth / 2, sh = sprite.naturalHeight;
    const w = 96 / 1.2, h = 90 / 1.2;
    const pivotX = w * .51, pivotY = h * .72;
    const angle = 6 * Math.PI / 180 * Math.sin(tau * (t % 24) / 24);
    ctx.save();
    ctx.translate(84 / 1.2, 379 / 1.2);
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.drawImage(sprite, 0, 0, sw, sh, 0, 0, w, h);
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);
    ctx.drawImage(sprite, sw, 0, sw, sh, -pivotX, -pivotY, w, h);
    ctx.restore();
  }

  function blink(t) {
    // Four gently varied beats, repeated continuously while the panel is playing.
    const phase = t % 7;
    for (const onset of [1.05, 2.85, 4.45, 6.35]) {
      const dt = phase - onset;
      if (dt < 0 || dt >= .48) continue;
      if (dt < .17) return (1 - Math.cos(Math.PI * dt / .17)) / 2;
      if (dt < .22) return 1;
      return (1 + Math.cos(Math.PI * (dt - .22) / .26)) / 2;
    }
    return 0;
  }

  function kneeFlexion(t) {
    for (const onset of [.7, 4.8, 8.9]) {
      const dt = t - onset;
      if (dt >= 0 && dt < 3.5) return (1 - Math.cos(tau * dt / 3.5)) / 2;
    }
    return 0;
  }

  // Follow three separate meridians of the shoulder mesh, including its clavicular ridge.
  const shoulderTracks = [
    [[52,245],[88,134],[166,50],[263,45]],
    [[95,268],[143,180],[240,81],[325,59]],
    [[210,211],[284,99],[349,69],[437,102]]
  ];
  function shoulderPoint(track, t) {
    const u = 1 - t;
    const weights = [u*u*u, 3*u*u*t, 3*u*t*t, t*t*t];
    let x = 0, y = 0;
    for (let n = 0; n < 4; n++) { x += weights[n] * track[n][0]; y += weights[n] * track[n][1]; }
    return [(938 + x * 209/460)/1.2, (240 + y * 125/275)/1.2];
  }
  function lightShoulder(t) {
    ctx.save();
    ctx.lineCap = 'round';
    shoulderTracks.forEach((track, i) => {
      const progress = ((t + i * 1.35) % 4.9) / 3.8;
      if (progress >= 1.28) return;
      for (let j = 0; j < 20; j++) {
        const a = progress - .28 + j * .014, b = a + .014;
        if (b <= 0 || a >= 1) continue;
        ctx.beginPath();
        ctx.moveTo(...shoulderPoint(track, Math.max(0, a)));
        ctx.lineTo(...shoulderPoint(track, Math.min(1, b)));
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = 'rgba(64,211,240,' + (.14 * j / 19) + ')';
        ctx.stroke();
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = 'rgba(177,249,255,' + (.92 * j / 19) + ')';
        ctx.stroke();
      }
      if (progress <= 1) {
        const [x, y] = shoulderPoint(track, progress);
        spark(x, y, 3.6, .76 * Math.sin(Math.PI * progress));
      }
    });
    ctx.restore();
  }

  function drawDetails() {
    // At rest the eye and the knee use the underlying reference image.
    drawHead(detailTime);
    drawPlate(plates.ship, (detailTime % 18) * 96 / 18, 96);
    const lid = blink(detailTime), flex = kneeFlexion(detailTime);
    if (lid > 0) drawPlate(plates.eye, lid * 16, 17);
    if (flex > 0) drawPlate(plates.knee, flex * 36, 37);
    lightShoulder(detailTime);
  }

  function draw() {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (motionPreference.matches || !image.naturalWidth) return;
    if (detailsReady) drawDetails();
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
    if (!desktop.matches || canvas.hidden) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    draw();
  }

  function tick(now) {
    const delta = last ? Math.min((now - last) / 1000, .1) : 0;
    last = now;
    time += delta;
    if (detailsReady) detailTime += delta;
    if (now - lastPaint >= 1000 / 32) {
      draw();
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    const enabled = desktop.matches && !motionPreference.matches;
    const wasHidden = canvas.hidden;
    canvas.hidden = !enabled;
    if (enabled && wasHidden) resize();
    const paused = document.documentElement.classList.contains('motion-paused');
    const shouldRun = enabled && visible && !document.hidden && !paused && image.naturalWidth > 0;
    if (shouldRun && !frame) {
      prepareDetails();
      frame = requestAnimationFrame(tick);
    }
    if (!shouldRun && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  }

  desktop.addEventListener('change', syncPlayback);
  motionPreference.addEventListener('change', syncPlayback);
  new MutationObserver(syncPlayback).observe(document.documentElement, {
    attributes: true, attributeFilter: ['class']
  });
  image.addEventListener('load', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPlayback();
  }).observe(canvas.parentElement);
  syncPlayback();
})();
