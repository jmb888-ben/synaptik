// Original analytic heightfield: shallow pearl waves, lit from the upper left.
const surfaces = [];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const MAX_RIPPLES = 6;
const palettes = {
  light: {
    surface: '#eef0f2', rgb: [238 / 255, 240 / 255, 242 / 255],
    shadow: '143,157,174', shadowAlpha: 0.17, reflection: '255,255,255', reflectionAlpha: 0.76,
    fallback: 'repeating-radial-gradient(ellipse at 60% 48%,#e6e9ed 0 17px,#fafbfc 22px,#e6e9ed 35px,#dce1e6 42px,#eef0f2 54px)'
  },
  dark: {
    surface: '#101417', rgb: [16 / 255, 20 / 255, 23 / 255],
    shadow: '0,1,2', shadowAlpha: 0.45, reflection: '38,55,64', reflectionAlpha: 0.24,
    fallback: 'repeating-radial-gradient(ellipse at 60% 48%,#101417 0 17px,#15252b 22px,#101417 35px,#010304 42px,#101417 54px)'
  }
};
if (document.documentElement.dataset.previewTone === 'cinema') {
  palettes.dark.surface = '#08090a';
  palettes.dark.rgb = [8 / 255, 9 / 255, 10 / 255];
  palettes.dark.fallback = palettes.dark.fallback.replaceAll('#101417', '#08090a');
}
let theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
let reduced = motion.matches, paused = false, frame = 0, previous = 0, clock = 4.2;

const vertexSource = `
attribute vec2 aPosition;
void main() { gl_Position = vec4(aPosition, 0.0, 1.0); }
`;
const fragmentSource = `
precision PRECISION float;
uniform vec2 uSize;
uniform float uTime;
uniform vec4 uRipples[6];
uniform vec3 uSurface;
uniform float uDark;

vec2 surfacePoint(vec2 uv) {
  vec2 p = (uv - vec2(0.5, 0.46)) * vec2(uSize.x / uSize.y, 1.72) * 1.35;
  p.x *= 1.0 + 0.13 * p.y;
  return p;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  vec2 p = surfacePoint(uv);
  vec2 center = vec2(0.018 * sin(uTime * 0.07), 0.012 * cos(uTime * 0.06));
  vec2 delta = p - center;
  float radius = max(length(delta), 0.001);
  float phase = radius * 25.0 - uTime * 1.12;
  float envelope = exp(-1.7 * radius * radius);
  float slope = 0.0068 * envelope * (25.0 * cos(phase) - 3.4 * radius * sin(phase));
  slope += 0.0014 * envelope * 38.0 * cos(radius * 38.0 - uTime * 0.76 + 0.8);
  vec2 gradient = delta / radius * slope * smoothstep(0.015, 0.09, radius);
  gradient += vec2(0.004 * cos(p.x * 7.0 + uTime * 0.15),
                   0.003 * sin(p.y * 8.0 - uTime * 0.12));

  for (int i = 0; i < 6; i++) {
    float age = uTime - uRipples[i].z;
    if (uRipples[i].w > 0.0 && age >= 0.0 && age < 10.0) {
      vec2 d = p - uRipples[i].xy;
      float r = max(length(d), 0.004);
      float q = r - age * 0.24;
      float attenuation = exp(-q * q / 0.045 - age * 0.28);
      float derivative = 29.0 * cos(q * 29.0) - 44.444 * q * sin(q * 29.0);
      gradient += d / r * (0.008 * uRipples[i].w * attenuation * derivative);
    }
  }

  vec3 normal = normalize(vec3(-gradient, 1.0));
  vec3 light = normalize(vec3(-0.7, 0.8, 1.3));
  vec3 view = normalize(vec3(0.0, -0.8, 1.4));
  vec3 halfVector = normalize(light + view);
  float diffuse = (dot(normal, light) - light.z) * 0.38;
  float gloss = pow(max(dot(normal, halfVector), 0.0), 26.0)
              - pow(halfVector.z, 26.0);
  vec3 diffuseTint = mix(vec3(0.68, 0.72, 0.79), vec3(0.18, 0.28, 0.33), uDark);
  vec3 glossTint = mix(vec3(1.0), vec3(0.78, 0.94, 1.0), uDark);
  vec3 shaded = uSurface + diffuse * diffuseTint + gloss * mix(0.075, 0.034, uDark) * glossTint;
  float edge = smoothstep(0.0, 0.16, uv.x) * smoothstep(0.0, 0.16, 1.0 - uv.x)
             * smoothstep(0.0, 0.19, uv.y) * smoothstep(0.0, 0.19, 1.0 - uv.y);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  shaded += (grain - 0.5) * 0.0013;
  gl_FragColor = vec4(mix(uSurface, shaded, edge), 1.0);
}
`;

