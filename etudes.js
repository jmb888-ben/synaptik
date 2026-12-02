'use strict';

const studiesRoot = '/assets/etudes/';

const portfolioStudySelections = {
  "1232085603": {
    caption: "Du visage au face-à-face",
    titles: [
      "Le visage du duelliste", "L’homme en costume", "L’œil avant le geste", "Le visage à contre-jour",
      "Les ombres vues du ciel", "La distance entre les deux", "Étude des bottes",
    ],
  },
  "1231054783": {
    caption: "Un geste, plusieurs silhouettes",
    titles: [
      "Sous la visière", "Le couloir blanc", "Le visage de l’homme dans la vallée", "La vallée",
      "Le visage du Mexicain", "Devant la chapelle", "La marche",
    ],
  },
  "1227995438": {
    caption: "Lumière et gestes du quotidien",
    titles: [
      "Le visage et la robe fleurie", "La danse au bord de l’eau", "Le souffle sur le coffret", "Le coffret fleuri",
      "L’attente à la fenêtre", "La chambre aux volets clos", "Un rayon dans le grenier",
    ],
  },
  "1208485503": {
    caption: "Du geste à la trajectoire",
    titles: [
      "Le visage de Jil", "Jil", "Les mains sur le volant", "La poursuite en douze plans",
      "Le saut en contre-plongée", "La Trans Am et le plateau", "La Trans Am par-dessus les toits",
    ],
  },
  "1159611153": {
    caption: "De l’effort au détail horloger",
    titles: [
      "L’effort de la sprinteuse", "La sprinteuse", "Le voilier sur ses foils", "Le voilier en appui",
      "Les reflets du cadran", "Le cadran et la lumière", "La couronne de profil",
    ],
  },
  "1184018270": {
    caption: "Lumière, silhouettes et costumes",
    titles: [
      "La voix au micro", "Le chanteur", "La coiffe sculpturale", "La coiffe noire",
      "Le regard dans l’axe", "Le regard frontal", "Donner un corps à la voix",
    ],
  },
  "1195592669": {
    caption: "Du rover à la canette",
    titles: [
      "Les roues dans la poussière", "Le pilote sur le rover", "Le rover à l’horizon", "Le reflet dans la visière",
      "Étude de la canette lunaire", "La canette sur la Lune", "La canette à l’échelle de la Lune",
    ],
  },
  "1195592668": {
    caption: "Masques, matières et gestes",
    titles: [
      "Le masque et la canette", "Le tableau d’ensemble", "Le masque de toile", "L’astronaute",
      "Le geste de l’astronaute",
    ],
  },
  "1244693830": {
    caption: "Regards et mise en scène du procès",
    titles: [
      "Les regards à la barre", "Saturnin et l’interprète", "Le président au maillet", "Le maillet",
      "Étude de Saturnin à la barre", "Saturnin à la barre", "Une barre à hauteur de canard",
    ],
  },
  "1176114048": {
    caption: "Pose et drapé en mouvement",
    titles: [
      "L’équilibre sur la planche", "Le geste du kimono", "Le tissu dessine le geste", "Le kimono et la planche",
      "La coiffe",
    ],
  },
  "1212243448": {
    caption: "Regards et lumière",
    titles: [
      "Les yeux vers l’écran", "Le rendez-vous en ligne", "Seule à la terrasse", "Le portrait à la fenêtre",
      "La rencontre au graphite", "Le soir de la rencontre", "Un geste avant le premier mot",
    ],
  },
  "1176641273": {
    caption: "Silhouettes et matières des masques",
    titles: [
      "Les coutures du masque", "Le masque de toile", "Le masque au guidon", "Le masque de cuir",
      "Portrait au masque de cuir", "Le masque clair", "Le vélo porte les traces du décor",
    ],
  },
  "1176271004": {
    caption: "Silhouette et accessoires",
    titles: [
      "Le profil de Mamie", "Les lunettes blanches", "La pose, les lunettes et le foulard", "Sur les marches",
      "La silhouette sur les marches",
    ],
  },
  "1176114060": {
    caption: "Lumière sous l’eau et reflets du verre",
    titles: [
      "Les papys sous le faisceau", "Les deux papys sous l’eau", "Une partie de cartes sous l’eau", "La bouteille de Brindillette",
      "Les reflets de la bouteille",
    ],
  },
  "1172962666": {
    caption: "Gestes et expressions de Mamie",
    titles: [
      "Mamie et son béret", "Le geste des lunettes", "Trois gestes avant la fête", "Mamie face caméra",
      "Mamie devant la maison",
    ],
  },
  "1159610980": {
    caption: "Du visage à la rue enneigée",
    titles: [
      "Le visage de la pilote", "Le regard de la pilote", "Une moto lisible dans la neige", "La rue enneigée",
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

function studySheet(sheet, id) {
  const article = studyElement('article', 'synaptik-etudes-sheet');
  article.id = id;
  article.append(studyElement('h4', 'synaptik-etudes-name', sheet.title));
  if (sheet.notes?.length) {
    const notes = studyElement('ul', 'synaptik-etudes-notes');
    notes.append(...sheet.notes.map(note => studyElement('li', '', note)));
    article.append(notes);
  }
  const pair = studyElement('div', 'synaptik-etudes-pair');
  if (sheet.items.length === 1) pair.classList.add('synaptik-etudes-single');
  pair.append(...sheet.items.map(studyFigure));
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
  const studies = document.createElement('div');
  studies.append(studyElement('h3', 'synaptik-etudes-heading', 'Études préparatoires'));
  film.studies.forEach((sheet, index) => {
    const target = id + '-planche-' + (index + 1);
    nav.append(studyLink(target, sheet.title));
    studies.append(studySheet(sheet, target));
  });

  const variations = studyElement('div', 'synaptik-etudes-variations');
  variations.id = id + '-variations';
  nav.append(studyLink(variations.id, 'Esquisses et variations'));
  variations.append(studyElement('h3', 'synaptik-etudes-heading', 'Esquisses et variations'));
  film.variations.forEach((sheet, index) => {
    const article = studySheet(sheet, variations.id + '-' + (index + 1));
    const source = studyLink(id + '-planche-' + sheet.reference.sheet, 'Image source · ' + sheet.reference.title);
    source.className = 'synaptik-etudes-source';
    article.append(source);
    variations.append(article);
  });
  body.append(studies, variations);
  section.append(nav, body);
  return section;
}

function highlightStudyIndex(book) {
  if (!('IntersectionObserver' in window)) return;
  const links = Array.from(book.querySelectorAll('.synaptik-etudes-index a'));
  const linkBySection = new Map(links.map(link => [link.hash.slice(1), link]));
  const active = id => {
    links.forEach(link => link.removeAttribute('aria-current'));
    linkBySection.get(id)?.setAttribute('aria-current', 'location');
  };
  const observer = new IntersectionObserver(entries => {
    const visible = entries.find(entry => entry.isIntersecting);
    if (visible) active(visible.target.id);
  }, {rootMargin: '-18% 0px -70% 0px'});
  linkBySection.forEach((link, id) => {
    observer.observe(document.getElementById(id));
    link.addEventListener('click', () => active(id));
  });
}

function insertStudyBook(player, film, id, title) {
  const book = makeStudyBook(film, id, title);
  player.after(book);
  highlightStudyIndex(book);
}

function insertPortfolioStudy(item, film) {
  const id = item.dataset.film;
  const selection = portfolioStudySelections[id];
  const player = item.querySelector('.video-frame');
  const filmLink = item.querySelector('.vitem-title');
  if (!film || !selection || !player || !filmLink) return;

  const plates = [...film.studies, ...film.variations].flatMap(sheet => sheet.items);
  const items = selection.titles.map(title => plates.find(plate => plate.title === title)).filter(Boolean);
  const preview = studyElement('figure', 'film-study-preview');
  preview.id = 'etudes-' + id;

  if (items.length) {
    const images = studyElement('div', 'film-study-images');
    const midpoint = Math.ceil(items.length / 2);
    for (const group of [items.slice(0, midpoint), items.slice(midpoint)]) {
      if (!group.length) continue;
      const row = studyElement('div', 'film-study-image-row');
      row.append(...group.map(plate => {
        const image = studyImage(plate);
        image.style.setProperty('--study-ratio', plate.width / plate.height);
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
  link.href = filmLink.href + '#' + preview.id;
  link.setAttribute('aria-label', linkLabel + ' · ' + filmLink.textContent.trim());
  caption.append(link);
  preview.append(caption);
  player.after(preview);
}

async function mountStudyBooks() {
  const portfolio = document.querySelectorAll('#vfeed .vitem[data-film]');
  const players = document.querySelectorAll('.seo-main .seo-video iframe[src]');
  if (!portfolio.length && !players.length) return;
  const response = await fetch(studiesRoot + 'planches.json?v=atelier-montage');
  if (!response.ok) throw new Error('Études préparatoires indisponibles');
  const catalog = await response.json();
  portfolio.forEach(item => insertPortfolioStudy(item, catalog[item.dataset.film]));
  players.forEach(player => {
    const id = new URL(player.src).pathname.match(/^\/video\/(\d+)$/)?.[1];
    if (catalog[id]) insertStudyBook(player.closest('.seo-video'), catalog[id], id, document.querySelector('h1').textContent.trim());
  });
  // These anchors are inserted after the browser's initial fragment navigation.
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest('.synaptik-etudes, .film-study-preview')) target.scrollIntoView();
}

document.addEventListener('DOMContentLoaded', () => mountStudyBooks().catch(error => console.warn(error.message)));
