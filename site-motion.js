(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !('IntersectionObserver' in window) || !Element.prototype.animate) return;

  const strong = 'h1,h2,h3,h4,h5,h6,.vitem-title,.syn-project-name,.cbig';
  const copy = 'p,li,dt,dd,figcaption,.seo-breadcrumb,.seo-kicker,.reel-intro,.landing-role,.landing-tagline-line,.cpre,.syn-film-category,.syn-film-summary,.syn-project-category,.syn-project-caption,.sp-price,.sp-price-label,.sp-price-footnote p,.sp-monthly-subscription,.sp-monthly-label,.vitem-ext,.final-section-link,.studio-intro-link,footer .fm';
  const content = `:is(${strong},${copy})`;
  const legacy = '.seo-hero :is(h1,.seo-kicker,.seo-lead), :is(.sp-offer-hero,.sp-contact-hero) :is(h1,.sp-eyebrow,.sp-offer-lead,.sp-contact-hero .sp-contact-lead), .motion-section h2.vtitle, .sp-faq p, .sp-form-result *';
  const visited = new WeakSet();
  const active = new Set();

  const easeOut = 'cubic-bezier(.23, 1, .32, 1)';
  const seenVisuals = new WeakSet();
  const visuals = [
    {
      selector: '.video-frame .vposter',
      frames: [{opacity: .7, scale: 1.035}, {opacity: 1, scale: 1}],
      duration: 420,
      beat: 'film'
    },
    {
      selector: '.syn-project-thumb img',
      frames: [{opacity: .64, scale: 1.04, translate: '0 7px'}, {opacity: 1, scale: 1, translate: '0 0'}],
      duration: 350,
      beat: 'vignette'
    },
    {
      selector: '.film-study-images img, .synaptik-etudes-image img:not(.study-compare-source)',
      frames: [{opacity: .72, translate: '0 5px'}, {opacity: 1, translate: '0 0'}],
      duration: 280,
      beat: 'carnet'
    }
  ];
  const visualTargets = visuals.map(({selector}) => selector).join(',');
  const ruleTargets = '.studio-intro,.offering-row,.workflow-copy,.sp-card,.sp-monthly,.sp-offer-price-panel,.sp-offer-brief,.sp-contact,.syn-project-cta,.studio-career,.seo-aside';
  const pictureTimings = new WeakMap();

  function play(element, keyframes, timing) {
    const animation = element.animate(keyframes, {easing: easeOut, fill: 'backwards', ...timing});
    active.add(animation);
    animation.onfinish = animation.oncancel = () => active.delete(animation);
    return animation;
  }

  const mediaObserver = new IntersectionObserver(entries => {
    const offsets = [0, 30, 52, 70];
    let simultaneous = 0;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      mediaObserver.unobserve(target);
      if (preference.matches) continue;

      const visual = pictureTimings.get(target);
      if (visual) {
        const delay = offsets[Math.min(simultaneous++, offsets.length - 1)];
        const show = () => {
          if (!target.isConnected || preference.matches || !target.naturalWidth) return;
          const rect = target.getBoundingClientRect();
          if (rect.bottom > 0 && rect.top < window.innerHeight) {
            play(target, visual.frames, {duration: visual.duration, delay});
            target.dataset.scenePlayed = '';
          }
        };
        if (target.complete) show();
        else target.addEventListener('load', show, {once:true});
        continue;
      }

      const line = document.createElement('span');
      line.className = 'syn-motion-hairline';
      line.setAttribute('aria-hidden', 'true');
      target.append(line);
      const reveal = play(line, [
        {opacity: .2, scale: '0 1'},
        {opacity: .8, scale: '1 1', offset: .62},
        {opacity: 0, scale: '1 1'}
      ], {duration: target.matches('.sp-card,.sp-monthly,.sp-offer-price-panel') ? 440 : 340});
      target.dataset.scenePlayed = '';
      reveal.finished.then(() => line.remove(), () => line.remove());
    }
  }, {rootMargin:'0px 0px -7% 0px'});

  function registerVisuals(root) {
    for (const element of root.querySelectorAll(visualTargets + ',' + ruleTargets)) {
      if (seenVisuals.has(element)) continue;
      seenVisuals.add(element);

      const setting = visuals.find(({selector}) => element.matches(selector));
      if (setting) {
        pictureTimings.set(element, setting);
        element.dataset.sceneMotion = setting.beat;
      } else {
        element.dataset.sceneMotion = 'filet';
      }
      mediaObserver.observe(element);
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      observer.unobserve(element);
      if (preference.matches || element.contains(document.activeElement)) continue;
      const heading = element.matches(strong);
      const caption = element.matches('figcaption,.syn-project-caption,.sp-price-label');
      play(element, [
        {opacity: heading ? .78 : .90, translate: `0 ${heading ? 8 : caption ? 2 : 4}px`},
        {opacity: 1, translate: '0 0'}
      ], {
        duration: heading ? 240 : caption ? 165 : 190,
        delay: heading ? 0 : caption ? 40 : 25
      });
    }
  }, {rootMargin: '0px 0px -3% 0px'});

  function register(root) {
    registerVisuals(root);
    const elements = [...root.querySelectorAll(content)];
    if (root instanceof HTMLElement && root.matches(content)) elements.unshift(root);
    for (const element of elements) {
      if (visited.has(element) || !element.textContent.trim() || element.matches(legacy) ||
          element.closest('.syn-site-nav, .syn-static-hero, .landing-boot, .film-index, [hidden], .synaptik-etudes-index, .sp-form-result') ||
          element.querySelector(content)) continue;
      if (element.closest('.hero-proto') &&
          document.documentElement.classList.contains('hero-entrance-preview') &&
          element.matches('h1,.landing-tagline-line')) continue;
      visited.add(element);
      element.dataset.typographyMotion = '';
      observer.observe(element);
    }
  }

  window.addEventListener('DOMContentLoaded', () => register(document), {once:true});
  document.addEventListener('synaptik:study-books-ready', event => register(event.target));
  preference.addEventListener('change', () => {
    if (preference.matches) active.forEach(animation => animation.cancel());
  });
})();
