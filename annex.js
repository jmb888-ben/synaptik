import '/syn-player.js?v=1';
import './menu-press.js';
import { prepareFilmReveal } from './film-reveal.js?v=104';
import './workflow-prices.js?v=164';
import './theme.js?v=164';
const menuCloseLabel = document.documentElement.lang === 'en' ? 'Close' : 'Fermer';
import { reflowFilmCards } from './editorial-motion.js?v=2';

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function toggleMenu(open) {
  nav.classList.toggle('is-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? menuCloseLabel : 'Menu';
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    toggleMenu(false);
    menu.focus();
  }
});

for (const toolbar of document.querySelectorAll('[data-filter-target]')) {
  const cards = [...document.querySelectorAll(toolbar.dataset.filterTarget)];
  const isCatalogue = toolbar.dataset.filterTarget.startsWith('#catalogue-films');
  const categories = new Set([...toolbar.querySelectorAll('[data-filter]')].map(button => button.dataset.filter));
  function filter(category) {
    for (const card of cards) card.hidden = category !== 'all' && card.dataset.category !== category;
    for (const button of toolbar.querySelectorAll('.filter')) {
      const active = button.dataset.filter === category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    const count = cards.filter(card => !card.hidden).length;
    toolbar.querySelector('.film-count').textContent = count + (count > 1 ? ' films' : ' film');
  }
  toolbar.addEventListener('click', event => {
    const button = event.target.closest('[data-filter]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const apply = () => filter(button.dataset.filter);
    if (isCatalogue) {
      reflowFilmCards(cards, apply);
      const url = new URL(location.href);
      if (button.dataset.filter === 'all') url.searchParams.delete('categorie');
      else url.searchParams.set('categorie', button.dataset.filter);
      try { history.replaceState(history.state, '', url); } catch { /* Local file preview. */ }
      window.dispatchEvent(new Event('synaptik-category-change'));
    } else apply();
  });
  const requested = isCatalogue ? new URLSearchParams(location.search).get('categorie') : null;
  filter(categories.has(requested) ? requested : 'all');
}

for (const player of document.querySelectorAll('.film-player')) {
  player.querySelector('button').addEventListener('click', () => {
    const frame = document.createElement('iframe');
    frame.title = player.dataset.title;
    frame.src = 'https://player.vimeo.com/video/' + player.dataset.videoId + '?autoplay=1&dnt=1';
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    prepareFilmReveal(frame);
    player.append(frame);
    player.classList.add('is-playing');
    frame.focus();
  }, { once: true });
}
