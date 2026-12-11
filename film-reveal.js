const vimeo = 'https://player.vimeo.com';

export function prepareFilmReveal(frame) {
  if (document.documentElement.dataset.theme !== 'dark') return () => {};

  frame.classList.add('film-loading');
  const controller = new AbortController();
  const options = { signal: controller.signal };
  // Expose Vimeo's own play or error controls if autoplay or messaging is blocked.
  const timeout = setTimeout(reveal, 6000);
  function reveal() {
    frame.classList.remove('film-loading');
    clearTimeout(timeout);
    controller.abort();
  }
  function subscribe() {
    for (const value of ['playing', 'timeupdate', 'error']) {
      frame.contentWindow?.postMessage({ method: 'addEventListener', value }, vimeo);
    }
    frame.contentWindow?.postMessage({ method: 'getCurrentTime' }, vimeo);
  }
  window.addEventListener('message', event => {
    if (event.origin !== vimeo || event.source !== frame.contentWindow) return;
    let data = event.data;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch { return; }
    }
    if (data?.event === 'ready') subscribe();
    if (data?.event === 'playing' || data?.event === 'error' ||
        (data?.event === 'timeupdate' && data.data?.seconds > 0) ||
        (data?.method === 'getCurrentTime' && data.value > 0)) reveal();
  }, options);
  frame.addEventListener('load', subscribe, options);
  return reveal;
}
