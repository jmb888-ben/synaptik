// Renderer derived from the validated core block (see README).
(() => {
  'use strict';
  const c = document.querySelector('canvas');
  const g = c.getContext('2d', { alpha: true });
  if (!g) return;
  let seed = 341;
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const fibers = Array.from({ length: 110 }, () => ({
    offset: rand() - 0.5,
    phase: rand() * 6.28,
    depth: rand(),
    pulse: rand(),
    rate: 0.12 + rand() * 0.2,
  }));
  const vertices = Array.from({ length: 180 }, (_, i) => {
    let y = 1 - (2 * (i + 0.5)) / 180,
      r = Math.sqrt(1 - y * y),
      a = i * 2.399963;
    return [r * Math.cos(a), y, r * Math.sin(a)];
  });
  const edges = [];
  vertices.forEach((v, i) => {
    vertices
      .map((p, j) => ({
        j,
        d: Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]),
      }))
      .filter((p) => p.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 5)
      .forEach((p) => {
        if (p.j > i) edges.push([i, p.j]);
      });
  });
  const stars = Array.from({ length: 130 }, () => [rand(), rand(), rand()]);
  function glow(x, y, r, color, a) {
    let z = g.createRadialGradient(x, y, 0, x, y, r);
    z.addColorStop(0, `rgba(${color},${a})`);
    z.addColorStop(0.15, `rgba(${color},${a * 0.6})`);
    z.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = z;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function flow(w, h, k, density, t, my) {
    function point(f, u) {
      let envelope = 0.42 + 0.58 * Math.pow(Math.sin(Math.PI * (u + 0.04)), 2);
      return [
        w * (u * 1.25 - 0.125),
        h *
          (0.5 +
            0.32 * Math.cos(u * Math.PI) +
            f.offset * 0.7 * envelope +
            0.055 * Math.sin(u * 8 + f.phase + t * 0.22) +
            my * 0.1 * Math.sin(u * 3.14)),
      ];
    }
    g.globalCompositeOperation = 'lighter';
    let count = Math.floor(20 + density * 0.9);
    for (let i = 0; i < count; i++) {
      let f = fibers[i],
        rgb =
          i % 5 === 0 ? '95,110,255' : i % 3 === 0 ? '50,210,255' : '15,95,255';
      g.beginPath();
      for (let j = 0; j <= 90; j++) {
        let p = point(f, j / 90);
        j ? g.lineTo(...p) : g.moveTo(...p);
      }
      g.strokeStyle = `rgba(${rgb},${0.055 * k})`;
      g.lineWidth = 7 + f.depth * 5;
      g.stroke();
      g.strokeStyle = `rgba(${rgb},${0.36 * k})`;
      g.lineWidth = 0.6 + f.depth * 1.5;
      g.stroke();
      for (let n = 0; n < 3; n++) {
        let u = (f.pulse + t * f.rate + n / 3) % 1;
        g.beginPath();
        for (let j = 0; j <= 12; j++) {
          let p = point(f, Math.max(0, u - 0.045 + (j * 0.045) / 12));
          j ? g.lineTo(...p) : g.moveTo(...p);
        }
        g.strokeStyle = `rgba(80,165,255,${0.35 * k})`;
        g.lineWidth = 5;
        g.stroke();
        g.strokeStyle = `rgba(210,245,255,${0.9 * k})`;
        g.lineWidth = 1.6;
        g.stroke();
        let p = point(f, u);
        glow(p[0], p[1], 8, '70,180,255', k * 0.7);
      }
    }
  }
  // Interleave three depths so that reducing density preserves the whole volume.
  const neurons = Array.from({ length: 180 }, (_, i) => {
    const layer = i % 3,
      ring = Math.floor(i / 3),
      count = 60;
    const y = 1 - (2 * (ring + 0.5)) / count;
    const azimuth = ring * 2.399963 + layer * 2.04 + Math.sin(i * 1.41) * 0.2;
    const radial = [0.9, 0.69, 0.43][layer] + 0.047 * Math.sin(i * 7.31);
    const latitude = Math.sqrt(1 - y * y) * radial;
    // Keep an uneven curvature around the two hemispheres.
    const x = Math.cos(azimuth) * latitude;
    return [
      x + 0.036 * Math.tanh(x * 12) * (1 - y * y),
      y * radial * 0.97,
      Math.sin(azimuth) * latitude,
    ];
  });
  const synapses = [];
  const seen = new Set();
  for (const [i, p] of neurons.entries()) {
    const byDistance = neurons
      .map((n, j) => [j, Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2])])
      .filter(([j]) => i !== j)
      .sort((a, b) => a[1] - b[1]);
    const neighbors = byDistance.slice(0, 3);
    const crossLayer = byDistance.find(([j]) => j % 3 !== i % 3);
    if (crossLayer && !neighbors.includes(crossLayer))
      neighbors.push(crossLayer);
    for (const [j] of neighbors) {
      const a = Math.min(i, j),
        b = Math.max(i, j),
        key = a * neurons.length + b;
      if (seen.has(key)) continue;
      seen.add(key);
      synapses.push([a, b]);
    }
  }

  const signalSprite = document.createElement('canvas');
  signalSprite.width = signalSprite.height = 24;
  const signalContext = signalSprite.getContext('2d');
  const signalGradient = signalContext.createRadialGradient(
    12,
    12,
    0,
    12,
    12,
    12,
  );
  signalGradient.addColorStop(0, 'rgba(134,228,255,1)');
  signalGradient.addColorStop(0.24, 'rgba(59,184,255,.55)');
  signalGradient.addColorStop(1, 'rgba(28,114,255,0)');
  signalContext.fillStyle = signalGradient;
  signalContext.fillRect(0, 0, 24, 24);
  function signal(x, y, r, alpha) {
    g.globalAlpha = Math.max(0, Math.min(1, alpha));
    g.drawImage(signalSprite, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = 1;
  }
  function drawNeurons(project, r, t, k, density) {
    const points = neurons.map(project);
    const count = Math.floor(45 + density * 1.35);
    const enabled = (i) => i < count;
    for (const [i, j] of synapses) {
      if (!enabled(i) || !enabled(j)) continue;
      const a = points[i],
        b = points[j];
      const bend = (i % 2 ? 1 : -1) * 0.056;
      const midX = (a[0] + b[0]) / 2 + (b[1] - a[1]) * bend * 6;
      const midY = (a[1] + b[1]) / 2 - (b[0] - a[0]) * bend * 6;
      const depth = 0.56 + (0.4 * (a[2] + b[2])) / 2;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.quadraticCurveTo(midX, midY, b[0], b[1]);
      g.lineWidth = 0.64;
      g.strokeStyle = `rgba(65,174,255,${0.56 * k * depth})`;
      g.stroke();
      const f = (t * (0.22 + (i % 7) * 0.025) + i * 0.173) % 1,
        q = 1 - f;
      const x = q * q * a[0] + 2 * q * f * midX + f * f * b[0];
      const y = q * q * a[1] + 2 * q * f * midY + f * f * b[1];
      signal(
        x,
        y,
        Math.max(2.4, r * 0.025),
        Math.sin(f * Math.PI) * 0.74 * k * depth,
      );
    }
    for (const [i, point] of points.entries()) {
      if (!enabled(i)) continue;
      const [x, y, z] = point;
      const pulse = 0.47 + 0.53 * (0.5 + 0.5 * Math.sin(t * 2.7 + i * 2.39));
      const size = Math.max(2.4, r * 0.028) * (0.75 + 0.38 * pulse);
      signal(x, y, size, k * pulse * (0.66 + 0.37 * z));
      g.fillStyle = `rgba(192,244,255,${k * pulse * (0.74 + 0.24 * z)})`;
      g.beginPath();
      g.arc(x, y, Math.max(0.7, size * 0.2), 0, Math.PI * 2);
      g.fill();
    }
  }

  function core(w, h, k, density, t, mx, my) {
    let x = w / 2 + mx * 12,
      y = h * 0.46 + Math.sin(t * 0.7) * 7 + my * 8,
      r = Math.min(w * 0.39, h * 0.34);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.ellipse(
        x,
        h * 0.85,
        r * (0.65 + i * 0.15),
        r * (0.09 + i * 0.025),
        0,
        0,
        Math.PI * 2,
      );
      g.strokeStyle = `rgba(65,155,255,${0.16 * k})`;
      g.lineWidth = 1;
      g.stroke();
    }
    glow(x, h * 0.85, r * 0.9, '15,80,200', 0.16 * k);
    let glass = g.createRadialGradient(
      x - r * 0.4,
      y - r * 0.5,
      r * 0.08,
      x,
      y,
      r,
    );
    glass.addColorStop(0, 'rgba(130,190,255,.10)');
    glass.addColorStop(0.65, 'rgba(20,60,130,.025)');
    glass.addColorStop(0.9, 'rgba(50,130,220,.08)');
    glass.addColorStop(1, 'rgba(150,220,255,.30)');
    g.fillStyle = glass;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    let a = t * 0.3 + mx * 1.5,
      b = 0.25 + my * 0.9,
      ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b);
    let pts = vertices.map((v) => {
      let X = v[0] * ca + v[2] * sa,
        Z = v[2] * ca - v[0] * sa,
        Y = v[1] * cb - Z * sb;
      Z = v[1] * sb + Z * cb;
      let s = r * 0.71 * (1 + Z * 0.13);
      return [x + X * s, y + Y * s, Z];
    });
    let count = Math.floor(45 + density * 1.35);
    for (let [i, j] of edges) {
      if (i >= count || j >= count) continue;
      let p = pts[i],
        q = pts[j],
        alpha = (0.09 + (0.25 * (p[2] + q[2] + 2)) / 4) * k;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(q[0], q[1]);
      g.strokeStyle = `rgba(35,145,255,${alpha * 0.3})`;
      g.lineWidth = 4;
      g.stroke();
      g.strokeStyle = `rgba(135,220,255,${alpha})`;
      g.lineWidth = 0.8;
      g.stroke();
    }
    pts.slice(0, count).forEach((p, i) => {
      if (p[2] < -0.3) return;
      let a = (0.4 + 0.6 * Math.sin(t * 1.8 + i) * Math.sin(t * 1.8 + i)) * k;
      glow(p[0], p[1], 4, '50,180,255', a * 0.44);
      g.fillStyle = `rgba(220,250,255,${a})`;
      g.fillRect(p[0], p[1], 1.6, 1.6);
    });
    const project = ([vx, vy, vz]) => {
      const turn = a * 0.62;
      const X = vx * Math.cos(turn) + vz * Math.sin(turn);
      let Z = vz * Math.cos(turn) - vx * Math.sin(turn);
      const Y = vy * cb - Z * sb;
      Z = vy * sb + Z * cb;
      const scale = r * 0.96 * (1 + Z * 0.09);
      return [x + X * scale, y + Y * scale, Z];
    };
    drawNeurons(project, r, t, k, density);
    const shell = g.createLinearGradient(x - r, y - r, x + r, y + r);
    shell.addColorStop(0, `rgba(180,233,255,${k * 0.62})`);
    shell.addColorStop(0.42, `rgba(79,170,255,${k * 0.31})`);
    shell.addColorStop(0.77, `rgba(150,221,255,${k * 0.65})`);
    shell.addColorStop(1, `rgba(81,182,255,${k * 0.82})`);
    g.strokeStyle = shell;
    g.lineWidth = Math.max(1.3, r * 0.014);
    g.beginPath();
    g.arc(x, y, r * 0.944, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(x, y, r * 0.895, 0.22, 1.52);
    g.strokeStyle = `rgba(126,205,255,${k * 0.56})`;
    g.lineWidth = Math.max(1, r * 0.012);
    g.stroke();
    g.shadowColor = '#60baff';
    g.shadowBlur = 15 * k;
    g.strokeStyle = `rgba(155,215,255,${0.7 * k})`;
    g.lineWidth = 1.7;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.stroke();
    g.shadowBlur = 0;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.arc(x, y, r - i * 0.8, 3.8, 5.25);
      g.strokeStyle = `rgba(210,240,255,${0.18 * k})`;
      g.lineWidth = 2;
      g.stroke();
    }
    let beam = g.createLinearGradient(x - 12, 0, x + 12, 0);
    beam.addColorStop(0, 'rgba(20,100,255,0)');
    beam.addColorStop(0.5, `rgba(120,210,255,${0.55 * k})`);
    beam.addColorStop(1, 'rgba(20,100,255,0)');
    g.fillStyle = beam;
    g.fillRect(x - 12, 0, 24, y - r);
    g.fillRect(x - 5, y + r, 10, Math.max(0, h * 0.85 - y - r));
    glow(x, y - r, 22, '100,200,255', 0.6 * k);
  }

  const legacyFlow =
    new URLSearchParams(location.search).get('variant') === 'flow1';
  mountScene({
    defaults: { light: 85, density: legacyFlow ? 80 : 100 },
    draw({ w, h, width, height, t, mx, my, mobile, settings }) {
      g.setTransform(width / w, 0, 0, height / h, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, w, h);
      const { transparent, light, density } = settings;
      if (!transparent) {
        g.fillStyle = '#02040d';
        g.fillRect(0, 0, w, h);
        glow(w * 0.5, h * 0.5, w * 0.55, '8,30,90', 0.4);
        for (let p of stars) {
          g.fillStyle = `rgba(120,180,255,${p[2] * 0.2})`;
          g.fillRect(p[0] * w, p[1] * h, 1, 1);
        }
      }
      let k = light / 100;
      if (legacyFlow) flow(w, h, k, density, t, my);
      else core(w, h, k, density, t, mx, my);
      g.globalCompositeOperation = 'source-over';
    },
  });
})();
