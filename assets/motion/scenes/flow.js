// Renderer derived from the validated flow block (see README).
(() => {
  'use strict';
  const c = document.querySelector('canvas');
  const g = c.getContext('2d', { alpha: true });
  if (!g) return;
  let seed = 8932;
  function rnd() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const fibers = Array.from({ length: 145 }, (_, i) => ({
    a: rnd() * 6.283,
    b: Math.sqrt(rnd()),
    z: rnd(),
    phase: rnd(),
    rate: 0.06 + rnd() * 0.15,
    len: 0.015 + rnd() * 0.065,
    group: i % 3,
  })).sort((a, b) => a.z - b.z);
  const dust = Array.from({ length: 100 }, () => [rnd(), rnd(), rnd()]);

  const backbones = Object.fromEntries(
    [46, 80].map((steps) => [
      steps,
      Array.from({ length: steps + 1 }, (_, i) => {
        const u = i / steps;
        return [
          u * 1.35 - 0.17,
          0.79 - 0.59 * u + 0.16 * Math.sin(u * 6.28 + 0.5),
          Math.cos(u * 5.2),
          Math.sin(u * 5.2),
          0.14 + 0.65 * Math.pow(Math.abs(u - 0.48) * 2, 1.4),
        ];
      }),
    ]),
  );

  const background = document.createElement('canvas');
  const backdrop = background.getContext('2d');
  // Fixed, irregular positions keep the fine blue points clean during motion.
  const pinpoints = Array.from({ length: 315 }, () => [
    rnd(),
    rnd(),
    rnd(),
    rnd(),
  ]);
  let backgroundKey;
  function paintBackdrop(w, h, density, preset) {
    const key = `${w}:${h}:${density}:${preset}`;
    if (backgroundKey === key) return;
    backgroundKey = key;
    background.width = Math.round(w);
    background.height = Math.round(h);
    const d = density / 100;
    const sky = backdrop.createLinearGradient(0, 0, w, h);
    sky.addColorStop(0, '#030918');
    sky.addColorStop(0.54, preset === 'filaments' ? '#0c214b' : '#071b3a');
    sky.addColorStop(1, '#030a17');
    backdrop.fillStyle = sky;
    backdrop.fillRect(0, 0, w, h);
    const glow = (x, y, r, power) => {
      const grad = backdrop.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(30,103,214,${power * d})`);
      grad.addColorStop(0.37, `rgba(20,65,161,${power * d * 0.6})`);
      grad.addColorStop(1, 'rgba(6,23,55,0)');
      backdrop.fillStyle = grad;
      backdrop.fillRect(x - r, y - r, r * 2, r * 2);
    };
    if (preset === 'points-fins') {
      glow(w * 0.62, h * 0.48, h * 0.7, 0.2);
      for (const [u, v, size, light] of pinpoints) {
        const radius = 0.3 + 0.59 * size ** 1.9;
        const x = u * w,
          y = v * h;
        if (light > 0.87) {
          const halo = backdrop.createRadialGradient(x, y, 0, x, y, 1.9);
          halo.addColorStop(0, `rgba(44,125,255,${0.37 * d})`);
          halo.addColorStop(1, 'rgba(44,125,255,0)');
          backdrop.fillStyle = halo;
          backdrop.fillRect(x - 2, y - 2, 4, 4);
        }
        backdrop.fillStyle = `rgba(132,193,255,${(0.24 + 0.71 * light ** 2) * d})`;
        backdrop.beginPath();
        backdrop.arc(x, y, radius, 0, Math.PI * 2);
        backdrop.fill();
      }
      return;
    }
    if (preset === 'poussiere') {
      glow(w * 0.7, h * 0.29, w * 0.57, 0.54);
      glow(w * 0.1, h * 0.24, w * 0.36, 0.31);
      glow(w * 0.62, h * 0.82, w * 0.32, 0.32);
    } else if (preset === 'filaments') {
      glow(w * 0.77, h * 0.64, w * 0.5, 0.42);
      glow(w * 0.23, h * 0.19, w * 0.4, 0.35);
      for (let i = 0; i < 34; i++) {
        const y = ((i + 0.5) * h) / 34;
        backdrop.beginPath();
        backdrop.moveTo(-w * 0.1, y + h * 0.17);
        backdrop.bezierCurveTo(
          w * 0.24,
          y - h * 0.39,
          w * 0.56,
          y + h * 0.52,
          w * 1.12,
          y - h * 0.12,
        );
        backdrop.lineWidth = i % 5 === 0 ? 2.1 : 0.65;
        backdrop.strokeStyle = `rgba(61,131,229,${(0.11 + 0.12 * Math.sin(i * 0.65) ** 2) * d})`;
        backdrop.stroke();
      }
    } else {
      glow(w * 0.52, h * 0.72, w * 0.58, 0.64);
      glow(w * 0.67, h * 0.39, h * 0.42, 0.31);
      for (let row = 0; row < 20; row++) {
        const z = row / 20,
          y = h * 0.42 + z * z * h * 0.66,
          spread = 0.14 + z * 1.04;
        for (let col = -20; col <= 20; col++) {
          const x = w * 0.53 + (col / 20) * w * 0.67 * spread;
          const yy = y + Math.sin(col * 0.31 + row * 0.43) * h * 0.036 * z;
          backdrop.fillStyle = `rgba(96,174,255,${(0.11 + 0.38 * z) * d})`;
          backdrop.beginPath();
          backdrop.arc(x, yy, 0.44 + z * 1.06, 0, Math.PI * 2);
          backdrop.fill();
        }
      }
    }
    for (let i = 0; i < 185; i++) {
      const p = dust[i % dust.length],
        x = ((p[0] + Math.floor(i / dust.length) * 0.413) % 1) * w;
      const y = p[1] * h;
      const r = i % 19 === 0 ? 2 + p[2] * 2.4 : 0.35 + p[2] * 1.3;
      backdrop.fillStyle = `rgba(102,165,255,${(0.12 + p[2] * 0.38) * d})`;
      backdrop.beginPath();
      backdrop.arc(x, y, r, 0, Math.PI * 2);
      backdrop.fill();
    }
  }

  mountScene({
    defaults: {
      speed: 0.7,
      light: 85,
      depth: 75,
      backdrop: 'points-fins',
      backdropLight: 75,
    },
    draw({ w, h, width, height, t, mx, my, mobile, settings }) {
      g.setTransform(width / w, 0, 0, height / h, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      const { light, depth, transparent, backdrop, backdropLight } = settings;
      if (!transparent) {
        g.fillStyle = '#010208';
        g.fillRect(0, 0, w, h);
        let bg = g.createRadialGradient(
          w * 0.55,
          h * 0.55,
          0,
          w * 0.5,
          h * 0.5,
          w * 0.7,
        );
        bg.addColorStop(0, '#061b42');
        bg.addColorStop(0.5, '#03091c');
        bg.addColorStop(1, '#010208');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        for (let p of dust) {
          g.fillStyle = `rgba(60,125,240,${p[2] * 0.13})`;
          g.beginPath();
          g.arc(p[0] * w, p[1] * h, 1 + p[2] * 2, 0, 6.283);
          g.fill();
        }
      }
      if (!transparent && backdrop !== 'original') {
        paintBackdrop(w, h, backdropLight, backdrop);
        g.drawImage(background, 0, 0, w, h);
      }
      let k = light / 100;
      function point(f, u) {
        const a = f.a + u * 5.2 + t * 0.12;
        const spread = 0.14 + 0.65 * Math.pow(Math.abs(u - 0.48) * 2, 1.4);
        const yy = 0.79 - 0.59 * u + 0.16 * Math.sin(u * 6.28 + 0.5);
        return [
          w * (u * 1.35 - 0.17) + Math.sin(a) * f.b * w * 0.045 + mx * 12 * f.z,
          h * (yy + Math.cos(a) * f.b * spread * 0.32 + f.group * 0.018) +
            my * 18 * f.z,
        ];
      }
      function path(f, a, b, n) {
        g.beginPath();
        for (let j = 0; j <= n; j++) {
          let p = point(f, a + ((b - a) * j) / n);
          j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]);
        }
      }
      g.globalCompositeOperation = 'lighter';
      g.lineCap = 'round';
      for (let f of fibers) {
        let focus = Math.exp(-Math.pow(((f.z - 0.68) * depth) / 38, 2)),
          width = 0.45 + f.z * 1.7,
          rgb =
            f.group === 0
              ? '35,95,255'
              : f.group === 1
                ? '35,170,255'
                : '100,205,255';
        const sin = Math.sin(f.a + t * 0.12) * f.b,
          cos = Math.cos(f.a + t * 0.12) * f.b;
        const samples = backbones[mobile ? 46 : 80];
        const offsetX = mx * 12 * f.z,
          offsetY = my * 18 * f.z + h * f.group * 0.018;
        g.beginPath();
        for (let i = 0; i < samples.length; i++) {
          const [baseX, baseY, cu, su, spread] = samples[i];
          const x = w * (baseX + (sin * cu + cos * su) * 0.045) + offsetX;
          const y =
            h * (baseY + (cos * cu - sin * su) * spread * 0.32) + offsetY;
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.strokeStyle = `rgba(${rgb},${0.035 * k})`;
        g.lineWidth = 7 + f.z * 8;
        g.stroke();
        g.strokeStyle = `rgba(${rgb},${(0.08 + 0.27 * focus) * k})`;
        g.lineWidth = width;
        g.stroke();
        for (let j = 0; j < 2; j++) {
          let u = (f.phase + t * f.rate + j * 0.5) % 1,
            lo = Math.max(0, u - f.len),
            p = point(f, u),
            q = point(f, lo);
          let grad = g.createLinearGradient(q[0], q[1], p[0] + 0.01, p[1]);
          grad.addColorStop(0, `rgba(${rgb},0)`);
          grad.addColorStop(0.65, `rgba(${rgb},${0.65 * k * focus})`);
          grad.addColorStop(1, `rgba(225,248,255,${k * focus})`);
          path(f, lo, u, mobile ? 8 : 15);
          g.strokeStyle = `rgba(${rgb},${0.09 * k * focus})`;
          g.lineWidth = width * 7;
          g.stroke();
          g.strokeStyle = grad;
          g.lineWidth = width * 1.6;
          g.stroke();
          let r = 3 + f.z * 7,
            halo = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
          halo.addColorStop(0, `rgba(210,240,255,${0.8 * k * focus})`);
          halo.addColorStop(0.2, `rgba(${rgb},${0.45 * k * focus})`);
          halo.addColorStop(1, `rgba(${rgb},0)`);
          g.fillStyle = halo;
          g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r);
        }
      }
      if (!transparent) {
        g.globalCompositeOperation = 'source-over';
        let vignette = g.createRadialGradient(
          w * 0.5,
          h * 0.5,
          h * 0.18,
          w * 0.5,
          h * 0.5,
          w * 0.75,
        );
        vignette.addColorStop(0, 'rgba(0,0,0,0)');
        vignette.addColorStop(1, 'rgba(0,0,5,.65)');
        g.fillStyle = vignette;
        g.fillRect(0, 0, w, h);
      }
      g.globalCompositeOperation = 'source-over';
    },
  });
})();
