(() => {
  const title = document.querySelector('.landing-copy h1');
  const copy = title.parentElement;

  function alignTitle() {
    const tagline = copy.querySelector('.landing-tagline');
    const measureText = document.createElement('span');
    measureText.className = 'landing-tagline-measure';
    measureText.textContent = tagline.innerText.replace(/\s+/g, ' ');
    copy.append(measureText);
    const measure = measureText.getBoundingClientRect().width;
    measureText.remove();
    const bounds = title.getBoundingClientRect();
    if (bounds.width) {
      const role = document.querySelector('.landing-role');
      const context = document.createElement('canvas').getContext('2d');
      const glyphInset = (element, character, edge) => {
        const style = getComputedStyle(element);
        context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
        const glyph = context.measureText(character);
        return edge === 'left' ? -glyph.actualBoundingBoxLeft :
          glyph.width - glyph.actualBoundingBoxRight + (parseFloat(style.letterSpacing) || 0);
      };
      const copyLeft = copy.getBoundingClientRect().left;
      const left = bounds.left + glyphInset(title.firstElementChild, 'L', 'left') / 1.2;
      title.firstElementChild.style.marginInlineStart =
        `${left - bounds.left - glyphInset(title.firstElementChild, 'L', 'left')}px`;
      const titleWidth = Math.min(measure * 1.1, innerWidth - copyLeft * 2);
      const rightInset = glyphInset(title.lastElementChild, 'A', 'right');
      const originalTracking = -.075 * parseFloat(getComputedStyle(title).fontSize) / 1.2;
      const right = copyLeft + titleWidth - rightInset / 1.2 - originalTracking;
      copy.style.setProperty('--landing-title-width', `${right + rightInset - bounds.left}px`);
      copy.style.setProperty('--landing-block-offset', `${left - copyLeft}px`);
      copy.style.setProperty('--landing-block-width', `${right - left}px`);
      const [firstLine, secondLine] = tagline.children;
      const emphasis = secondLine.querySelector('.landing-tagline-emphasis');
      emphasis.style.removeProperty('font-size');
      tagline.style.removeProperty('--landing-line-size');
      const availableWidth = innerWidth >= 901 ? right - left : tagline.clientWidth;
      const longestLine = Math.max(...Array.from(tagline.children, line => {
        line.style.textAlignLast = 'left';
        const text = document.createRange();
        text.selectNodeContents(line);
        const width = text.getBoundingClientRect().width;
        line.style.removeProperty('text-align-last');
        return width;
      }));
      if (longestLine && availableWidth > 0) {
        const size = parseFloat(getComputedStyle(tagline).fontSize);
        tagline.style.setProperty('--landing-line-size', `${size * Math.min(2, (availableWidth - 1) / longestLine)}px`);
      }
      const naturalWidth = line => {
        line.style.textAlignLast = 'left';
        const width = document.createRange();
        width.selectNodeContents(line);
        const result = width.getBoundingClientRect().width;
        line.style.removeProperty('text-align-last');
        return result;
      };
      const gapCount = line => line.textContent.trim().split(/\s+/).length - 1;
      const extraPerGap = (availableWidth - naturalWidth(firstLine)) / gapCount(firstLine);
      const target = availableWidth - extraPerGap * gapCount(secondLine);
      const current = naturalWidth(secondLine);
      const size = parseFloat(getComputedStyle(emphasis).fontSize);
      const wordWidth = emphasis.getBoundingClientRect().width;
      if (wordWidth && target > current) {
        emphasis.style.fontSize = `${size * (1 + (target - current) / wordWidth)}px`;
      }
      for (const line of [role]) {
        const first = line.firstElementChild;
        const last = line.lastElementChild;
        const start = left - glyphInset(first, first.textContent[0], 'left');
        const end = right + glyphInset(last, last.textContent.slice(-1), 'right');
        line.style.setProperty('--landing-role-offset', `${start - copyLeft}px`);
        line.style.setProperty('--landing-role-width', `${end - start}px`);
      }
    }
  }

  let alignmentFrame = 0;
  function scheduleAlignment() {
    if (alignmentFrame) return;
    alignmentFrame = requestAnimationFrame(() => {
      alignmentFrame = 0;
      alignTitle();
    });
  }

  const observer = new ResizeObserver(scheduleAlignment);
  observer.observe(title);
  window.addEventListener('resize', scheduleAlignment);
  document.fonts.ready.then(scheduleAlignment);
})();

(() => {
  const panel = document.querySelector('.home-hero-visual');
  const visual = panel.querySelector('.landing-visual');
  const image = visual.querySelector('img');
  const boot = panel.querySelector('.landing-boot');
  const aspectRatio = Number(image.getAttribute('height')) / Number(image.getAttribute('width'));

  function fitPanelToContent() {
    // The image box can be taller than the artwork drawn by object-fit: contain.
    const transform = getComputedStyle(image).transform;
    const imageScale = transform === 'none' ? 1 : new DOMMatrixReadOnly(transform).m22;
    const artworkHeight = Math.min(image.offsetHeight, image.offsetWidth * aspectRatio) * imageScale;
    // The final 8% of the source frame is black padding beneath the artwork.
    const artworkBottom = visual.offsetTop + Math.min(image.offsetTop + artworkHeight * .92, visual.offsetHeight);
    const bootBottom = boot.offsetTop + boot.offsetHeight;
    panel.style.setProperty('--home-hero-visible-height', Math.ceil(Math.max(artworkBottom, bootBottom) + 10) + 'px');
  }

  const observer = new ResizeObserver(fitPanelToContent);
  observer.observe(visual);
  observer.observe(image);
  observer.observe(boot);
  fitPanelToContent();
})();
