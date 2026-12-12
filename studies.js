'use strict';

const studiesRoot = '/assets/etudes/';

const portfolioStudySelections = {
  "1232085603": {
    caption: "Du visage au face-à-face",
    titles: [
      "Le visage du duelliste", "Le visage à contre-jour", "Les ombres vues du ciel", "L’homme en costume",
      "L’œil avant le geste", "La distance entre les deux", "Étude des bottes",
    ],
  },
  "1231054783": {
    caption: "Un geste, plusieurs silhouettes",
    titles: [
      "Sous la visière", "La vallée", "Le visage du Mexicain", "Le couloir blanc",
      "Le visage de l’homme dans la vallée", "Devant la chapelle", "La marche",
    ],
  },
  "1227995438": {
    caption: "Lumière et gestes du quotidien",
    titles: [
      "Le visage et la robe fleurie", "Le coffret fleuri", "L’attente à la fenêtre", "La danse au bord de l’eau",
      "Le souffle sur le coffret", "La chambre aux volets clos", "Un rayon dans le grenier",
    ],
  },
  "1208485503": {
    caption: "Du geste à la trajectoire",
    titles: [
      "Le visage de Jil", "La poursuite en douze plans", "Le saut en contre-plongée", "Jil",
      "Les mains sur le volant", "La Trans Am et le plateau", "La Trans Am par-dessus les toits",
    ],
  },
  "1159611153": {
    caption: "De l’effort au détail horloger",
    titles: [
      "L’effort de la sprinteuse", "Le voilier en appui", "Les reflets du cadran", "La sprinteuse",
      "Le voilier sur ses foils", "Le cadran et la lumière", "La couronne de profil",
    ],
  },
  "1184018270": {
    caption: "Lumière, silhouettes et costumes",
    titles: [
      "La voix au micro", "La coiffe noire", "Le regard dans l’axe", "Le chanteur",
      "La coiffe sculpturale", "Le regard frontal", "Donner un corps à la voix",
    ],
  },
  "1195592669": {
    caption: "Du rover à la canette",
    titles: [
      "Les roues dans la poussière", "La canette sur la Lune", "Le rover à l’horizon", "Le pilote sur le rover",
      "Étude de la canette lunaire", "Le reflet dans la visière", "La canette à l’échelle de la Lune",
    ],
  },
  "1195592668": {
    caption: "Masques, matières et gestes",
    portrait: true,
    titles: [
      "L’astronaute", "Le masque et la canette", "Le masque de toile", "Le tableau d’ensemble",
      "Le geste de l’astronaute",
    ],
  },
  "1244693830": {
    caption: "Regards et mise en scène du procès",
    titles: [
      "Les regards à la barre", "Le maillet", "Étude de Saturnin à la barre", "Saturnin et l’interprète",
      "Le président au maillet", "Saturnin à la barre", "Une barre à hauteur de canard",
    ],
  },
  "1176114048": {
    caption: "Pose et drapé en mouvement",
    portrait: true,
    titles: [
      "Le kimono et la planche", "L’équilibre sur la planche", "Le tissu dessine le geste", "Le geste du kimono",
      "La coiffe", "miniatures/recherches/spring-plan.jpg",
    ],
  },
  "1212243448": {
    caption: "Regards et lumière",
    titles: [
      "Les yeux vers l’écran", "Le soir de la rencontre", "Seule à la terrasse", "Le rendez-vous en ligne",
      "La rencontre au graphite", "Le portrait à la fenêtre", "Un geste avant le premier mot",
    ],
  },
  "1176641273": {
    caption: "Silhouettes et matières des masques",
    portrait: true,
    titles: [
      "Le masque de cuir", "Les coutures du masque", "Le masque au guidon", "Le masque de toile",
      "Portrait au masque de cuir", "Le masque clair", "Le vélo porte les traces du décor",
    ],
  },
  "1176271004": {
    caption: "Silhouette et accessoires",
    portrait: true,
    titles: [
      "Sur les marches", "Le profil de Mamie", "La pose, les lunettes et le foulard", "Les lunettes blanches",
      "La silhouette sur les marches",
    ],
  },
  "1176114060": {
    caption: "Lumière sous l’eau et reflets du verre",
    portrait: true,
    titles: [
      "La bouteille de Brindillette", "Les papys sous le faisceau", "Une partie de cartes sous l’eau", "Les deux papys sous l’eau",
      "Les reflets de la bouteille",
    ],
  },
  "1172962666": {
    caption: "Gestes et expressions de Mamie",
    titles: [
      "Mamie face caméra", "Mamie et son béret", "Trois gestes avant la fête", "Le geste des lunettes",
      "Mamie devant la maison",
    ],
  },
  "1159610980": {
    caption: "Du visage à la rue enneigée",
    titles: [
      "La rue enneigée", "Le visage de la pilote", "Une moto lisible dans la neige", "Le regard de la pilote",
      "La moto dans la ville",
    ],
  },
};

