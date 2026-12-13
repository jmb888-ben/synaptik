import './menu-press.js?v=137';
import { prepareFilmReveal } from './film-reveal.js?v=104';
import './theme.js?v=164';
const menuCloseLabel = document.documentElement.lang === 'en' ? 'Close' : 'Fermer';
import { triggerWater, setWaterPaused } from './water.js?v=139';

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

const selectionTitle = document.querySelector('#selected-films-title span');
const selectionFilters = document.querySelector('#videos .film-toolbar .filters');
if (selectionTitle && selectionFilters) {
  new ResizeObserver(() => {
    selectionFilters.style.width = selectionTitle.getBoundingClientRect().width + 'px';
  }).observe(selectionTitle);
}

const cards = [...document.querySelectorAll('#vfeed > .vitem')];
const filters = [...document.querySelectorAll('.filter[data-filter]')];
const indexLinks = [...document.querySelectorAll('.film-index a')];
const count = document.querySelector('.film-count');
let currentPlayer;

function stopPlayer() {
  if (!currentPlayer) return;
  const { frame, link } = currentPlayer;
  currentPlayer.cancelReveal();
  frame.remove();
  link.hidden = false;
  currentPlayer = null;
}

// Size the reel to Vimeo's actual video track so the full image and controls stay visible.
const reel = document.querySelector('#reel .vwrap');
if (reel) {
  window.addEventListener('message', event => {
    const frame = reel.querySelector('iframe');
    if (!frame || event.origin !== 'https://player.vimeo.com' || event.source !== frame.contentWindow) return;
    let message = event.data;
    if (typeof message === 'string') {
      try { message = JSON.parse(message); } catch { return; }
    }
    if (message?.event === 'ready') {
      for (const method of ['getVideoWidth', 'getVideoHeight']) {
        frame.contentWindow.postMessage({ method }, event.origin);
      }
    }
    if (!Number.isFinite(message?.value) || message.value <= 0) return;
    if (message.method === 'getVideoWidth') frame.dataset.width = message.value;
    if (message.method === 'getVideoHeight') frame.dataset.height = message.value;
    if (frame.dataset.width && frame.dataset.height) {
      reel.style.setProperty('--reel-track', Number(frame.dataset.width) / Number(frame.dataset.height));
    }
  });
}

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
  if (currentPlayer?.frame.closest('[hidden]')) stopPlayer();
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

document.querySelectorAll('[data-play]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    stopPlayer();
    const frame = document.createElement('iframe');
    frame.title = link.getAttribute('aria-label');
    frame.src = 'https://player.vimeo.com/video/' + link.dataset.play
      + '?autoplay=1&muted=0&playsinline=1&title=0&byline=0&portrait=0&dnt=1';
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    if (link.parentElement === reel) {
      frame.addEventListener('load', () => {
        for (const method of ['getVideoWidth', 'getVideoHeight']) {
          frame.contentWindow.postMessage({ method }, 'https://player.vimeo.com');
        }
      }, { once: true });
    }
    const cancelReveal = prepareFilmReveal(frame);
    link.parentElement.append(frame);
    link.hidden = true;
    frame.focus({ preventScroll: true });
    currentPlayer = { frame, link, cancelReveal };
  });
});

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
