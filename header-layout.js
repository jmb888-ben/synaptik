import './workflow-prices.js?v=85';
// Use the painted outlines in the current font, including its side bearings.
// A text range supplies the glyph origin after kerning and letter spacing.
const header = document.querySelector('.site-header');
const heading = document.querySelector('.proto-heading');
const [firstLine, secondLine] = heading.querySelectorAll('.hero-title-part');
const roles = heading.querySelector('.landing-role');
const navigation = header.querySelector('#navigation');
const contactLink = navigation.querySelector('[href="#contact"]');
const waveLabel = document.querySelector('#ripple-trigger').lastElementChild;
const context = document.createElement('canvas').getContext('2d');

function inkAt(element, index, node = element.firstChild) {
  const range = document.createRange();
  range.setStart(node, index);
  range.setEnd(node, index + 1);
  const origin = range.getBoundingClientRect().left;
  const font = getComputedStyle(element);
  context.font = `${font.fontWeight} ${font.fontSize} ${font.fontFamily}`;
  const glyph = context.measureText(node.data[index]);
  return { left: origin - glyph.actualBoundingBoxLeft, right: origin + glyph.actualBoundingBoxRight };
}

function alignType() {
  const desktop = window.matchMedia('(min-width: 1061px)').matches;
  const bootGuide = inkAt(firstLine, desktop ? 0 : firstLine.textContent.indexOf('D')).left;
  const left = inkAt(secondLine, 0).left;
  const right = inkAt(secondLine, secondLine.textContent.length - 1).right;
  const films = roles.firstElementChild;
  const fiction = roles.lastElementChild;
  const leftBearing = inkAt(films, 0).left - films.getBoundingClientRect().left;
  const rightBearing = fiction.getBoundingClientRect().right - inkAt(fiction, fiction.textContent.length - 1).right;
  document.documentElement.style.setProperty('--boot-guide', `${bootGuide - header.getBoundingClientRect().left}px`);
  heading.style.setProperty('--role-left', `${left - leftBearing - heading.getBoundingClientRect().left}px`);
  heading.style.setProperty('--role-width', `${right - left + leftBearing + rightBearing}px`);
  if (matchMedia('(max-width:600px)').matches) {
    const tagline = heading.querySelector('.landing-tagline');
    const line = tagline.firstElementChild;
    const endLine = tagline.lastElementChild;
    const punctuation = endLine.lastChild;
    const indent = parseFloat(getComputedStyle(line).textIndent) || 0;
    line.style.setProperty('--means-indent', (indent + inkAt(firstLine, 0).left - inkAt(line, 0).left) + 'px');
    const shift = parseFloat(getComputedStyle(endLine).left) || 0;
    const periodRight = inkAt(endLine, punctuation.length - 1, punctuation).right;
    endLine.style.setProperty('--direction-shift', (shift + right - periodRight) + 'px');
  }
  if (desktop) {
    if (waveLabel.getClientRects().length) {
      const contactEnd = inkAt(contactLink, contactLink.textContent.length - 1).right;
      const waveEnd = inkAt(waveLabel, waveLabel.textContent.length - 1).right;
      const navEdge = header.getBoundingClientRect().right - parseFloat(getComputedStyle(header).paddingRight);
      const contactInset = navigation.getBoundingClientRect().right - contactEnd;
      header.style.setProperty('--nav-shift', `${(waveEnd - navEdge + contactInset).toFixed(3)}px`);
    }
    const tagline = heading.querySelector('.landing-tagline');
    const line = tagline.firstElementChild;
    const currentIndent = parseFloat(getComputedStyle(line).textIndent) || 0;
    const indent = currentIndent + bootGuide - inkAt(line, 0).left;
    tagline.style.setProperty('--tagline-indent', `${indent.toFixed(3)}px`);
    // Hang the period outside the shared A/e guide.
    const lastLine = tagline.lastElementChild;
    const word = lastLine.querySelector('.landing-tagline-emphasis');
    const wordEnd = inkAt(word, word.textContent.length - 1).right;
    const offset = parseFloat(getComputedStyle(lastLine).left) || 0;
    lastLine.style.setProperty('--tagline-end-offset', `${(offset + right - wordEnd).toFixed(3)}px`);

    const hero = heading.closest('.home-hero');
    const boot = header.querySelector('.landing-boot');
    hero.style.setProperty('--wave-top', `${boot.getBoundingClientRect().bottom - hero.getBoundingClientRect().top}px`);
  }
}

if (context) {
  const sizeObserver = new ResizeObserver(alignType);
  sizeObserver.observe(heading);
  sizeObserver.observe(waveLabel);
  sizeObserver.observe(document.querySelector('.home-hero'));
  document.fonts.ready.then(alignType);
  alignType();
}

