/* Shared Synaptik player for film pages, the reel and featured films. */
(() => {
  const en = document.documentElement.lang === 'en';
  let dialog, view, screen, bar, close, full, toggle, mute, seek, time, status, center, frame, player, sdk, opener;
  let playing = false, muted = false, seeking = false;
  const icon = path => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
  const playIcon = icon('<path d="M8 5l11 7-11 7z" fill="currentColor" stroke="none"/>');
  const pauseIcon = icon('<path d="M9 5v14M15 5v14" stroke-width="3"/>');
  const soundIcon = icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 010 8"/>');
  const muteIcon = icon('<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6l-5 6"/>');
  const fmt = n => Number.isFinite(n) ? Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0') : '0:00';
  function loadSDK() {
    if (window.Vimeo?.Player) return Promise.resolve(window.Vimeo);
    if (!sdk) sdk = new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src = '/vendor/vimeo-player.min.js';
      s.onload = () => window.Vimeo?.Player ? resolve(window.Vimeo) : reject();
      s.onerror = reject;
      document.head.append(s);
    }).catch(e => {sdk = null; throw e});
    return sdk;
  }
  function setPlaying(v) {
    playing = v;
    toggle.innerHTML = v ? pauseIcon : playIcon;
    toggle.setAttribute('aria-label', v ? 'Pause' : (en ? 'Play' : 'Lecture'));
    center.hidden = v;
    center.setAttribute('aria-label', v ? 'Pause' : (en ? 'Play' : 'Lecture'));
  }
  function setMuted(v) {
    muted = v;
    mute.innerHTML = v ? muteIcon : soundIcon;
    mute.setAttribute('aria-label', v ? (en?'Unmute':'Activer le son') : (en?'Mute':'Couper le son'));
  }
  function updateSeekProgress() {
    const max = Number(seek.max) || 1, value = Number(seek.value) || 0;
    seek.style.setProperty('--seek-progress', Math.max(0, Math.min(100, value / max * 100)) + '%');
  }
  function call(method,...args) {return player ? player[method](...args).catch(() => {}) : Promise.resolve()}
  function create() {
    if (dialog) return;
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = '/syn-player.css?v=8'; document.head.append(css);
    dialog = document.createElement('dialog');
    dialog.className = 'syn-shared-dialog';
    dialog.innerHTML = '<div class="syn-shared-view"><div class="syn-shared-top"><button class="syn-shared-close" type="button">'+(en?'Close':'Fermer')+'</button><button class="syn-shared-full" type="button" aria-label="'+(en?'Fullscreen':'Plein écran')+'" title="'+(en?'Fullscreen':'Plein écran')+'">'+icon('<path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/>')+'</button></div><div class="syn-shared-screen"><button class="syn-player-center-button" type="button" aria-label="'+(en?'Play':'Lecture')+'"><span class="ripple-play-icon syn-player-center-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4l14 8-14 8V4z"/></svg></span></button></div><div class="syn-shared-bar"><button class="syn-shared-toggle" type="button"></button><span class="syn-shared-time">0:00 / 0:00</span><input class="syn-shared-seek" type="range" min="0" max="1" step=".1" value="0" aria-label="'+(en?'Playback position':'Position de lecture')+'"><button class="syn-shared-mute" type="button"></button></div><p class="syn-shared-status" role="status" hidden></p></div>';
    document.body.append(dialog);
    view = dialog.querySelector('.syn-shared-view'); screen = dialog.querySelector('.syn-shared-screen');
    bar = dialog.querySelector('.syn-shared-bar'); close = dialog.querySelector('.syn-shared-close');
    full = dialog.querySelector('.syn-shared-full'); toggle = dialog.querySelector('.syn-shared-toggle');
    center = dialog.querySelector('.syn-player-center-button');
    mute = dialog.querySelector('.syn-shared-mute'); seek = dialog.querySelector('.syn-shared-seek');
    time = dialog.querySelector('.syn-shared-time'); status = dialog.querySelector('.syn-shared-status');
    close.onclick = () => dialog.close();
    toggle.onclick = () => call(playing ? 'pause' : 'play');
    center.onclick = () => call(playing ? 'pause' : 'play');
    mute.onclick = () => call('setMuted', !muted);
    seek.oninput = () => {seeking = true; updateSeekProgress()};
    seek.onchange = () => {call('setCurrentTime', Number(seek.value)); seeking = false};
    seek.onblur = () => {seeking = false};
    full.onclick = () => {
      if ((document.fullscreenElement || document.webkitFullscreenElement) === view) {
        (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
      } else {
        try {(view.requestFullscreen || view.webkitRequestFullscreen)?.call(view)?.catch?.(() => {});} catch {}
      }
    };
    dialog.addEventListener('close', () => {
      const old = player; player = null;
      frame?.remove(); frame = null;
      if (old) old.destroy().catch(() => {});
      opener?.focus({preventScroll:true}); opener = null;
    });
  }
  function open(id, title, trigger) {
    if (!/^\d+$/.test(id)) return;
    create();
    if (dialog.open) dialog.close();
    opener = trigger;
    dialog.setAttribute('aria-label', title || (en?'Film player':'Lecteur vidéo'));
    status.hidden = true; seek.value = 0; seek.max = 1; updateSeekProgress(); time.textContent = '0:00 / 0:00';
    setPlaying(false); setMuted(false);
    frame = document.createElement('iframe');
    const currentFrame = frame;
    frame.title = title || 'Synaptik'; frame.tabIndex = -1;
    frame.allow = 'autoplay; fullscreen; encrypted-media';
    frame.src = 'https://player.vimeo.com/video/'+id+'?autoplay=1&muted=0&controls=0&playsinline=1&transparent=0&title=0&byline=0&portrait=0&dnt=1';
    screen.replaceChildren(frame, center);
    dialog.showModal(); close.focus();
    loadSDK().then(v => {
      if (frame !== currentFrame || !dialog.open) return;
      const p = new v.Player(frame); player = p;
      const current = fn => data => {if (player === p) fn(data)};
      p.on('play', current(() => setPlaying(true)));
      p.on('pause', current(() => setPlaying(false)));
      p.on('ended', current(() => dialog.close()));
      p.on('volumechange', current(d => setMuted(d.muted || d.volume === 0)));
      p.on('timeupdate', current(d => {
        if (!seeking) {seek.max = d.duration || 1; seek.value = d.seconds || 0; updateSeekProgress(); time.textContent = fmt(d.seconds)+' / '+fmt(d.duration)}
      }));
      p.ready().then(current(() => {
        p.setMuted(false).catch(() => {});
        p.play().catch(() => {status.textContent = en?'Press play to start.':'Appuyez sur Lecture pour démarrer.'; status.hidden = false});
      })).catch(() => {});
    }).catch(() => {status.textContent = en?'Player unavailable.':'Lecteur indisponible.'; status.hidden = false});
  }
  document.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('[data-play], .film-player button');
    if (!link) return;
    const container = link.closest('.film-player');
    const id = link.dataset.play || container?.dataset.videoId;
    if (!id) return;
    event.preventDefault(); event.stopImmediatePropagation();
    open(id, container?.dataset.title || link.getAttribute('aria-label') || 'Synaptik', link);
  }, true);
})();