function studyElement(tag, className, text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function studyLink(target, text) {
  const link = studyElement('a', '', text);
  link.href = '#' + target;
  return link;
}

function studyImage(item) {
  const image = document.createElement('img');
  image.src = studiesRoot + item.src;
  image.alt = item.alt;
  image.loading = 'lazy';
  image.decoding = 'async';
  image.width = item.width;
  image.height = item.height;
  return image;
}

function studyFigure(item) {
  const figure = studyElement('figure', 'synaptik-etudes-figure');
  const link = studyElement('a', 'synaptik-etudes-image');
  link.href = studiesRoot + item.full;
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', 'Agrandir ' + item.title + ' (nouvel onglet)');
  link.append(studyImage(item));

  const caption = document.createElement('figcaption');
  caption.append(studyElement('span', 'synaptik-etudes-label', item.kind),
    studyElement('strong', '', item.title));
  if (item.caption) caption.append(studyElement('span', 'synaptik-etudes-caption', item.caption));
  figure.append(link, caption);
  return figure;
}

// Only pairs visually checked for matching framing and subject placement.
const alignedStudySources = new Map([
  ['croquis/avant-l-oubli-enfants-riviere.jpg', 'avant-l-oubli/enfants-riviere.png'],
  ['croquis/saturnin-groland-canard-barre.jpg', 'saturnin/canard-profil.jpg']
]);

function addStudyComparison(article, source, sketch, sourceAnchor, figureIndex = 0) {
  if (alignedStudySources.get(sketch.full) !== source.full) return false;
  const figure = article.querySelectorAll('.synaptik-etudes-figure')[figureIndex];
  if (!figure) return false;
  const frame = figure.querySelector('.synaptik-etudes-image');
  const button = studyElement('button', 'study-compare-toggle', 'Comparer l’image source et le croquis');
  button.type = 'button';
  frame.classList.add('study-compare-frame');

  button.addEventListener('click', async () => {
    button.disabled = true;
    const sourceImage = studyImage(source);
    sourceImage.loading = 'eager';
    sourceImage.className = 'study-compare-source';
    sourceImage.setAttribute('aria-hidden', 'true');
    try {
      await sourceImage.decode();
    } catch {
      button.disabled = false;
      document.getElementById(sourceAnchor)?.scrollIntoView();
      return;
    }

    const divider = studyElement('span', 'study-compare-divider');
    divider.setAttribute('aria-hidden', 'true');
    const control = studyElement('label', 'study-compare-control');
    control.append(studyElement('span', '', 'Image source'));
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.value = '50';
    slider.setAttribute('aria-label', 'Comparer l’image source au croquis');
    control.append(slider, studyElement('span', '', 'Croquis'));

    const update = () => {
      frame.style.setProperty('--study-split', slider.value + '%');
      slider.setAttribute('aria-valuetext', slider.value + ' % d’image source');
    };
    slider.addEventListener('input', update);
    update();
    frame.classList.add('has-study-slider');
    frame.append(sourceImage, divider);
    button.replaceWith(control);
    slider.focus({ preventScroll: true });
  });
  figure.append(button);
  return true;
}

function studySheet(sheet, items, id) {
  const article = studyElement('article', 'synaptik-etudes-sheet');
  article.id = id;
  article.classList.toggle('has-multiple-figures', items.length > 1);
  article.append(studyElement('h4', 'synaptik-etudes-name', sheet.title));
  if (sheet.notes?.length) {
    const notes = studyElement('ul', 'synaptik-etudes-notes');
    notes.append(...sheet.notes.map(note => studyElement('li', '', note)));
    article.append(notes);
  }
  const pair = studyElement('div', 'synaptik-etudes-pair');
  pair.append(...items.map(studyFigure));
  article.append(pair);
  return article;
}

function makeStudyBook(film, videoId, title) {
  const id = 'etudes-' + videoId;
  const section = studyElement('section', 'synaptik-etudes');
  section.id = id;
  section.setAttribute('aria-label', 'Études et esquisses · ' + title);
  const nav = studyElement('div', 'synaptik-etudes-index');
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', 'Choisir une planche · ' + title);
  const body = studyElement('div', 'synaptik-etudes-content');
  section.classList.toggle('synaptik-etudes--portrait', Boolean(portfolioStudySelections[videoId]?.portrait));
  const studies = document.createElement('div');
  studies.append(studyElement('h3', 'synaptik-etudes-heading', 'Images de référence'));

  const sketches = studyElement('div', 'synaptik-etudes-variations');
  sketches.id = id + '-variations';
  sketches.append(studyElement('h3', 'synaptik-etudes-heading', 'Croquis et variations'));
  const sketchLinks = [];
  const referenceLinks = [];

  film.studies.forEach((sheet, index) => {
    const target = id + '-planche-' + (index + 1);
    const references = sheet.items.filter(item => item.kind === 'Image de référence');
    const drawings = sheet.items.filter(item => item.kind !== 'Image de référence');
    if (references.length) {
      referenceLinks.push(studyLink(target, sheet.title));
      studies.append(studySheet(sheet, references, target));
    }
    if (drawings.length) {
      const sketchId = references.length ? target + '-croquis' : target;
      const article = studySheet(sheet, drawings, sketchId);
      if (references.length) {
        const compared = references.length === 1 && drawings.length === 1 &&
          addStudyComparison(article, references[0], drawings[0], target);
        if (!compared) {
          const source = studyLink(target, 'Image source · ' + sheet.title);
          source.className = 'synaptik-etudes-source';
          article.append(source);
        }
      } else {
        sketchLinks.push(studyLink(sketchId, sheet.title));
      }
      sketches.append(article);
    }
  });

  nav.append(studyLink(sketches.id, 'Croquis et variations'), ...sketchLinks, ...referenceLinks);
  film.variations.forEach((sheet, index) => {
    const article = studySheet(sheet, sheet.items, sketches.id + '-' + (index + 1));
    const sourceAnchor = id + '-planche-' + sheet.reference.sheet;
    const references = film.studies[sheet.reference.sheet - 1]?.items.filter(item => item.kind === 'Image de référence');
    const drawingIndex = sheet.items.findIndex(item => item.kind === 'Étude préliminaire' || item.kind.startsWith('Croquis'));
    const compared = references?.length === 1 && drawingIndex >= 0 &&
      addStudyComparison(article, references[0], sheet.items[drawingIndex], sourceAnchor, drawingIndex);
    if (!compared) {
      const source = studyLink(sourceAnchor, 'Image source · ' + sheet.reference.title);
      source.className = 'synaptik-etudes-source';
      article.append(source);
    }
    sketches.append(article);
  });
  body.append(sketches, studies);
  section.append(nav, body);
  return section;
}

function highlightStudyIndex(book) {
  const index = book.querySelector('.synaptik-etudes-index');
  const links = [...index.querySelectorAll('a')];
  const targets = links.map(link => document.getElementById(link.hash.slice(1)));
  let current;
  let frame = 0;
  function update() {
    frame = 0;
    const compact = matchMedia('(max-width: 820px)').matches;
    const guide = compact ? Math.max(0, index.getBoundingClientRect().bottom) + 40 : innerHeight * .25;
    let active = links[0];
    let lastTop = -Infinity;
    targets.forEach((target, i) => {
      if (!target) return;
      const top = target.getBoundingClientRect().top;
      if (top <= guide && top >= lastTop) {
        active = links[i];
        lastTop = top;
      }
    });
    if (!active || active === current) return;
    current?.removeAttribute('aria-current');
    active.setAttribute('aria-current', 'location');
    current = active;
    const item = active.getBoundingClientRect();
    const menu = index.getBoundingClientRect();
    if (item.top < menu.top) index.scrollTop += item.top - menu.top;
    else if (item.bottom > menu.bottom) index.scrollTop += item.bottom - menu.bottom;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  const observer = new ResizeObserver(schedule);
  observer.observe(book);
  schedule();
}

function insertStudyBook(player, film, id, title) {
  const book = makeStudyBook(film, id, title);
  player.after(book);
  highlightStudyIndex(book);
}

function makeStudyPreview(film, id, title, bookUrl) {
  const selection = portfolioStudySelections[id];
  if (!film || !selection) return null;

  const plates = [...film.studies, ...film.variations].flatMap(sheet => sheet.items);
  const items = selection.titles
    .map(key => plates.find(plate => plate.title === key || plate.src === key))
    .filter(Boolean);
  const preview = studyElement('figure', 'film-study-preview');
  preview.classList.toggle('film-study-preview--portrait', Boolean(selection.portrait));

  if (items.length) {
    const images = studyElement('div', 'film-study-images');
    const midpoint = Math.ceil(items.length / 2);
    for (const group of [items.slice(0, midpoint), items.slice(midpoint)]) {
      if (!group.length) continue;
      const row = studyElement('div', 'film-study-image-row');
      row.append(...group.map(plate => {
        const image = studyImage(plate);
        image.style.setProperty('--study-ratio', selection.portrait ? 9 / 16 : plate.width / plate.height);
        return image;
      }));
      images.append(row);
    }
    preview.append(images);
  }

  const caption = studyElement('figcaption', 'film-study-caption');
  if (items.length) caption.append(studyElement('span', '', selection.caption));
  const linkLabel = 'Voir le carnet de réalisation';
  const link = studyElement('a', '', linkLabel);
  link.href = bookUrl;
  link.setAttribute('aria-label', linkLabel + ' · ' + title);
  caption.append(link);
  preview.append(caption);
  return preview;
}

function insertPortfolioStudy(item, film) {
  const id = item.dataset.film;
  const player = item.querySelector('.video-frame');
  const filmLink = item.querySelector('.vitem-title');
  if (!player || !filmLink) return;
  const preview = makeStudyPreview(film, id, filmLink.textContent.trim(), filmLink.href + '#etudes-' + id);
  if (!preview) return;
  preview.id = 'etudes-' + id;
  player.after(preview);
}

async function mountStudyBooks() {
  const portfolio = document.querySelectorAll('#vfeed .vitem[data-film]');
  const players = document.querySelectorAll('.seo-main .seo-video[data-player-id]');
  if (!portfolio.length && !players.length) return;
  const response = await fetch(studiesRoot + 'planches.json?v=109');
  if (!response.ok) throw new Error('Études préparatoires indisponibles');
  const catalog = await response.json();
  portfolio.forEach(item => insertPortfolioStudy(item, catalog[item.dataset.film]));
  players.forEach(player => {
    const id = player.dataset.playerId;
    const film = catalog[id];
    if (!film) return;
    const title = document.querySelector('h1').textContent.trim();
    insertStudyBook(player, film, id, title);
  });
  // These anchors are inserted after the browser's initial fragment navigation.
  for (const root of document.querySelectorAll('.film-study-preview,.synaptik-etudes')) {
    root.dispatchEvent(new Event('synaptik:study-books-ready', {bubbles:true}));
  }
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest('.synaptik-etudes, .film-study-preview')) target.scrollIntoView();
}

document.addEventListener('DOMContentLoaded', () => mountStudyBooks().catch(error => console.warn(error.message)));
