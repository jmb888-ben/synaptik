/* Enhance the home selection without replacing any site sections. */
(() => {
  const heading = document.querySelector('#videos .final-section-title span');
  if (heading) heading.textContent = document.documentElement.lang === 'en' ? 'Creations' : 'Créations';
  const feed = document.querySelector('#videos #vfeed');
  if (!feed || document.querySelector('#catalogue-films')) return;
  const items = [...feed.querySelectorAll(':scope > .vitem')];
  const rail = document.createElement('div');
  rail.id = 'catalogue-films';
  rail.setAttribute('aria-label', document.documentElement.lang === 'en' ? 'Film gallery' : 'Galerie des films');
  const pairs = [];
  for (const item of items) {
    const title = item.querySelector('.vitem-title');
    const poster = item.querySelector('.vposter');
    if (!title?.href || !poster) continue;
    const card = document.createElement('a');
    card.className = 'syn-project-card';
    card.href = title.href;
    card.dataset.category = item.dataset.category || '';
    card.hidden = item.hidden;
    const thumb = document.createElement('div');
    thumb.className = 'syn-project-thumb';
    const img = poster.cloneNode();
    img.loading = 'eager';
    thumb.append(img);
    const name = document.createElement('span');
    name.className = 'syn-project-name';
    name.textContent = title.textContent.trim();
    card.append(thumb, name);
    rail.append(card);
    pairs.push([item,card]);
  }
  if (!pairs.length) return;
  const latest = document.querySelector('#dernier-film');
  const latestPoster = latest?.querySelector('.vposter');
  const latestLink = latest?.querySelector('.syn-film-more');
  const latestTitle = latest?.querySelector('.vitem-title');
  let latestCard;
  if (latestPoster && latestLink && latestTitle) {
    latestCard = document.createElement('a');
    latestCard.className = 'syn-project-card';
    latestCard.href = latestLink.href;
    latestCard.dataset.category = 'clips';
    const thumb = document.createElement('div');
    thumb.className = 'syn-project-thumb';
    const img = latestPoster.cloneNode();
    img.loading = 'eager';
    thumb.append(img);
    const name = document.createElement('span');
    name.className = 'syn-project-name';
    name.textContent = latestTitle.textContent.trim();
    latestCard.append(thumb, name);
    rail.insertBefore(latestCard, rail.children[3] || null);
  }
  feed.before(rail);
  function sync() {
    for (const [item,card] of pairs) card.hidden = item.hidden;
    if (latestCard) {
      const active = document.querySelector('#videos .film-toolbar [aria-pressed="true"]');
      latestCard.hidden = !!active && active.dataset.filter !== 'all' && active.dataset.filter !== 'clips';
    }
  }
  const toolbar = document.querySelector('#videos .film-toolbar .filters');
  if (toolbar) {
    const buttons = [...toolbar.querySelectorAll('.filter')];
    for (const button of buttons) {
      if (!button.dataset.filter && button.href) {
        button.dataset.filter = new URL(button.href).searchParams.get('categorie') || 'all';
      }
    }
    toolbar.addEventListener('click', event => {
      const button = event.target.closest('.filter');
      if (!button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const category = button.dataset.filter || 'all';
      items.forEach(item => { item.hidden = category !== 'all' && item.dataset.category !== category; });
      buttons.forEach(b => {
        b.setAttribute('aria-pressed', String(b === button));
        b.classList.toggle('is-active', b === button);
      });
      sync();
      window.dispatchEvent(new Event('synaptik-category-change'));
    }, true);
  }
  new MutationObserver(sync).observe(feed, {subtree:true, attributes:true, attributeFilter:['hidden']});
})();
