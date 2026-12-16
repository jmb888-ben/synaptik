/* Home film catalogue and player. */
(async () => {
  const section = document.querySelector('#videos');
  const feed = section?.querySelector('#vfeed');
  const toolbar = section?.querySelector('.film-toolbar .filters');
  if (!feed || !toolbar || section.querySelector('#catalogue-films')) return;
  const en = document.documentElement.lang === 'en';
  let data;
  try {
    const response = await fetch('/films-data.json');
    if (!response.ok) return;
    data = await response.json();
  } catch { return; }
  const priority = ['duel','tag-heuer-ai','jil','2zinc'];
  const films = Object.entries(data).map(([id, film]) => ({
    ...film, id,
    poster: film.poster.startsWith('http') ? '/assets/posters/' + id + '.jpg' : film.poster,
    slug: film.href.split('/').filter(Boolean).pop()
  })).filter(film => film.slug !== 'synaptik-reel');
  films.sort((a,b) => {
    const rank = f => {const i = priority.indexOf(f.slug); return i < 0 ? 99 : i};
    return rank(a) - rank(b);
  });
  const heading = section.querySelector('.final-section-title span');
  if (heading) heading.textContent = en ? 'Creations' : 'Créations';
  const stage = document.createElement('div');
  stage.className = 'photo-stage photo-catalogue';
  const rail = document.createElement('div');
  rail.id = 'catalogue-films';
  rail.className = 'photo-row-rail';
  rail.setAttribute('aria-label', en ? 'Film gallery' : 'Galerie des films');
  stage.append(rail);
  const controls = document.createElement('div');
  controls.className = 'photo-row-controls';
  controls.innerHTML = '<button type="button" aria-label="'+(en?'Previous films':'Films précédents')+'">←</button><button type="button" aria-label="'+(en?'Next films':'Films suivants')+'">→</button>';
  feed.before(stage, controls);
  const dialog = document.createElement('dialog');
  dialog.className = 'catalogue-player';
  dialog.innerHTML = '<div class="catalogue-player-inner"><div class="catalogue-player-bar"><button type="button" class="catalogue-player-close button button-soft"></button><h2></h2></div><div class="catalogue-player-screen"></div><p class="catalogue-player-status" role="status" hidden></p></div>';
  document.body.append(dialog);
  const closeButton = dialog.querySelector('button');
  closeButton.textContent = en ? 'All films' : 'Tous les films';
  const title = dialog.querySelector('h2');
  const screen = dialog.querySelector('.catalogue-player-screen');
  const status = dialog.querySelector('.catalogue-player-status');
  const playerView = dialog.querySelector('.catalogue-player-inner');
  let frame = null, opener = null, activeFilm = null, visibleFilms = [], opening = null, ownedFullscreen = false, intentionalFullscreenExit = false;
  const vimeo = 'https://player.vimeo.com';
  // Ratios verified against Vimeo's oEmbed dimensions.
  const portraitIds = new Set(['1176271004','1176114060','1176641273','1176114048','1195592668','1254498521']);
  let sdkPromise = null, player = null, playing = false, muted = false, seeking = false;
  function loadPlayerSDK() {
    if (window.Vimeo?.Player) return Promise.resolve(window.Vimeo);
    if (!sdkPromise) sdkPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = '/vendor/vimeo-player.min.js';
      script.onload = () => window.Vimeo?.Player ? resolve(window.Vimeo) : reject(new Error('SDK unavailable'));
      script.onerror = () => reject(new Error('SDK unavailable'));
      document.head.append(script);
    }).catch(error => {sdkPromise = null; throw error});
    return sdkPromise;
  }
  const videoControls = document.createElement('div');
  videoControls.className = 'syn-shared-bar syn-video-controls';
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
  const icons = {
    play: icon('<path d="M7 4l14 8-14 8V4z" fill="currentColor" stroke="none"/>'),
    pause: icon('<path d="M9 5v14M15 5v14" stroke-width="3"/>'),
    sound: icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 010 8"/>'),
    mute: icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6l-5 6"/>'),
    full: icon('<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>')
  };
  videoControls.innerHTML = '<button type="button" class="syn-shared-toggle syn-video-toggle" aria-label="'+(en?'Play':'Lecture')+'">'+icons.play+'</button>'
    + '<span class="syn-shared-time syn-video-time" aria-hidden="true">0:00 / 0:00</span>'
    + '<input class="syn-shared-seek syn-video-seek" type="range" min="0" max="1" step="0.1" value="0" aria-label="'+(en?'Playback position':'Position de lecture')+'">'
    + '<button type="button" class="syn-shared-mute syn-video-mute" aria-label="'+(en?'Mute':'Couper le son')+'">'+icons.sound+'</button>'
    + '<button type="button" class="syn-shared-full syn-video-fullscreen" aria-label="'+(en?'Fullscreen':'Plein écran')+'">'+icons.full+'</button>';
  playerView.append(videoControls);
  const toggle = videoControls.querySelector('.syn-video-toggle');
  const mute = videoControls.querySelector('.syn-video-mute');
  const seek = videoControls.querySelector('.syn-video-seek');
  const time = videoControls.querySelector('.syn-video-time');
  const full = videoControls.querySelector('.syn-video-fullscreen');
  const surface = document.createElement('button');
  surface.type = 'button';
  surface.className = 'syn-player-center-button syn-video-surface';
  surface.tabIndex = -1;
  surface.setAttribute('aria-label', en ? 'Toggle playback' : 'Lecture ou pause');
  surface.innerHTML = '<span class="ripple-play-icon syn-player-center-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l14 8-14 8V4z"/></svg></span>';
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '0:00';
    const value = Math.max(0, Math.floor(seconds));
    return Math.floor(value/60)+':'+String(value%60).padStart(2,'0');
  }
  function setPlaying(value) {
    playing = value;
    toggle.innerHTML = value ? icons.pause : icons.play;
    toggle.setAttribute('aria-label', value ? (en?'Pause':'Pause') : (en?'Play':'Lecture'));
    surface.hidden = value;
    surface.classList.toggle('is-paused', !value);
  }
  function setMuted(value) {
    muted = value;
    mute.innerHTML = value ? icons.mute : icons.sound;
    mute.setAttribute('aria-label', value ? (en?'Unmute':'Activer le son') : (en?'Mute':'Couper le son'));
  }
  function playerCall(method, ...args) {
    if (!player) return;
    player[method](...args).catch(() => {});
  }
  function togglePlayback() {playerCall(playing ? 'pause' : 'play')}
  toggle.addEventListener('click', togglePlayback);
  surface.addEventListener('click', togglePlayback);
  mute.addEventListener('click', () => playerCall('setMuted', !muted));
  function updateSeekProgress() {
    const max = Number(seek.max) || 1, value = Number(seek.value) || 0;
    seek.style.setProperty('--seek-progress', Math.max(0, Math.min(100, value / max * 100)) + '%');
  }
  seek.addEventListener('input', () => {seeking = true; updateSeekProgress()});
  seek.addEventListener('change', () => {playerCall('setCurrentTime', Number(seek.value)); seeking = false});
  seek.addEventListener('blur', () => {seeking = false});
  full.addEventListener('click', () => {
    if ((document.fullscreenElement || document.webkitFullscreenElement) === playerView) {
      intentionalFullscreenExit = true;
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      try {exit?.call(document)?.catch(() => { intentionalFullscreenExit = false });} catch {intentionalFullscreenExit = false}
    } else {
      const request = playerView.requestFullscreen || playerView.webkitRequestFullscreen;
      try {request?.call(playerView, {navigationUI:'hide'})?.catch(() => {})} catch {}
    }
  });
  function detachPlayer() {
    const old = player;
    player = null;
    if (old) old.destroy().catch(() => {});
  }
  function connectPlayer(currentFrame) {
    loadPlayerSDK().then(vimeoSDK => {
      if (frame !== currentFrame || !dialog.open) return;
      const current = new vimeoSDK.Player(currentFrame);
      player = current;
      const currentOnly = callback => data => {if (player === current) callback(data)};
      current.on('play', currentOnly(() => setPlaying(true)));
      current.on('pause', currentOnly(() => setPlaying(false)));
      current.on('ended', currentOnly(() => dialog.close()));
      current.on('timeupdate', currentOnly(data => {
        if (!seeking) {
          seek.max = data.duration || 1;
          seek.value = data.seconds || 0;
          updateSeekProgress();
          time.textContent = formatTime(data.seconds)+' / '+formatTime(data.duration);
        }
      }));
      current.on('volumechange', currentOnly(data => setMuted(data.muted || data.volume === 0)));
      current.on('error', currentOnly(() => {
        status.textContent = en ? 'Playback is unavailable.' : 'Lecture indisponible.';
        status.hidden = false;
      }));
      current.ready().then(currentOnly(() => {
        current.getPaused().then(currentOnly(paused => setPlaying(!paused))).catch(() => {});
        current.getDuration().then(currentOnly(duration => {seek.max = duration || 1; time.textContent = '0:00 / '+formatTime(duration)})).catch(() => {});
      })).catch(() => {});
    }).catch(() => {
      if (frame !== currentFrame) return;
      status.textContent = en ? 'Player controls could not be loaded.' : 'Les commandes du lecteur ne sont pas disponibles.';
      status.hidden = false;
    });
  }

  const strip = document.createElement('div');
  strip.className = 'catalogue-player-strip';
  strip.setAttribute('aria-label', en ? 'Film previews' : 'Aperçus des films');
  dialog.querySelector('.catalogue-player-inner').append(strip);
  const position = document.createElement('span');
  position.className = 'catalogue-player-position';
  dialog.querySelector('.catalogue-player-bar').append(position);
  function paintStrip() {
    strip.replaceChildren(...visibleFilms.map(film => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'catalogue-player-preview';
      button.setAttribute('aria-label', film.title);
      button.setAttribute('aria-current', String(film.id === activeFilm?.id));
      const image = document.createElement('img');
      image.src = film.poster;
      image.alt = '';
      button.append(image);
      button.addEventListener('click', () => {
        if (film.id !== activeFilm?.id) playFilm(film);
      });
      return button;
    }));
    position.textContent = (visibleFilms.indexOf(activeFilm) + 1) + ' / ' + visibleFilms.length;
    strip.children[visibleFilms.indexOf(activeFilm)]?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  }
  function playFilm(film, source) {
    const previousFilm = activeFilm;
    if (opening) {opening.cancel(); opening = null}
    screen.querySelectorAll('.catalogue-player-flight').forEach(el => el.remove());
    screen.dataset.previousIndex = String(visibleFilms.indexOf(previousFilm));
    activeFilm = film;
    title.textContent = film.title;
    dialog.setAttribute('aria-label', film.title);
    status.hidden = true;
    detachPlayer();
    setPlaying(false);
    setMuted(false);
    surface.classList.remove('is-paused');
    seek.value = 0;
    seek.max = 1;
    updateSeekProgress();
    time.textContent = '0:00 / 0:00';
    frame = document.createElement('iframe');
    frame.title = film.title;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.style.setProperty('--video-ratio', portraitIds.has(film.id) ? '0.5625' : '1.777778');
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.allowFullscreen = true;
    frame.src = vimeo + '/video/' + encodeURIComponent(film.id) + '?autoplay=1&playsinline=1&transparent=0&controls=0&title=0&byline=0&portrait=0&dnt=1';
    screen.replaceChildren(frame, surface, screenNav);
    connectPlayer(frame);
    backFilm.disabled = visibleFilms.indexOf(film) <= 0;
    nextFilm.disabled = visibleFilms.indexOf(film) >= visibleFilms.length - 1;
    paintStrip();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = screen.getBoundingClientRect();
    if (!to.width || !to.height) return;
    const flight = document.createElement('div');
    flight.className = 'catalogue-player-flight';
    const image = document.createElement('img');
    image.src = film.poster;
    image.alt = '';
    flight.append(image);
    const caption = document.createElement('span');
    caption.textContent = film.title;
    flight.append(caption);
    screen.append(flight);
    const curve = 'cubic-bezier(.64,0,.12,1)';
    const duration = 1290;
    let keyframes;
    if (source) {
      const from = source.getBoundingClientRect();
      const clamp = (n, max) => Math.max(0, Math.min(max, n));
      const top = clamp(from.top-to.top, to.height);
      const left = clamp(from.left-to.left, to.width);
      const right = clamp(to.right-from.right, to.width-left);
      const bottom = clamp(to.bottom-from.bottom, to.height-top);
      keyframes = [
        {clipPath:'inset('+top+'px '+right+'px '+bottom+'px '+left+'px)'},
        {clipPath:'inset(0 0 0 0)'}
      ];
    } else {
      const oldIndex = Number(screen.dataset.previousIndex);
      const direction = visibleFilms.indexOf(film) >= oldIndex ? 1 : -1;
      keyframes = [{transform:'translateY('+direction*100+'%)'}, {transform:'translateY(0)'}];
      image.animate([
        {transform:'translateY('+direction*60+'%) scale(2.2)'},
        {transform:'translateY(0) scale(1)'}
      ], {duration, easing:curve, fill:'both'});
      if (previousFilm) {
        const outgoing = document.createElement('div');
        outgoing.className = 'catalogue-player-flight catalogue-flight-out';
        const oldImage = document.createElement('img');
        oldImage.src = previousFilm.poster;
        oldImage.alt = '';
        outgoing.append(oldImage);
        screen.insertBefore(outgoing, flight);
        outgoing.animate([
          {transform:'translateY(0)'},
          {transform:'translateY('+(-direction*100)+'%)'}
        ], {duration, easing:curve, fill:'both'}).finished.then(() => outgoing.remove()).catch(() => outgoing.remove());
        oldImage.animate([
          {transform:'translateY(0) scale(1)'},
          {transform:'translateY('+(-direction*60)+'%) scale(2.2)'}
        ], {duration, easing:curve, fill:'both'});
      }
    }
    opening = flight.animate(keyframes, {duration, easing:curve, fill:'both'});
    const animation = opening;
    animation.finished.then(() => {
      flight.remove();
      screen.querySelectorAll('.catalogue-flight-out').forEach(el => el.remove());
      if (opening === animation) opening = null;
    }).catch(() => flight.remove());
  }
  function openFilm(film, card) {
    stopHover();
    opener = card;
    dialog.showModal();
    // Request native fullscreen while the thumbnail click still grants activation.
    const request = playerView.requestFullscreen || playerView.webkitRequestFullscreen;
    if (request) {
      try {
        const result = request.call(playerView, {navigationUI:'hide'});
        result?.catch(() => {});
      } catch {}
    }
    playFilm(film, card.querySelector('.syn-project-thumb'));
    closeButton.focus();
  }
  document.addEventListener('fullscreenchange', () => {
    const current = document.fullscreenElement;
    if (current === playerView) ownedFullscreen = true;
    else if (!current && ownedFullscreen) {
      ownedFullscreen = false;
      if (intentionalFullscreenExit) {intentionalFullscreenExit = false; return}
      if (dialog.open) dialog.close();
    }
  });
  document.addEventListener('webkitfullscreenchange', () => {
    const current = document.webkitFullscreenElement;
    if (current === playerView) ownedFullscreen = true;
    else if (!current && ownedFullscreen) {
      ownedFullscreen = false;
      if (intentionalFullscreenExit) {intentionalFullscreenExit = false; return}
      if (dialog.open) dialog.close();
    }
  });
  function clean() {
    detachPlayer();
    if (document.fullscreenElement === playerView) document.exitFullscreen().catch(() => {});
    else if (document.webkitFullscreenElement === playerView) document.webkitExitFullscreen?.();
    ownedFullscreen = false;
    intentionalFullscreenExit = false;
    if (opening) {opening.cancel(); opening = null}
    screen.replaceChildren();
    strip.replaceChildren();
    frame = null;
    activeFilm = null;
    status.hidden = true;
    if (opener?.isConnected) opener.focus({preventScroll:true});
    opener = null;
  }
  const screenNav = document.createElement('div');
  screenNav.className = 'catalogue-player-nav';
  screenNav.innerHTML = '<button type="button" aria-label="'+(en?'Previous film':'Film précédent')+'">+</button><button type="button" aria-label="'+(en?'Next film':'Film suivant')+'">+</button>';
  screen.append(screenNav);
  function adjacent(direction) {
    const index = visibleFilms.indexOf(activeFilm) + direction;
    if (index >= 0 && index < visibleFilms.length) playFilm(visibleFilms[index]);
  }
  const [backFilm, nextFilm] = screenNav.querySelectorAll('button');
  backFilm.addEventListener('click', () => adjacent(-1));
  nextFilm.addEventListener('click', () => adjacent(1));
  dialog.addEventListener('keydown', event => {
    if (event.target !== closeButton && event.target !== backFilm && event.target !== nextFilm) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      adjacent(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  closeButton.addEventListener('click', () => {
    if (category !== 'all') {
      category = 'all';
      const url = new URL(location.href);
      url.searchParams.delete('categorie');
      history.replaceState(history.state, '', url);
      render();
    }
    dialog.close();
    if (!opener?.isConnected) buttons.find(b => b.dataset.filter === 'all')?.focus({preventScroll:true});
  });
  dialog.addEventListener('close', clean);
  dialog.addEventListener('click', event => {if (event.target === dialog) dialog.close()});
  const buttons = [...toolbar.querySelectorAll('.filter')];
  for (const button of buttons) {
    if (!button.dataset.filter && button.href) button.dataset.filter = new URL(button.href).searchParams.get('categorie') || 'all';
  }
  const requested = new URLSearchParams(location.search).get('categorie');
  let category = buttons.some(b => b.dataset.filter === requested) ? requested : 'all';
  let hoverTimer = 0, hoverFrame = null, hoverPlayer = null, hoverCard = null;
  function stopHover() {
    clearTimeout(hoverTimer);
    hoverTimer = 0;
    const old = hoverPlayer;
    hoverPlayer = null;
    hoverFrame?.remove();
    hoverFrame = null;
    hoverCard?.classList.remove('has-video-preview');
    hoverCard = null;
    if (old) old.destroy().catch(() => {});
  }
  function previewOnHover(card, thumb, film) {
    card.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' || reduced.matches || !fine.matches || dialog.open) return;
      stopHover();
      hoverCard = card;
      hoverTimer = setTimeout(() => {
        if (!card.isConnected || dialog.open || hoverCard !== card) return;
        const frame = document.createElement('iframe');
        const ratio = portraitIds.has(film.id) ? 9/16 : 16/9;
        const width = Math.max(thumb.clientWidth, thumb.clientHeight * ratio);
        frame.className = 'syn-hover-video';
        frame.title = '';
        frame.tabIndex = -1;
        frame.setAttribute('aria-hidden', 'true');
        frame.style.width = width + 'px';
        frame.style.height = width / ratio + 'px';
        frame.allow = 'autoplay; encrypted-media';
        frame.src = vimeo + '/video/' + encodeURIComponent(film.id) + '?background=1&autoplay=1&muted=1&loop=1&controls=0&playsinline=1&dnt=1';
        hoverFrame = frame;
        thumb.append(frame);
        loadPlayerSDK().then(sdk => {
          if (hoverFrame !== frame) return;
          const preview = new sdk.Player(frame);
          hoverPlayer = preview;
          preview.on('playing', () => {if (hoverFrame === frame) card.classList.add('has-video-preview')});
          preview.on('error', () => {if (hoverFrame === frame) stopHover()});
        }).catch(() => {if (hoverFrame === frame) stopHover()});
      }, 300);
    });
    card.addEventListener('pointerleave', () => {if (hoverCard === card) stopHover()});
    card.addEventListener('pointerdown', () => {if (hoverCard === card) stopHover()});
  }
  document.addEventListener('visibilitychange', () => {if (document.hidden) stopHover()});
  function minimum() {return innerWidth <= 440 ? 2 : innerWidth < 560 ? 3 : 4}
  function render() {
    stopHover();
    photoOffsets.clear();
    const matches = category === 'all' ? films : films.filter(f => f.category === category);
    const extras = category === 'all' ? [] : films.filter(f => f.category !== category).slice(0, Math.max(0, minimum() - matches.length));
    visibleFilms = [...matches, ...extras];
    const nodes = visibleFilms.map(film => {
      const card = document.createElement('a');
      card.className = 'syn-project-card';
      card.href = en ? '/en' + film.href : film.href;
      card.setAttribute('aria-label', (en ? 'Play ' : 'Lire ') + film.title);
      const thumb = document.createElement('div');
      thumb.className = 'syn-project-thumb';
      const image = document.createElement('img');
      image.src = film.poster;
      image.alt = '';
      image.loading = 'lazy';
      thumb.append(image);
      previewOnHover(card, thumb, film);
      const name = document.createElement('span');
      name.className = 'syn-project-name';
      name.textContent = film.title;
      card.append(thumb, name);
      card.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        openFilm(film, card);
      });
      return card;
    });
    rail.replaceChildren(...nodes);
    rail.scrollLeft = 0;
    for (const b of buttons) {
      const active = b.dataset.filter === category;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-pressed', String(active));
    }
    requestAnimationFrame(() => {update(); queueParallax()});
  }
  toolbar.addEventListener('click', event => {
    const button = event.target.closest('.filter');
    if (!button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    stopFollow();
    category = button.dataset.filter || 'all';
    const url = new URL(location.href);
    if (category === 'all') url.searchParams.delete('categorie');
    else url.searchParams.set('categorie', category);
    history.replaceState(history.state, '', url);
    render();
  }, true);
  const [prev,next] = controls.querySelectorAll('button');
  function update() {
    prev.disabled = rail.scrollLeft <= 1;
    next.disabled = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 1;
  }
  function step(direction) {
    stopFollow();
    const card = rail.firstElementChild;
    if (card) rail.scrollBy({left: direction * (card.clientWidth + 4), behavior: reduced.matches ? 'instant' : 'smooth'});
  }
  prev.onclick = () => step(-1);
  next.onclick = () => step(1);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let followFrame = 0, target = null, wheelTimer, lastFollowTime = 0, parallaxFrame = 0, lastParallaxTime = 0, parallaxUntil = 0;
  let drag = null, coastFrame = 0, suppressClickUntil = 0;
  function stopCoast() {
    if (coastFrame) cancelAnimationFrame(coastFrame);
    coastFrame = 0;
    rail.classList.remove('is-coasting');
  }
  function coast(velocity) {
    if (reduced.matches || Math.abs(velocity) < .12) return;
    rail.classList.add('is-coasting');
    let last = 0;
    function tick(time) {
      const dt = last ? Math.min(32, time - last) : 16;
      last = time;
      const before = rail.scrollLeft;
      rail.scrollLeft += velocity * dt;
      velocity *= Math.pow(.88, dt / 16);
      queueParallax();
      if (Math.abs(velocity) < .03 || Math.abs(rail.scrollLeft - before) < .1) {
        stopCoast();
        return;
      }
      coastFrame = requestAnimationFrame(tick);
    }
    coastFrame = requestAnimationFrame(tick);
  }
  const photoOffsets = new Map();
  function paintParallax(time) {
    parallaxFrame = 0;
    if (reduced.matches) {photoOffsets.clear(); lastParallaxTime = 0; return}
    const elapsed = lastParallaxTime ? Math.min(50, time - lastParallaxTime) : 1000/60;
    lastParallaxTime = time;
    // The reference uses 0.083 per frame at 60 Hz, adjusted for refresh rate.
    const blend = 1 - Math.pow(1 - .083, elapsed / (1000/60));
    const viewport = rail.getBoundingClientRect();
    const center = viewport.left + viewport.width / 2;
    const norm = viewport.width / 2 + (rail.firstElementChild?.clientWidth || 0) / 2;
    if (!norm) return;
    let moving = false;
    for (const card of rail.children) {
      const image = card.querySelector('img');
      if (!image) continue;
      const box = card.getBoundingClientRect();
      const offset = Math.max(-1, Math.min(1, (box.left + box.width / 2 - center) / norm));
      const target = -offset * box.width * .25;
      const current = photoOffsets.get(card) ?? target;
      const next = current + (target - current) * blend;
      photoOffsets.set(card, next);
      image.style.setProperty('--photo-shift', next.toFixed(2) + 'px');
      if (Math.abs(target - next) > .15) moving = true;
    }
    if (moving || time < parallaxUntil) parallaxFrame = requestAnimationFrame(paintParallax);
    else lastParallaxTime = 0;
  }
  function queueParallax() {
    parallaxUntil = performance.now() + 500;
    if (!parallaxFrame && !reduced.matches) parallaxFrame = requestAnimationFrame(paintParallax);
  }
  function stopFollow() {
    if (followFrame) cancelAnimationFrame(followFrame);
    followFrame = 0; target = null; lastFollowTime = 0;
    rail.classList.remove('is-pointer-scrolling');
  }
  function follow(time) {
    followFrame = 0;
    if (target === null) return;
    const distance = target - rail.scrollLeft;
    const elapsed = lastFollowTime ? Math.min(50, time - lastFollowTime) : 16;
    lastFollowTime = time;
    rail.scrollLeft += distance * (1 - Math.exp(-elapsed / 125)) * Number(rail.dataset.followSpeed || 1);
    queueParallax();
    if (Math.abs(distance) > .5) followFrame = requestAnimationFrame(follow);
  }
  rail.addEventListener('pointerenter', queueParallax);
  rail.addEventListener('pointerleave', queueParallax);
  rail.addEventListener('pointermove', event => {
    queueParallax();
    if (drag || coastFrame || !fine.matches || reduced.matches || event.pointerType !== 'mouse' || event.buttons) return;
    const rect = rail.getBoundingClientRect();
    const max = rail.scrollWidth - rail.clientWidth;
    if (max <= 1) return;
    const x = (event.clientX - rect.left) / rect.width;
    const edge = .15;
    const speed = x < edge ? -(edge - x) / edge : x > 1 - edge ? (x - (1 - edge)) / edge : 0;
    if (!speed) {stopFollow(); return}
    rail.classList.add('is-pointer-scrolling');
    target = speed < 0 ? 0 : max;
    rail.dataset.followSpeed = String(Math.abs(speed));
    if (!followFrame) followFrame = requestAnimationFrame(follow);
  }, {passive:true});
  rail.addEventListener('pointerleave', stopFollow);
  rail.addEventListener('dragstart', event => event.preventDefault());
  rail.addEventListener('pointerdown', event => {
    stopFollow();
    stopCoast();
    suppressClickUntil = 0;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !fine.matches) return;
    drag = {id:event.pointerId, x:event.clientX, scroll:rail.scrollLeft,
      lastX:event.clientX, lastTime:event.timeStamp, velocity:0, moved:false};
  });
  window.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      stopHover();
      rail.classList.add('is-dragging');
      try {rail.setPointerCapture(event.pointerId)} catch {}
    }
    event.preventDefault();
    const dt = Math.max(8, event.timeStamp - drag.lastTime);
    const instantaneous = Math.max(-2.5, Math.min(2.5, -(event.clientX - drag.lastX) / dt));
    drag.velocity = .65 * instantaneous + .35 * drag.velocity;
    drag.lastX = event.clientX;
    drag.lastTime = event.timeStamp;
    rail.scrollLeft = drag.scroll - dx;
    queueParallax();
  }, {passive:false});
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const ended = drag;
    drag = null;
    rail.classList.remove('is-dragging');
    if (!ended.moved) return;
    suppressClickUntil = performance.now() + 350;
    try {if (rail.hasPointerCapture(ended.id)) rail.releasePointerCapture(ended.id)} catch {}
    if (event.type === 'pointerup' && event.timeStamp - ended.lastTime < 80) coast(ended.velocity);
  }
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);
  rail.addEventListener('lostpointercapture', endDrag);
  rail.addEventListener('click', event => {
    if (event.detail && performance.now() < suppressClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClickUntil = 0;
    }
  }, true);
  window.addEventListener('blur', () => {
    if (drag) {drag = null; rail.classList.remove('is-dragging')}
    stopCoast(); stopFollow();
  });
  rail.addEventListener('wheel', event => {
    stopCoast();
    stopFollow();
    if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1);
    const max = rail.scrollWidth - rail.clientWidth;
    if (!event.cancelable || max <= 1 || (delta < 0 && rail.scrollLeft <= 1) || (delta > 0 && rail.scrollLeft >= max - 1)) return;
    event.preventDefault();
    rail.classList.add('is-wheel-scrolling');
    rail.scrollLeft = Math.max(0, Math.min(max, rail.scrollLeft + delta));
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => rail.classList.remove('is-wheel-scrolling'), 180);
  }, {passive:false});
  rail.addEventListener('scroll', () => {update(); queueParallax()}, {passive:true});
  let introPlayed = false, introOverlay = null, introAnimations = [];
  function endIntro() {
    introAnimations.forEach(animation => animation.cancel());
    introAnimations = [];
    introOverlay?.remove();
    introOverlay = null;
    stage.classList.remove('is-introducing');
  }
  function introduce() {
    if (introPlayed) return;
    introPlayed = true;
    if (reduced.matches || category !== 'all' || !rail.firstElementChild) return;
    const first = rail.firstElementChild;
    const stageRect = stage.getBoundingClientRect();
    const cardRect = first.getBoundingClientRect();
    if (!stageRect.width || !cardRect.width) return;
    stage.classList.add('is-introducing');
    const overlay = document.createElement('div');
    overlay.className = 'photo-row-intro';
    overlay.setAttribute('aria-hidden','true');
    const image = document.createElement('img');
    image.src = films[0].poster;
    image.alt = '';
    const caption = document.createElement('span');
    caption.textContent = films[0].title;
    overlay.append(image, caption);
    stage.append(overlay);
    introOverlay = overlay;
    const right = Math.max(0, stageRect.right - cardRect.right);
    const shrink = overlay.animate([
      {clipPath:'inset(0 0 0 0)',opacity:1},
      {clipPath:'inset(0 '+right+'px 0 0)',opacity:1,offset:.85},
      {clipPath:'inset(0 '+right+'px 0 0)',opacity:0}
    ], {duration:1050, easing:'cubic-bezier(.77,0,.175,1)', fill:'both'});
    introAnimations.push(shrink);
    [...rail.children].forEach((card, index) => {
      if (!index) return;
      const animation = card.animate([
        {transform:'translate(70%,24%) scale(.8)',opacity:0},
        {transform:'translate(0,0) scale(1)',opacity:1}
      ], {duration:720,delay:150+index*55,easing:'cubic-bezier(.23,1,.32,1)',fill:'both'});
      introAnimations.push(animation);
    });
    shrink.finished.then(endIntro).catch(() => {});
  }
  // The introduction runs once when the gallery enters the viewport.
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      introduce();
    }, {threshold:.35});
    observer.observe(stage);
  }
  for (const event of ['pointerdown','wheel','keydown']) {
    stage.addEventListener(event, endIntro, {passive:true});
    toolbar.addEventListener(event, endIntro, {passive:true});
  }
  let previousMinimum = minimum();
  window.addEventListener('resize', () => {
    if (minimum() !== previousMinimum) {previousMinimum = minimum(); stopFollow(); render()}
    else {update(); queueParallax()}
  });
  render();
})().catch(() => {});
