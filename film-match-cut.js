(() => {
  const filmPage = /^\/(?:en\/)?films\/[^/]+\/$/;
  const key = 'synaptik-film-match-cut';

  function namePoster(poster, transition) {
    poster.style.viewTransitionName = 'film-poster';
    const clear = () => poster.style.removeProperty('view-transition-name');
    transition.finished.then(clear, clear);
  }

  window.addEventListener('pageswap', event => {
    const { activation, viewTransition } = event;
    if (!viewTransition) return;

    try {
      sessionStorage.removeItem(key);
      const destination = new URL(activation.entry.url);
      if (destination.origin !== location.origin ||
          !filmPage.test(destination.pathname) ||
          !['/', '/films/', '/en/', '/en/films/'].includes(location.pathname) ||
          activation.navigationType !== 'push') {
        return viewTransition.skipTransition();
      }
      const links = document.querySelectorAll('.syn-project-card, .vitem-title, .vitem-ext, #dernier-film a, #reel a');
      for (const link of links) {
        if (link.pathname !== destination.pathname || link.origin !== location.origin) continue;
        const poster = link.closest('.syn-project-card, .vitem, #dernier-film, #reel')
          ?.querySelector('.syn-project-thumb img, .vposter');
        if (!poster?.complete || !poster.naturalWidth) continue;
        const rect = poster.getBoundingClientRect();
        if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight) continue;
        sessionStorage.setItem(key, destination.pathname);
        namePoster(poster, viewTransition);
        return;
      }
    } catch {
      // Navigation still works when storage is disabled.
    }
    viewTransition.skipTransition();
  });

  window.addEventListener('pagereveal', event => {
    const { viewTransition } = event;
    if (!viewTransition) return;

    try {
      const expected = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      const poster = document.querySelector('.syn-watch-main .player-poster');
      if (expected === location.pathname && poster) {
        namePoster(poster, viewTransition);
        return;
      }
    } catch {
      // Navigation still works when storage is disabled.
    }
    viewTransition.skipTransition();
  });
})();
