function previewTitleLetters() {
  if (!document.documentElement.classList.contains('title-letter-preview') ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const title = document.querySelector('.hero-proto--bande h1');
  if (!title) return;
  title.setAttribute('aria-label', title.textContent.trim());
  let time = 0;
  const sequence = [];

  function revealLetters(container, interval) {
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const letters = Array.from(node.textContent, letter => {
        if (/\s/.test(letter)) return document.createTextNode(letter);
        const glyph = document.createElement('span');
        glyph.className = 'title-glyph';
        glyph.textContent = letter;
        sequence.push({glyph, time});
        time += interval;
        return glyph;
      });
      node.replaceWith(...letters);
    }
  }

  for (const group of title.children) {
    group.setAttribute('aria-hidden', 'true');
    revealLetters(group, 90);
  }

  for (const line of document.querySelectorAll('.landing-tagline-line')) {
    const spoken = document.createElement('span');
    spoken.className = 'hero-sr-copy';
    spoken.textContent = line.textContent;
    const visible = document.createElement('span');
    visible.setAttribute('aria-hidden', 'true');
    visible.append(...line.childNodes);
    line.append(visible, spoken);
    revealLetters(visible, 25);
    time += 75;
  }

  let next = 0;
  const started = performance.now();
  function revealDueLetters() {
    const elapsed = performance.now() - started;
    while (next < sequence.length && sequence[next].time <= elapsed) {
      sequence[next].glyph.classList.add('is-revealed');
      next += 1;
    }
    if (next < sequence.length) {
      setTimeout(revealDueLetters, sequence[next].time - elapsed);
    }
  }
  revealDueLetters();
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
  const formats = title.nextElementSibling;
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
    const formatsRight = titleRight + inkInset(formats.lastElementChild, 'e', 'end');
    const taglineLeft = titleLeft - inkInset(tagline.firstElementChild, 'L', 'start');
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


previewTitleLetters();
alignBandeTypography();
initFilmChapterJumps();
