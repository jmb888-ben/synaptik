const themeKey = 'synaptik-theme';
const root = document.documentElement;
const themeSelect = document.querySelector('#site-theme');
const systemScheme = window.matchMedia('(prefers-color-scheme: dark)');
const browserColor = document.querySelector('meta[name="theme-color"]');

function readPreference() {
  try {
    const saved = localStorage.getItem(themeKey);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* The system setting works even when browser storage is disabled. */ }
  return 'system';
}

const previewTone = root.dataset.previewTone;
let preference = previewTone ? 'dark' : readPreference();

function applyTheme() {
  const target = preference === 'system' ? (systemScheme.matches ? 'dark' : 'light') : preference;
  const resolved = target;
  const previous = root.dataset.theme;
  root.dataset.themePreference = preference;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  if (browserColor) browserColor.content = resolved === 'dark' ? (previewTone === 'cinema' ? '#08090a' : '#101417') : '#eef0f2';
  themeSelect.value = preference;
  themeSelect.title = preference === 'system' ? 'Suivre le thème de votre appareil' : `Thème ${preference === 'dark' ? 'sombre' : 'blanc'}`;
  if (resolved !== previous) window.dispatchEvent(new CustomEvent('synaptik-theme-change', { detail: { theme: resolved } }));
}

themeSelect.addEventListener('change', () => {
  preference = ['light', 'dark'].includes(themeSelect.value) ? themeSelect.value : 'system';
  try {
    if (previewTone) { applyTheme(); return; }
    if (preference === 'system') localStorage.removeItem(themeKey);
    else localStorage.setItem(themeKey, preference);
  } catch { /* Keep the selection for the current page if storage is unavailable. */ }
  applyTheme();
});

systemScheme.addEventListener('change', () => {
  if (preference === 'system') applyTheme();
});

window.addEventListener('storage', event => {
  if (!previewTone && (event.key === themeKey || event.key === null)) {
    preference = readPreference();
    applyTheme();
  }
});

window.addEventListener('synaptik-intro-exit', applyTheme);
window.addEventListener('pageshow', applyTheme);
applyTheme();

if (previewTone) {
  for (const link of document.querySelectorAll('a[href]')) {
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname || !url.pathname.endsWith('/')) continue;
    url.searchParams.set('noir', previewTone);
    link.href = url.href;
  }
}
