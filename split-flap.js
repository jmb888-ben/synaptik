/* No-library split-flap treatment for Synaptik video titles. */
(() => {
  const selector = '.syn-watch-heading h1, .syn-project-name, .vitem-title, .reel-preview-title, .catalogue-player h2';

  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches) return;

  const latinUpper = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝŸŒ';
  const digits = ' 0123456789';
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  const segment = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, {granularity: 'grapheme'})
    : null;
  let cancelled = false;
  let titleObserver = null;
  let scrollingDown = false;
  let lastScrollY = window.scrollY;
  const records = [];
  const processed = new WeakSet();
  const triggered = new WeakSet();
  const animationTriggers = new WeakMap();

  window.addEventListener('scroll', () => {
    const currentY = window.scrollY;
    scrollingDown = currentY > lastScrollY;
    const scrollDelta = currentY - lastScrollY;
    lastScrollY = currentY;
    if (!scrollingDown) return;
    for (const {element} of records) {
      const bounds = element.getBoundingClientRect();
      const previousTop = bounds.top + scrollDelta;
      const visibleBeforeScroll = previousTop < window.innerHeight * .95 && previousTop + bounds.height > 0;
      const visibleAfterScroll = bounds.bottom > 0 && bounds.top < window.innerHeight * .95;
      if (!visibleBeforeScroll && !visibleAfterScroll) continue;
      triggerTitle(element);
    }
  }, {passive: true});

  function triggerTitle(element) {
    if (triggered.has(element)) return;
    triggered.add(element);
    titleObserver?.unobserve(element);
    animationTriggers.get(element)?.();
  }

  function graphemes(text) {
    return segment ? [...segment.segment(text)].map(part => part.segment) : Array.from(text);
  }

  function alphabetFor(character) {
    if (/^\p{Lu}$/u.test(character)) return latinUpper;
    if (/^\p{N}$/u.test(character)) return digits;
    return '';
  }

  function setGlyph(face, character, canvas, font, targetWidth) {
    face.textContent = character;
    canvas.font = font;
    const naturalWidth = canvas.measureText(character || ' ').width || targetWidth || 1;
    const scale = Math.max(.45, Math.min(1.7, targetWidth / naturalWidth));
    face.style.transform = `translateX(-50%) scaleX(${scale})`;
  }

  function makeCell(character, targetWidth, font, canvas) {
    const cell = document.createElement('span');
    cell.className = 'syn-flap-cell';
    cell.setAttribute('aria-hidden', 'true');
    cell.style.width = `${targetWidth}px`;

    const top = document.createElement('span');
    top.className = 'syn-flap-half syn-flap-top';
    const topGlyph = document.createElement('span');
    top.append(topGlyph);

    const bottom = document.createElement('span');
    bottom.className = 'syn-flap-half syn-flap-bottom';
    const bottomGlyph = document.createElement('span');
    bottom.append(bottomGlyph);

    const cover = document.createElement('span');
    cover.className = 'syn-flap-half syn-flap-top syn-flap-cover';
    const coverGlyph = document.createElement('span');
    cover.append(coverGlyph);

    const face = document.createElement('span');
    face.className = 'syn-flap-face';

    const alphabet = alphabetFor(character);
    const initial = alphabet ? alphabet[0] : character;
    setGlyph(topGlyph, initial, canvas, font, targetWidth);
    setGlyph(bottomGlyph, initial, canvas, font, targetWidth);
    setGlyph(coverGlyph, initial, canvas, font, targetWidth);
    cell.append(top, bottom, cover, face);
    if (!alphabet) {
      setGlyph(face, character, canvas, font, targetWidth);
      cell.classList.add('is-settled');
    }

    return {cell, alphabet, current: initial, topGlyph, bottomGlyph, cover, coverGlyph, face, canvas, font, targetWidth};
  }

  async function roll(record, target, stagger) {
    const {alphabet, canvas, font, targetWidth} = record;
    if (!alphabet || !alphabet.includes(target)) {
      setGlyph(record.topGlyph, target, canvas, font, targetWidth);
      setGlyph(record.bottomGlyph, target, canvas, font, targetWidth);
      setGlyph(record.coverGlyph, target, canvas, font, targetWidth);
      setGlyph(record.face, target, canvas, font, targetWidth);
      record.cell.classList.add('is-settled');
      return;
    }

    await delay(stagger);
    while (!cancelled && record.current !== target) {
      const currentIndex = alphabet.indexOf(record.current);
      const next = alphabet[(currentIndex + 1) % alphabet.length];
      setGlyph(record.coverGlyph, record.current, canvas, font, targetWidth);
      setGlyph(record.topGlyph, next, canvas, font, targetWidth);
      record.cover.classList.remove('is-turning');
      void record.cover.offsetWidth;
      record.cover.classList.add('is-turning');
      await delay(42);
      if (cancelled) return;
      setGlyph(record.bottomGlyph, next, canvas, font, targetWidth);
      record.current = next;
      record.cover.classList.remove('is-turning');
    }
    if (!cancelled) {
      setGlyph(record.coverGlyph, target, canvas, font, targetWidth);
      record.cover.classList.remove('is-turning');
      setGlyph(record.face, target, canvas, font, targetWidth);
      record.cell.classList.add('is-settled');
    }
  }

  function visibleTitle(element) {
    const clone = element.cloneNode(true);
    clone.querySelectorAll('.diagonal-link-arrow').forEach(arrow => arrow.remove());
    return clone.textContent.trim();
  }

  function build(element) {
    const title = visibleTitle(element);
    if (!title || title.toLocaleUpperCase('fr-FR') === 'SYNAPTIK REEL') return;
    const originalNodes = [...element.childNodes].map(node => node.cloneNode(true));
    const style = getComputedStyle(element);
    const titleSize = Number.parseFloat(style.fontSize) || 24;
    const tileScale = element.matches('.syn-project-name, .reel-preview-title') ? .60 : .48;
    const tileFontSize = titleSize * tileScale;
    const font = `700 ${tileFontSize}px ${style.fontFamily}`;
    const canvas = document.createElement('canvas').getContext('2d');
    canvas.font = font;
    const board = document.createElement('span');
    board.className = 'syn-flap-board';
    board.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.className = 'sr-only';
    label.textContent = title;

    const allRecords = [];
    const words = title.toLocaleUpperCase('fr-FR').split(/(\s+)/u);
    for (const wordText of words) {
      if (/^\s+$/u.test(wordText)) {
        const space = document.createElement('span');
        space.className = 'syn-flap-space';
        space.setAttribute('aria-hidden', 'true');
        space.style.fontSize = `${tileFontSize}px`;
        space.style.width = `${tileFontSize * .58 * graphemes(wordText).length}px`;
        board.append(space);
        continue;
      }
      const word = document.createElement('span');
      word.className = 'syn-flap-word';
      for (const character of graphemes(wordText)) {
        const targetWidth = tileFontSize * 1.08;
        const record = makeCell(character, targetWidth, font, canvas);
        record.cell.style.fontSize = `${tileFontSize}px`;
        word.append(record.cell);
        if (record.alphabet && record.alphabet.includes(character)) allRecords.push({record, target: character});
      }
      board.append(word);
    }

    const decorations = originalNodes.filter(node => node.nodeType === Node.ELEMENT_NODE && node.matches('.diagonal-link-arrow'));
    element.replaceChildren(label, board, ...decorations);
    records.push({element, originalNodes});
    for (const {record, target} of allRecords) {
      setGlyph(record.face, target, canvas, font, record.targetWidth);
      record.cell.classList.add('is-settled');
    }
    return allRecords;
  }

  function enhance(root) {
    const candidates = [];
    if (root instanceof Element && root.matches(selector)) candidates.push(root);
    if (root.querySelectorAll) candidates.push(...root.querySelectorAll(selector));
    for (const element of candidates) {
      if (processed.has(element)) continue;
      processed.add(element);
      const letters = build(element) || [];
      if (!letters.length) continue;
      let running = false;
      const animate = async () => {
        if (running || cancelled) return;
        running = true;
        for (const {record} of letters) {
          const initial = record.alphabet[0];
          record.current = initial;
          setGlyph(record.topGlyph, initial, record.canvas, record.font, record.targetWidth);
          setGlyph(record.bottomGlyph, initial, record.canvas, record.font, record.targetWidth);
          setGlyph(record.coverGlyph, initial, record.canvas, record.font, record.targetWidth);
          record.cover.classList.remove('is-turning');
          record.cell.classList.remove('is-settled');
        }
        await Promise.all(letters.map(({record, target}, index) => roll(record, target, index * 8)));
        running = false;
      };
      animationTriggers.set(element, animate);
      titleObserver?.observe(element);
    }
  }

  async function start() {
    await (document.fonts?.ready || Promise.resolve());
    if (cancelled || reduceMotion.matches) return;
    titleObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const top = entry.boundingClientRect.top;
        const bottom = entry.boundingClientRect.bottom;
        if (!entry.isIntersecting || !scrollingDown || bottom <= 0 || top >= window.innerHeight * .95) continue;
        triggerTitle(entry.target);
      }
    }, {threshold: .1, rootMargin: '0px 0px -10% 0px'});
    enhance(document);
    const observer = new MutationObserver(changes => {
      if (cancelled) return;
      for (const change of changes) {
        for (const node of change.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) enhance(node);
        }
      }
    });
    observer.observe(document.body, {childList: true, subtree: true});
    reduceMotion.addEventListener?.('change', event => {
      if (event.matches) {
        observer.disconnect();
        titleObserver.disconnect();
      }
    }, {once: true});
  }

  reduceMotion.addEventListener?.('change', event => {
    if (!event.matches) return;
    cancelled = true;
    for (const {element, originalNodes} of records) {
      element.replaceChildren(...originalNodes.map(node => node.cloneNode(true)));
    }
  });

  start();
})();
