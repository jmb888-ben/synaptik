// Renderer derived from the validated Earth V3 shader (see README).
(() => {
  'use strict';
  const vertexSource = `attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p,0.,1.);}`;
  // The iframe can be narrow even on desktop. Use the host viewport for this choice.
  let mobileComposite = matchMedia('(max-width: 600px)').matches;
  try { mobileComposite = parent.matchMedia('(max-width: 600px)').matches; } catch { /* Cross-origin embed. */ }
  const fragmentSource = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 uv;uniform vec2 res;uniform float angle,tilt,lights,halo;uniform sampler2D night,day,cloud;uniform float transparent;
  vec4 composite(vec3 rgb, float alpha){return vec4(${mobileComposite ? "rgb * alpha" : "rgb"},alpha);}
  void main(){
  vec2 p=uv*res/min(res.x,res.y)/.83;float r=length(p);
  vec3 col=vec3(.001,.003,.009);
  float star=fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.5453);
  col+=vec3(.35,.5,.75)*step(.99965,star)*.35;
  if(r>1.){
  float a=exp(-(r-1.)*39.)*halo;
  float glow=max(0.,a*(.55+.45*p.y));
  col+=vec3(.015,.20,.65)*glow;
  if(transparent>.5){
    float wing=1.-exp(-glow*.92);
    gl_FragColor=composite(vec3(.026,.29,.88),wing);
    return;
  }
  }else{
  float z=sqrt(max(0.,1.-r*r));
  vec3 n=vec3(p,z);
  float ct=cos(tilt),st=sin(tilt);
  vec3 q=vec3(n.x,n.y*ct+n.z*st,n.z*ct-n.y*st);
  vec2 t=vec2(fract(atan(q.x,q.z)/6.2831853+.5+angle),asin(clamp(q.y,-1.,1.))/3.14159265+.5);
  vec3 surface=texture2D(day,t).rgb;
  vec3 city=texture2D(night,t).rgb;
  float clouds=texture2D(cloud,t+vec2(fract(angle*.015),0.)).r;
  float moon=.13+.87*max(0.,dot(n,normalize(vec3(.4,.8,.2))));
  col=pow(surface,vec3(1.4))*vec3(.17,.28,.48)*moon;
  col+=vec3(.18,.28,.43)*pow(clouds,2.)*moon*.3;
  float lum=dot(city,vec3(.299,.587,.114));
  col+=pow(lum,.83)*vec3(1.,.72,.35)*lights;
  col+=pow(1.-z,3.8)*vec3(.04,.31,.95)*halo*(.5+.5*moon);
  col+=pow(1.-z,18.)*vec3(.18,.55,1.)*halo*.5;
  }
  float edge=1.5/min(res.x,res.y);
  float mask=transparent>.5 ? 1.-smoothstep(1.-edge,1.,r) : 1.;
  gl_FragColor=composite(1.-exp(-col*1.35),mask);
  }`;
  const canvas = document.querySelector('canvas');
  const routesCanvas = document.getElementById('routes');
  const message = document.getElementById('message');
  const fallback = document.getElementById('earth-fallback');
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: mobileComposite,
  });

  function showFallback(text) {
    canvas.classList.add('still');
    routesCanvas.hidden = true;
    if (!fallback.getAttribute('src'))
      fallback.src = '../textures/earth-poster.png';
    fallback.hidden = false;
    message.hidden = false;
    message.dataset.state = 'fallback';
    message.textContent = text;
  }

  if (!gl) {
    showFallback('WebGL indisponible · aperçu fixe');
    return;
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const detail = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(detail);
    }
    return shader;
  }

  const layers = [
    { name: 'night', fallback: [0, 0, 0, 255] },
    { name: 'day', fallback: [12, 25, 48, 255] },
    { name: 'cloud', fallback: [0, 0, 0, 255] },
  ];
  let uniforms;
  let textures;
  let ready = false;
  let requested;
  let generation = 0;
  let angle = 0.35;
  let tilt = 0.3;
  let drag = null;

  function initialize() {
    const vertex = compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    uniforms = Object.fromEntries(
      [
        'res',
        'angle',
        'tilt',
        'lights',
        'halo',
        'transparent',
        'night',
        'day',
        'cloud',
      ].map((name) => [name, gl.getUniformLocation(program, name)]),
    );
    textures = layers.map(({ name, fallback: pixel }, unit) => {
      const texture = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(pixel),
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.uniform1i(uniforms[name], unit);
      return texture;
    });
  }

  function imageFor(name, profile) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(name));
      image.src = `../textures/${name}-${profile}.jpg`;
    });
  }

  async function load(profile, preferred = profile) {
    const version = ++generation;
    requested = preferred;
    if (!ready) scene.setStatus('loading', 'Chargement des textures locales…');
    try {
      const images = await Promise.all(
        layers.map(({ name }) => imageFor(name, profile)),
      );
      if (version !== generation || gl.isContextLost()) return;
      for (const [unit, image] of images.entries()) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          image,
        );
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      if (gl.getError() !== gl.NO_ERROR)
        throw new Error('Échec du chargement WebGL');
      ready = true;
      canvas.dataset.texture = profile;
      canvas.classList.remove('still');
      routesCanvas.hidden = false;
      fallback.hidden = true;
      scene.setStatus('ready');
      scene.invalidate();
    } catch {
      if (version !== generation || gl.isContextLost()) return;
      if (profile !== 'mobile') {
        load('mobile', preferred);
        return;
      }
      ready = false;
      showFallback('Texture indisponible · aperçu fixe');
    }
  }

  try {
    initialize();
  } catch {
    showFallback('Rendu WebGL indisponible · aperçu fixe');
    return;
  }

  const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  const textureProfile = (mobile, settings) =>
    mobile || maxTextureSize < 4096
      ? 'mobile'
      : settings.quality === 'hd' && maxTextureSize >= 8192
        ? 'hd'
        : 'standard';

  const scene = mountScene({
    defaults: { speed: 0.5, light: 1.5, halo: 1, sky: true, routes: 75 },
    movable: false,
    status: message,
    animate: () => ready && !drag && !gl.isContextLost(),
    draw({ w, h, width, height, t, dt, mobile, settings }) {
      const sky = settings.sky && !settings.transparent;
      document.body.classList.toggle('earth-sky', sky);
      if (gl.isContextLost()) return;
      const profile = textureProfile(mobile, settings);
      if (requested !== profile) load(profile);
      if (!ready) return;
      if (!drag) angle += dt * 0.025;
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniforms.res, width, height);
      gl.uniform1f(uniforms.angle, angle);
      gl.uniform1f(uniforms.tilt, tilt);
      gl.uniform1f(uniforms.lights, settings.light);
      gl.uniform1f(uniforms.halo, settings.halo);
      gl.uniform1f(uniforms.transparent, settings.transparent || sky ? 1 : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      drawEarthRoutes({
        w,
        h,
        width,
        height,
        angle,
        tilt,
        time: t,
        strength: settings.routes / 100,
      });
    },
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    generation++;
    ready = false;
    drag = null;
    showFallback('Contexte WebGL interrompu · reprise automatique');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    try {
      initialize();
      requested = null;
      scene.invalidate();
    } catch {
      showFallback('Rendu WebGL indisponible · aperçu fixe');
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture?.(event.pointerId);
    scene.invalidate();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    angle += (event.clientX - drag.x) * 0.0015;
    if (event.pointerType !== 'touch')
      tilt = Math.max(
        -1.3,
        Math.min(1.3, tilt + (event.clientY - drag.y) * 0.006),
      );
    drag.x = event.clientX;
    drag.y = event.clientY;
    scene.invalidate();
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(name, (event) => {
      if (drag?.id !== event.pointerId) return;
      drag = null;
      scene.invalidate();
    });
  }
})();
