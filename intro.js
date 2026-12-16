import { borrowHeroWater, startIntroWater } from './water.js?v=140';

const intro = document.querySelector('#synaptik-intro');
if (intro && document.documentElement.classList.contains('syn-intro-pending')) {
  const introTheme = intro.querySelector('#intro-theme');
  const siteTheme = document.querySelector('#site-theme');
  const skip = intro.querySelector('#skip-intro');
  const siblings = [...document.body.children].filter(element => element !== intro);
  siblings.forEach(element => { element.inert = true; });

  const modeLabel = intro.querySelector('#intro-mode-label');
  function syncTheme() {
    introTheme.value = document.documentElement.dataset.themePreference || 'system';
    modeLabel.textContent = introTheme.selectedOptions[0].textContent;
  }
  syncTheme();
  introTheme.addEventListener('change', () => {
    siteTheme.value = introTheme.value;
    siteTheme.dispatchEvent(new Event('change', { bubbles: true }));
  });
  siteTheme.addEventListener('change', syncTheme);
  window.addEventListener('synaptik-theme-change', syncTheme);

  const desktop = window.matchMedia('(min-width: 1061px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const waterHost = intro.querySelector('.intro-water');
  const restoreWater = document.querySelector('.hero-wave canvas[data-water="hero"]')
    ? borrowHeroWater(waterHost)
    : startIntroWater(waterHost);
  intro.classList.add('is-running');
  const shots = [];
  let shotsReady = false;
  if (!reducedMotion.matches) {
    for (const path of ['/assets/posters/1232085603.jpg', '/assets/etudes/duel/le-regard.jpg']) {
      const shot = new Image();
      shot.alt = '';
      shot.className = 'intro-film-shot';
      shot.hidden = true;
      shot.src = path;
      intro.append(shot);
      shots.push(shot);
    }
    Promise.all(shots.map(shot => shot.decode())).then(() => { shotsReady = true; }, () => {});
  }

  let closed = false;
  let cutTimer;
  function playMontage() {
    if (closed) return;
    if (reducedMotion.matches || !shotsReady) {
      finishIntro();
      return;
    }
    intro.classList.add('is-screening');
    shots[0].hidden = false;
    cutTimer = window.setTimeout(() => {
      shots[1].hidden = false;
      shots[0].hidden = true;
      cutTimer = window.setTimeout(finishIntro, 583);
    }, 375);
  }

  function endScreening() {
    if (intro.classList.contains('is-screening')) finishIntro();
  }

  function finishIntro(skipped = false) {
    if (closed) return;
    closed = true;
    window.clearTimeout(cutTimer);
    reducedMotion.removeEventListener('change', endScreening);
    desktop.removeEventListener('change', endScreening);
    try { sessionStorage.setItem('synaptik-intro-seen', '1'); } catch {}
    const screened = intro.classList.contains('is-screening');
    intro.classList.toggle('is-skipped', skipped);
    restoreWater();
    intro.classList.add('is-leaving');
    document.documentElement.classList.remove('syn-intro-pending');
    window.dispatchEvent(new Event('synaptik-intro-exit'));
    function releasePage() {
      intro.remove();
      siteTheme.removeEventListener('change', syncTheme);
      window.removeEventListener('synaptik-theme-change', syncTheme);
      siblings.forEach(element => { element.inert = false; });
      document.querySelector('main')?.focus({ preventScroll: true });
    }

    if (desktop.matches) {
      intro.inert = true;
      const boot = document.querySelector('.site-header .landing-boot');
      if (boot && !reducedMotion.matches) {
        const title = boot.querySelector('.landing-boot-title');
        const bootBox = boot.getBoundingClientRect();
        const collapsedHeight = title.getBoundingClientRect().bottom - bootBox.top + parseFloat(getComputedStyle(boot).paddingTop);
        const radius = getComputedStyle(boot).borderTopLeftRadius;
        // Reveal rows from the top while the header keeps its final dimensions.
        boot.animate([
          { clipPath: `inset(0 0 calc(100% - ${collapsedHeight}px) 0 round ${radius})` },
          { clipPath: `inset(0 0 0 0 round ${radius})` }
        ], { delay: 220, duration: 850, easing: 'cubic-bezier(.33,0,.2,1)', fill: 'backwards' });
      }
      const exit = !screened && intro.getAnimations().find(animation => animation.transitionProperty === 'opacity')?.finished;
      if (exit) exit.then(releasePage, releasePage);
      else releasePage();
    } else if (screened) {
      const exit = intro.getAnimations().find(animation => animation.transitionProperty === 'opacity')?.finished;
      if (exit) exit.then(releasePage, releasePage);
      else window.setTimeout(releasePage, 390);
    } else {
      window.setTimeout(releasePage, 390);
    }
  }

  skip.addEventListener('click', () => finishIntro(true));
  intro.focus({ preventScroll: true });
  reducedMotion.addEventListener('change', endScreening);
  desktop.addEventListener('change', endScreening);
  cutTimer = window.setTimeout(playMontage, reducedMotion.matches ? 700 : 2500);
}