function canRun() {
  return !paused && !reduced && !document.hidden && surfaces.some(s => s.visible && !s.lost);
}

function schedule() {
  if (canRun()) {
    if (!frame) { previous = performance.now(); frame = requestAnimationFrame(tick); }
  } else if (frame) { cancelAnimationFrame(frame); frame = 0; }
}

function tick(now) {
  frame = 0;
  if (!canRun()) return;
  clock += Math.min((now - previous) / 1000, 0.06);
  previous = now;
  for (const surface of surfaces) {
    if (surface.visible && !surface.lost && (surface.gl || now - surface.lastPaint >= 32)) {
      surface.draw(); surface.lastPaint = now;
    }
  }
  frame = requestAnimationFrame(tick);
}

class WaterSurface {
  constructor(canvas) {
    this.canvas = canvas;
    this.ripples = [];
    this.data = new Float32Array(MAX_RIPPLES * 4);
    this.lastPointer = 0;
    this.lastPaint = 0;
    this.lost = false;
    const bounds = canvas.getBoundingClientRect();
    this.visible = bounds.bottom > 0 && bounds.top < innerHeight;
    try {
      this.gl = canvas.getContext('webgl', {
        alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'
      });
    } catch { this.gl = null; }
    if (this.gl) this.initialize();
    else this.fallback('unavailable');
    if (this.gl) this.canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault(); this.fallback('context-lost'); this.resize(); schedule();
    }, { once: true });
    this.syncTheme();
    this.resize();
    this.bindPointer();
  }

  bindPointer() {
    if (this.boundCanvas === this.canvas) return;
    this.boundCanvas = this.canvas;
    this.canvas.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || performance.now() - this.lastPointer < 150) return;
      this.lastPointer = performance.now();
      this.pointer(event, 0.13);
    }, { passive: true });
    this.canvas.addEventListener('pointerdown', event => this.pointer(event, 0.85), { passive: true });
  }

  fallback(reason, detail = '') {
    console.warn(`[Water] WebGL ${reason}; using Canvas 2D.${detail ? ` ${detail.replace(/\s+/g, ' ').slice(0, 240)}` : ''}`);
    if (this.gl) {
      const oldCanvas = this.canvas;
      this.canvas = oldCanvas.cloneNode(false);
      oldCanvas.replaceWith(this.canvas);
      this.observer?.unobserve(oldCanvas); this.observer?.observe(this.canvas);
      this.resizeObserver?.unobserve(oldCanvas); this.resizeObserver?.observe(this.canvas);
    }
    this.gl = null;
    try { this.context = this.canvas.getContext('2d', { alpha: false }); }
    catch { this.context = null; }
    this.lost = !this.context;
    this.canvas.dataset.renderer = this.context ? 'canvas2d' : 'css';
    this.canvas.dataset.rendererReason = reason;
    this.canvas.parentElement?.classList.toggle('water-fallback', this.lost);
    this.canvas.style.visibility = this.lost ? 'hidden' : '';
    this.syncTheme();
    this.bindPointer();
  }

  syncTheme() {
    const palette = palettes[theme], stage = this.canvas.parentElement;
    this.canvas.dataset.waterTheme = theme;
    if (this.lost && stage) {
      stage.style.backgroundColor = palette.surface;
      stage.style.backgroundImage = palette.fallback;
    }
  }

  initialize() {
    const gl = this.gl;
    try {
      const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT).precision ? 'highp' : 'mediump';
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          const message = gl.getShaderInfoLog(shader) || 'Shader rejected';
          gl.deleteShader(shader); throw Object.assign(new Error(message), { reason: 'compile' });
        }
        return shader;
      };
      const vertex = compile(gl.VERTEX_SHADER, vertexSource);
      const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource.replace('PRECISION', precision));
      this.program = gl.createProgram();
      gl.attachShader(this.program, vertex); gl.attachShader(this.program, fragment);
      gl.linkProgram(this.program); gl.deleteShader(vertex); gl.deleteShader(fragment);
      if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
        throw Object.assign(new Error(gl.getProgramInfoLog(this.program) || 'Program rejected'), { reason: 'link' });
      }
      gl.useProgram(this.program);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(this.program, 'aPosition');
      gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      this.sizeUniform = gl.getUniformLocation(this.program, 'uSize');
      this.timeUniform = gl.getUniformLocation(this.program, 'uTime');
      this.rippleUniform = gl.getUniformLocation(this.program, 'uRipples[0]');
      this.surfaceUniform = gl.getUniformLocation(this.program, 'uSurface');
      this.darkUniform = gl.getUniformLocation(this.program, 'uDark');
      this.canvas.parentElement?.classList.remove('water-fallback');
      this.canvas.style.visibility = '';
      this.canvas.dataset.renderer = 'webgl';
      this.canvas.dataset.rendererReason = 'ready';
    } catch (error) { this.fallback(error.reason || 'initialization', error.message || ''); }
  }

  resize() {
    if (this.lost) return;
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, matchMedia('(max-width: 700px)').matches ? 1.2 : 1.6);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width; this.canvas.height = height;
    }
    this.gl?.viewport(0, 0, width, height);
    this.draw();
  }

  draw() {
    if (this.lost) return;
    if (this.context) { this.drawCanvas(); return; }
    const gl = this.gl;
    this.data.fill(0);
    this.ripples.forEach((ripple, index) => this.data.set(ripple, index * 4));
    gl.useProgram(this.program);
    gl.uniform2f(this.sizeUniform, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.timeUniform, clock);
    gl.uniform4fv(this.rippleUniform, this.data);
    gl.uniform3fv(this.surfaceUniform, palettes[theme].rgb);
    gl.uniform1f(this.darkUniform, theme === 'dark' ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  drawCanvas() {
    const ctx = this.context, width = this.canvas.width, height = this.canvas.height;
    const palette = palettes[theme];
    ctx.fillStyle = palette.surface; ctx.fillRect(0, 0, width, height);
    const maxRadius = Math.min(width * 0.46, height * 0.7), spacing = maxRadius / 5;
    const centerX = width * 0.5, centerY = height * 0.54;
    const smooth = value => { const x = Math.max(0, Math.min(1, value)); return x * x * (3 - 2 * x); };
    const ring = (x, y, radius, opacity, band = spacing * 0.32) => {
      if (radius < 1 || opacity < 0.002) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.58);
      const rim = (offset, color, alpha) => {
        const outer = radius + band;
        const gradient = ctx.createRadialGradient(offset, offset, Math.max(0, radius - band), offset, offset, outer);
        gradient.addColorStop(0, `rgba(${color},0)`);
        gradient.addColorStop(0.23, `rgba(${color},${alpha * opacity * 0.16})`);
        gradient.addColorStop(0.5, `rgba(${color},${alpha * opacity})`);
        gradient.addColorStop(0.77, `rgba(${color},${alpha * opacity * 0.16})`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = gradient;
        ctx.fillRect(-outer - band, -outer - band, (outer + band) * 2, (outer + band) * 2);
      };
      rim(band * 0.2, palette.shadow, palette.shadowAlpha);
      rim(-band * 0.2, palette.reflection, palette.reflectionAlpha);
      ctx.restore();
    };
    const phase = (clock * 0.08) % 1;
    for (let i = 0; i < 5; i++) {
      const position = i + 0.3 + phase;
      const fade = smooth(position - 0.3) * (1 - smooth(position - 4.3));
      ring(centerX, centerY, position * spacing, fade);
    }
    for (const [x, y, birth, strength] of this.ripples) {
      const age = clock - birth;
      if (age < 0 || age > 10) continue;
      const cx = centerX + x * height / 1.35 / (1 + 0.13 * y);
      const cy = centerY - y * height / (1.72 * 1.35);
      ring(cx, cy, age * 0.24 * height / 1.35,
        Math.min(1.3, strength * 1.35) * Math.exp(-age * 0.38) * Math.min(1, age * 4));
    }
  }

  ripple(x, y, strength) {
    if (reduced || paused || this.lost || !this.visible) return;
    this.ripples.push([x, y, clock, Math.min(2, Math.max(0, Number(strength) || 0))]);
    if (this.ripples.length > MAX_RIPPLES) this.ripples.shift();
    schedule();
  }

  pointer(event, strength) {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const y = (1 - (event.clientY - rect.top) / rect.height - 0.46) * 1.72 * 1.35;
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * rect.width / rect.height * 1.35 * (1 + 0.13 * y);
    this.ripple(x, y, strength);
  }
}

function heroWater() {
  return surfaces.find(surface => surface.canvas.dataset.water === 'hero') || surfaces[0];
}

export function triggerWater(strength = 1.3) {
  heroWater()?.ripple(0, 0, strength);
}

// The header lends its live canvas to the intro, preserving the simulation clock and ripples.
export function borrowHeroWater(host) {
  const surface = heroWater();
  if (!surface) return () => {};
  const stage = surface.canvas.parentElement;
  const anchor = document.createComment('header water');
  stage.before(anchor);
  host.append(stage);
  surface.visible = true;
  surface.resize();
  triggerWater();
  schedule();

  return () => {
    // Fade the last pearl frame while the same live surface resumes in the header.
    const still = stage.cloneNode(true);
    const copy = still.querySelector('canvas');
    copy.removeAttribute('data-water');
    if (!surface.lost) {
      surface.draw();
      copy.getContext('2d')?.drawImage(surface.canvas, 0, 0);
    }
    host.append(still);
    anchor.replaceWith(stage);
    surface.resize();
  };
}

export function startIntroWater(host) {
  const stage = document.createElement('div');
  stage.className = 'water-stage';
  const canvas = stage.appendChild(document.createElement('canvas'));
  host.append(stage);
  const surface = new WaterSurface(canvas);
  surface.visible = true;
  surface.ripple(0, 0, 1.3);
  surfaces.push(surface);
  schedule();
  return () => {
    surfaces.splice(surfaces.indexOf(surface), 1);
    schedule();
  };
}

export function setWaterPaused(value) {
  paused = Boolean(value);
  schedule();
}

function initializeWater() {
  theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      const surface = surfaces.find(item => item.canvas === entry.target);
      if (surface) surface.visible = entry.isIntersecting;
    }
    schedule();
  }) : null;
  const resizeObserver = 'ResizeObserver' in window ? new ResizeObserver(entries => {
    for (const entry of entries) surfaces.find(item => item.canvas === entry.target)?.resize();
  }) : null;
  document.querySelectorAll('[data-water]').forEach(canvas => {
    const surface = new WaterSurface(canvas);
    surface.observer = observer; surface.resizeObserver = resizeObserver;
    surfaces.push(surface);
    if (canvas.dataset.water === 'contact') surface.ripple(0, 0, 1.3);
    observer?.observe(surface.canvas); resizeObserver?.observe(surface.canvas);
  });
  addEventListener('resize', () => { surfaces.forEach(surface => surface.resize()); schedule(); }, { passive: true });
  document.addEventListener('visibilitychange', schedule);
  motion.addEventListener('change', event => { reduced = event.matches; schedule(); });
  schedule();
}

addEventListener('synaptik-theme-change', event => {
  const next = event.detail?.theme === 'dark' ? 'dark' : 'light';
  if (next === theme) return;
  theme = next;
  // Repaint at the same simulation time, including paused and offscreen canvases.
  for (const surface of surfaces) { surface.syncTheme(); surface.draw(); }
});

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initializeWater, { once: true });
else initializeWater();
