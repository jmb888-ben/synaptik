/* A cinema-style wipe for document navigation. Scroll and in-page links stay native. */
(() => {
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'synaptik-route-wipe';
  const now = Date.now();
  let arriving = false, navigating = false, mark, revealTimer;
  try {
    const stamp = Number(sessionStorage.getItem(key));
    sessionStorage.removeItem(key);
    arriving = stamp > 0 && now - stamp >= 0 && now - stamp < 15000;
  } catch {}
  if (motion.matches) return;
  if (arriving) root.classList.add('syn-route-arrive');
  function placeMark() {
    const brand = document.querySelector('.site-header .brand .brand-relief');
    if (!brand) return;
    const rect = brand.getBoundingClientRect();
    const header = brand.closest('.site-header').getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    if (!mark) {
      mark = document.createElement('span');
      mark.className = 'syn-route-mark';
      mark.setAttribute('aria-hidden', 'true');
      document.body.append(mark);
    }
    const top = rect.top < 0 ? Math.max(12, rect.top - header.top) : rect.top;
    Object.assign(mark.style, {left: rect.left + 'px', top: top + 'px', width: rect.width + 'px', height: rect.height + 'px'});
  }
  function reset() {
    clearTimeout(revealTimer);
    root.classList.remove('syn-route-arrive','syn-route-reveal','syn-route-leave');
    mark?.remove(); mark = null; navigating = false;
  }
  function reveal() {
    if (!root.classList.contains('syn-route-arrive')) return;
    placeMark();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('syn-route-reveal');
      revealTimer = setTimeout(reset, 1050);
    }));
  }
  if (arriving) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reveal, {once:true});
    else reveal();
    // Never leave the page covered if loading stalls.
    revealTimer = setTimeout(reset, 2000);
  }
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      reset();
      if (!motion.matches) {
        root.classList.add('syn-route-arrive');
        reveal();
      }
    }
  });
  window.addEventListener('pagehide', () => {
    if (navigating) reset();
  });
  motion.addEventListener('change', () => {if (motion.matches) reset()});
  window.addEventListener('click', event => {
    if (motion.matches || navigating || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self') ||
        link.matches('[data-play], .syn-project-card, .voverlay')) return;
    const url = new URL(link.href, location.href);
    if (!/^https?:$/.test(url.protocol) || url.origin !== location.origin ||
        url.pathname === location.pathname || /\.(pdf|zip|ics|jpg|png|svg|txt)$/i.test(url.pathname)) return;
    event.preventDefault();
    navigating = true;
    placeMark();
    root.classList.remove('syn-route-arrive','syn-route-reveal');
    root.classList.add('syn-route-leave');
    setTimeout(() => {
      try {sessionStorage.setItem(key, String(Date.now()));} catch {}
      location.assign(url.href);
      // Restore interaction if navigation is cancelled by the browser.
      setTimeout(reset, 2500);
    }, 420);
  });
})();
