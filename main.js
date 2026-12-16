import '/syn-player.js?v=8';
import './menu-press.js?v=137';
import './theme.js?v=164';
const menuCloseLabel = document.documentElement.lang === 'en' ? 'Close' : 'Fermer';
import { triggerWater, setWaterPaused } from './water.js?v=140';

const navigation = document.querySelector('#navigation');
const menuToggle = document.querySelector('.menu-toggle');
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.textContent = open ? menuCloseLabel : 'Menu';
  navigation.classList.toggle('is-open', open);
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navigation.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.textContent = 'Menu';
}));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('is-open')) {
    navigation.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.textContent = 'Menu';
    menuToggle.focus();
  }
});

const cards = [...document.querySelectorAll('#vfeed > .vitem')];
const filters = [...document.querySelectorAll('.filter[data-filter]')];
const indexLinks = [...document.querySelectorAll('.film-index a')];
const count = document.querySelector('.film-count');

function filterFilms(filter) {
  cards.forEach(card => {
    card.hidden = filter !== 'all' && card.dataset.category !== filter;
  });
  indexLinks.forEach(link => {
    link.parentElement.hidden = document.getElementById(link.hash.slice(1)).hidden;
  });
  filters.forEach(button => {
    const active = button.dataset.filter === filter;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const n = cards.filter(card => !card.hidden).length;
  count.textContent = n + (n === 1 ? ' film' : ' films');
}
filters.forEach(button => button.addEventListener('click', () => {
  const category = button.dataset.filter;
  filterFilms(category);
  const target = new URL(location.href);
  if (category === 'all') target.searchParams.delete('categorie');
  else target.searchParams.set('categorie', category);
  try { history.replaceState(history.state, '', target); } catch { /* Local file preview. */ }
  window.dispatchEvent(new Event('synaptik-category-change'));
}));
const requestedFilter = new URLSearchParams(location.search).get('categorie');
filterFilms(filters.some(button => button.dataset.filter === requestedFilter) ? requestedFilter : 'all');

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const rippleButton = document.querySelector('#ripple-trigger');
function syncMotion() {
  setWaterPaused(reduceMotion.matches);
  document.documentElement.classList.toggle('motion-paused', reduceMotion.matches);
  rippleButton.hidden = reduceMotion.matches;
}
reduceMotion.addEventListener('change', syncMotion);
rippleButton.addEventListener('click', () => triggerWater());
syncMotion();

function updateNavigation() {
  navigation.querySelectorAll('a').forEach(link => {
    const current = link.hash === location.hash;
    link.classList.toggle('is-active', current);
    if (current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', updateNavigation);
updateNavigation();
