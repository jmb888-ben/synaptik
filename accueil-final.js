function previewHeroEntrance() {
  if (!document.documentElement.classList.contains('hero-entrance-preview') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  document.querySelectorAll('.hero-proto--bande .landing-tagline-line').forEach((line, index) => {
    line.animate?.([
      {clipPath: 'inset(104% -.18em -.25em)', translate: '0 7px'},
      {clipPath: 'inset(-.20em -.18em -.25em)', translate: '0 0'}
    ], {
      delay: 730 + index * 190,
      duration: 330,
      easing: 'cubic-bezier(.23, 1, .32, 1)',
      fill: 'backwards'
    });
  });
}

function initFilmChapterJumps() {
  const filmIndex = document.querySelector('.film-index');
  if (!filmIndex) return;
  filmIndex.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;

    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.scrollIntoView({behavior: 'instant', block: 'start'});
    target.focus({preventScroll: true});

    const number = target.querySelector('.vitem-num');
    if (number?.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      number.getAnimations().forEach(animation => animation.cancel());
      number.animate([{color: '#fbffff'}, {color: getComputedStyle(number).color}], {
        duration: 180, easing: 'cubic-bezier(.23, 1, .32, 1)'
      });
    }
  });
}

function alignBandeTypography() {
  const title = document.querySelector('.hero-proto--bande h1');
  if (!title) return;
  const description = title.parentElement.querySelector('.hero-studio-description');
  const formats = title.parentElement.querySelector('.landing-role');
  const tagline = document.querySelector('.proto-bande-slogan .landing-tagline');
  const context = document.createElement('canvas').getContext('2d');

  function inkInset(element, character, edge) {
    const style = getComputedStyle(element);
    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ink = context.measureText(character);
    return edge === 'start'
      ? -ink.actualBoundingBoxLeft
      : ink.width - ink.actualBoundingBoxRight + (Number.parseFloat(style.letterSpacing) || 0);
  }

  function adjust() {
    if (!title.isConnected) return;
    const first = title.firstElementChild;
    const last = title.lastElementChild;
    const origin = title.getBoundingClientRect().left;
    const titleLeft = first.getBoundingClientRect().left + inkInset(first, 'L', 'start');
    const titleRight = last.getBoundingClientRect().right - inkInset(last, 'A', 'end');
    const formatsLeft = titleLeft - inkInset(formats.firstElementChild, 'F', 'start');
    const formatsRight = titleRight + inkInset(formats.lastElementChild, 'n', 'end');
    const taglineLeft = titleLeft - inkInset(tagline.firstElementChild, 'L', 'start');
    const descriptionLeft = titleLeft - inkInset(description, 'S', 'start');
    const descriptionRight = titleRight + inkInset(description, '.', 'end');
    description.style.setProperty('--bande-description-offset', `${descriptionLeft - origin}px`);
    description.style.setProperty('--bande-description-width', `${descriptionRight - descriptionLeft}px`);
    formats.style.setProperty('--bande-role-offset', `${formatsLeft - origin}px`);
    formats.style.setProperty('--bande-role-width', `${formatsRight - formatsLeft}px`);
    tagline.style.setProperty('--bande-slogan-left', `${taglineLeft - origin}px`);
    const secondLine = tagline.lastElementChild;
    const secondLineRight = titleRight + inkInset(secondLine, '.', 'end');
    secondLine.style.setProperty('--bande-slogan-second-width', `${secondLineRight - taglineLeft}px`);
  }

  new ResizeObserver(adjust).observe(title);
  document.fonts.ready.then(adjust);
  adjust();
}


previewHeroEntrance();
alignBandeTypography();
initFilmChapterJumps();
