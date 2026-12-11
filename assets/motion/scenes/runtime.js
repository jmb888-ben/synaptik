(() => {
  'use strict';
  const canvas = document.querySelector('canvas');
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const coarse = matchMedia('(pointer: coarse)');
  const search = new URLSearchParams(location.search);
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));

  window.mountScene = ({
    defaults,
    draw,
    movable = true,
    status,
    animate = () => true,
  }) => {
    const settings = {
      play: true,
      speed: 1,
      transparent: false,
      quality: 'auto',
      ...defaults,
    };
    const numberKeys = {
      speed: [0, 3],
      light: [0, 100],
      power: [10, 100],
      density: [10, 100],
      halo: [0, 2],
      depth: [0, 100],
      routes: [0, 100],
      backdropLight: [0, 100],
    };
    const backdrops = [
      'points-fins',
      'original',
      'poussiere',
      'filaments',
      'grille',
    ];
    if (canvas.id === 'earth3') numberKeys.light = [0.3, 3];
    for (const key of Object.keys(settings)) {
      if (!search.has(key)) continue;
      const value = search.get(key);
      if (key in numberKeys && value !== '' && Number.isFinite(Number(value))) {
        settings[key] = clamp(Number(value), ...numberKeys[key]);
      }
      if (
        typeof settings[key] === 'boolean' &&
        ['true', 'false'].includes(value)
      )
        settings[key] = value === 'true';
      if (key === 'backdrop' && backdrops.includes(value))
        settings[key] = value;
      if (key === 'quality' && ['auto', 'mobile', 'hd'].includes(value))
        settings.quality = value;
    }
    const source = window.parent;
    let visible = true;
    let hostVisible = true;
    let dirty = true;
    let raf = 0;
    let last = null;
    let time = 0;
    let mx = 0,
      my = 0;
    let frameCount = 0;
    const compact = () =>
      settings.quality === 'mobile' ||
      (settings.quality === 'auto' && (coarse.matches || innerWidth <= 560));
    const active = () =>
      settings.play && settings.speed > 0 && !media.matches && animate();
    const schedule = () => {
      if (
        !visible ||
        !hostVisible ||
        document.hidden ||
        (!dirty && !active())
      ) {
        if (raf) cancelAnimationFrame(raf);
        raf = 0;
        last = null;
        return;
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const invalidate = () => {
      dirty = true;
      schedule();
    };
    function tick(now) {
      raf = 0;
      if (!visible || !hostVisible || document.hidden) {
        last = null;
        return;
      }
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) {
        last = null;
        return;
      }
      const mobile = compact();
      const elapsed = last === null ? 0 : now - last;
      // After a pause, draw the first frame to re-establish the clock.
      if (
        last !== null &&
        !dirty &&
        elapsed + 1.5 < (mobile ? 1000 / 30 : 1000 / 60)
      ) {
        schedule();
        return;
      }
      const dt =
        active() && last !== null
          ? Math.min(0.1, elapsed / 1000) * settings.speed
          : 0;
      time += dt;
      last = active() ? now : null;
      const scale = Math.min(
        devicePixelRatio || 1,
        mobile ? 1.35 : 2,
        Math.sqrt((mobile ? 720000 : 2300000) / (w * h)),
      );
      const width = Math.max(1, Math.round(w * scale)),
        height = Math.max(1, Math.round(h * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      dirty = false;
      draw({ w, h, width, height, t: time, dt, mx, my, mobile, settings });
      if (search.has('metrics')) canvas.dataset.frames = String(++frameCount);
      schedule();
    }

    if (movable) {
      canvas.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;
        const bounds = canvas.getBoundingClientRect();
        mx = (event.clientX - bounds.left) / bounds.width - 0.5;
        my = (event.clientY - bounds.top) / bounds.height - 0.5;
        invalidate();
      });
      canvas.addEventListener('pointerleave', () => {
        mx = my = 0;
        invalidate();
      });
    }
    function applyOptions(values) {
      if (!values || typeof values !== 'object') return;
      for (const [k, v] of Object.entries(values)) {
        if (!Object.hasOwn(settings, k)) continue;
        if (k in numberKeys && Number.isFinite(v))
          settings[k] = clamp(v, ...numberKeys[k]);
        if (typeof settings[k] === 'boolean' && typeof v === 'boolean')
          settings[k] = v;
        if (k === 'backdrop' && backdrops.includes(v)) settings[k] = v;
        if (k === 'quality' && ['auto', 'mobile', 'hd'].includes(v))
          settings.quality = v;
      }
      last = null;
      invalidate();
    }
    window.addEventListener('message', (event) => {
      if (
        event.source !== source ||
        source === window ||
        event.origin !== location.origin ||
        event.data?.channel !== 'synaptik-motion'
      )
        return;
      if (typeof event.data.visible === 'boolean') {
        hostVisible = event.data.visible;
        schedule();
      }
      applyOptions(event.data.settings);
    });
    if ('ResizeObserver' in window)
      new ResizeObserver(invalidate).observe(canvas);
    else window.addEventListener('resize', invalidate);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', schedule);
    media.addEventListener('change', invalidate);
    coarse.addEventListener('change', invalidate);
    const setStatus = (state, text = '') => {
      if (!status) return;
      status.dataset.state = state;
      status.textContent = text;
      status.hidden = !text;
    };
    invalidate();
    return { invalidate, setStatus, compact, settings };
  };
})();
