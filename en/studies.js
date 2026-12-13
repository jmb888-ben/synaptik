'use strict';

const studiesRoot = '/assets/etudes/';

const portfolioStudySelections = {
  "1232085603": {
    caption: "From a face to a showdown",
    titles: [
      "The duellist’s face", "Backlit portrait", "Shadows from above", "The man in a suit",
      "The eye before the move", "The distance between them", "Boot study",
    ],
  },
  "1231054783": {
    caption: "One gesture, several silhouettes",
    titles: [
      "Under the visor", "The valley", "The Mexican man’s face", "The white corridor",
      "The face of the man in the valley", "Outside the chapel", "The walk",
    ],
  },
  "1227995438": {
    caption: "Everyday gestures and light",
    titles: [
      "The face and the floral dress", "The floral box", "Waiting at the window", "Dancing by the water",
      "Blowing the dust off the box", "The room with the shutters closed", "A shaft of light in the attic",
    ],
  },
  "1208485503": {
    caption: "From gesture to trajectory",
    titles: [
      "Jil’s face", "A chase in twelve shots", "The jump from below", "Jil",
      "Hands on the wheel", "The Trans Am on set", "The Trans Am above the rooftops",
    ],
  },
  "1159611153": {
    caption: "From physical effort to watch detail",
    titles: [
      "The strain of the sprint", "Leaning into the wind", "Reflections on the dial", "The sprinter",
      "The boat on its foils", "Light on the dial", "The crown in profile",
    ],
  },
  "1184018270": {
    caption: "Light, silhouettes and costumes",
    titles: [
      "The voice at the microphone", "The black headdress", "Looking into the lens", "The singer",
      "A sculptural headdress", "Looking straight ahead", "Giving the voice a body",
    ],
  },
  "1195592669": {
    caption: "From the rover to the can",
    titles: [
      "Wheels in the dust", "A can on the Moon", "The rover on the horizon", "Driving the rover",
      "Lunar product study", "The reflection in the visor", "A can on a lunar scale",
    ],
  },
  "1195592668": {
    caption: "Masks, textures and gestures",
    portrait: true,
    titles: [
      "The astronaut", "The mask and the can", "The canvas mask", "The full composition",
      "The astronaut’s gesture",
    ],
  },
  "1244693830": {
    caption: "Courtroom eyelines and staging",
    titles: [
      "Eyelines at the stand", "The gavel", "Study of Saturnin on the stand", "Saturnin and the interpreter",
      "The judge with the gavel", "Saturnin on the stand", "A duck-sized witness stand",
    ],
  },
  "1176114048": {
    caption: "Pose and fabric in motion",
    portrait: true,
    titles: [
      "The kimono and the board", "Balance on the board", "Tracing movement in the fabric", "The sweep of the kimono",
      "The headdress", "miniatures/recherches/spring-plan.jpg",
    ],
  },
  "1212243448": {
    caption: "Eyelines and light",
    titles: [
      "Eyes on the screen", "The evening they meet", "Alone on the terrace", "The online date",
      "The encounter in graphite", "Portrait at the window", "A gesture before the first word",
    ],
  },
  "1176641273": {
    caption: "Mask shapes and textures",
    portrait: true,
    titles: [
      "The leather mask", "Mask stitching", "The masked rider", "The canvas mask",
      "Leather mask portrait", "The pale mask", "Traces of the setting on the bike",
    ],
  },
  "1176271004": {
    caption: "Silhouette and accessories",
    portrait: true,
    titles: [
      "On the steps", "Grandma in profile", "The pose, the sunglasses and the scarf", "The white sunglasses",
      "A figure on the steps",
    ],
  },
  "1176114060": {
    caption: "Underwater light and glass reflections",
    portrait: true,
    titles: [
      "The Brindillette bottle", "The men in a shaft of light", "An underwater card game", "Two grandfathers underwater",
      "Reflections on the bottle",
    ],
  },
  "1172962666": {
    caption: "Grandma’s gestures and expressions",
    titles: [
      "Grandma faces the camera", "Grandma and her beret", "Three gestures before the party", "Reaching for the glasses",
      "Grandma outside the house",
    ],
  },
  "1159610980": {
    caption: "From a face to a snowy street",
    titles: [
      "The snow-covered street", "The rider’s face", "Defining the bike against snow", "The rider’s gaze",
      "The bike in the city",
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
  link.setAttribute('aria-label', "Enlarge " + item.title + " (opens in a new tab)");
  link.append(studyImage(item));

  const caption = document.createElement('figcaption');
  caption.append(studyElement('span', 'synaptik-etudes-label', item.kind),
    studyElement('strong', '', item.title));
  if (item.caption) caption.append(studyElement('span', 'synaptik-etudes-caption', item.caption));
  figure.append(link, caption);
  return figure;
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
  section.setAttribute('aria-label', "Studies and sketches · " + title);
  const nav = studyElement('div', 'synaptik-etudes-index');
  nav.setAttribute('role', 'navigation');
  nav.setAttribute('aria-label', "Choose a study · " + title);
  const body = studyElement('div', 'synaptik-etudes-content');
  section.classList.toggle('synaptik-etudes--portrait', Boolean(portfolioStudySelections[videoId]?.portrait));
  const studies = document.createElement('div');
  studies.append(studyElement('h3', 'synaptik-etudes-heading', "Reference images"));

  const sketches = studyElement('div', 'synaptik-etudes-variations');
  sketches.id = id + '-variations';
  sketches.append(studyElement('h3', 'synaptik-etudes-heading', "Sketches and variations"));
  const sketchLinks = [];
  const referenceLinks = [];

  film.studies.forEach((sheet, index) => {
    const target = id + '-planche-' + (index + 1);
    const references = sheet.items.filter(item => item.kind === "Reference image");
    const drawings = sheet.items.filter(item => item.kind !== "Reference image");
    if (references.length) {
      referenceLinks.push(studyLink(target, sheet.title));
      studies.append(studySheet(sheet, references, target));
    }
    if (drawings.length) {
      const sketchId = references.length ? target + '-croquis' : target;
      const article = studySheet(sheet, drawings, sketchId);
      if (!references.length) {
        sketchLinks.push(studyLink(sketchId, sheet.title));
      }
      sketches.append(article);
    }
  });

  nav.append(studyLink(sketches.id, "Sketches and variations"), ...sketchLinks, ...referenceLinks);
  film.variations.forEach((sheet, index) => {
    const article = studySheet(sheet, sheet.items, sketches.id + '-' + (index + 1));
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
  const linkLabel = "View the director’s notebook";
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
  const response = await fetch('/en/planches.json?v=1');
  if (!response.ok) throw new Error("Production sketches unavailable");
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
