(() => {
  const rail = document.querySelector('#catalogue-films');
  if (!rail) return;
  const cards = [...rail.querySelectorAll(':scope > .syn-project-card')];
  if (!cards.length) return;
  const en = document.documentElement.lang === 'en';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const stage = document.createElement('div');
  stage.className = 'photo-stage';
  rail.before(stage); stage.append(rail); rail.classList.add('photo-row-rail');
  const backdrop = document.createElement('div');
  backdrop.className = 'photo-backdrop'; backdrop.setAttribute('aria-hidden','true');
  stage.prepend(backdrop);
  const view = document.createElement('div');
  view.className = 'photo-stage-view'; view.hidden = true;
  view.innerHTML = '<button type="button" class="photo-stage-back"></button><div class="photo-stage-title"><h2></h2><a></a></div>';
  stage.append(view);
  const back = view.querySelector('button'), title = view.querySelector('h2'), link = view.querySelector('a');
  back.textContent = en ? 'All films' : 'Tous les films';
  link.textContent = en ? 'Explore project ↗' : 'Découvrir le projet ↗';
  const images = cards.map(card => {
    const im = document.createElement('img');
    im.src = card.querySelector('.syn-project-thumb img').currentSrc || card.querySelector('.syn-project-thumb img').src;
    im.alt = ''; backdrop.append(im); return im;
  });
  const controls = document.createElement('div');
  controls.className = 'photo-row-controls';
  controls.innerHTML = '<button type="button">←</button><button type="button">→</button>';
  stage.after(controls);
  const [prev,next] = controls.querySelectorAll('button');
  prev.setAttribute('aria-label',en?'Previous films':'Films précédents');
  next.setAttribute('aria-label',en?'Next films':'Films suivants');
  let selected = null, timer, motion, frame = 0, lastWidth = 0;
  const visible = () => cards.filter(c => !c.hidden);
  function close(focus = false) {
    clearTimeout(timer); motion?.cancel();
    const old = selected; selected = null;
    stage.classList.remove('is-expanded'); view.hidden = true; controls.hidden = false;
    cards.forEach(c => c.classList.remove('is-selected'));
    images.forEach(i => i.classList.remove('is-current'));
    if (old && !old.hidden) {
      rail.scrollTo({left:old.offsetLeft - rail.offsetLeft - (rail.clientWidth-old.clientWidth)/2,behavior:'instant'});
      if (focus) old.focus({preventScroll:true});
    }
    schedule();
  }
  function show(card) {
    if (!card || card.hidden || card === selected) return;
    const first = !selected, from = card.getBoundingClientRect(), box = stage.getBoundingClientRect();
    motion?.cancel(); selected = card;
    cards.forEach(c => c.classList.toggle('is-selected', c === card));
    images.forEach((im,i) => im.classList.toggle('is-current', cards[i] === card));
    title.textContent = card.querySelector('.syn-project-name').textContent.replace(/↗/g,'').trim();
    link.href = card.href;
    view.hidden = false; stage.classList.add('is-expanded'); controls.hidden = true;
    rail.scrollLeft = Math.max(0,card.offsetLeft - rail.offsetLeft - (rail.clientWidth-card.clientWidth)/2);
    if (!reduced.matches && view.animate) {
      const inset = 'inset('+Math.max(0,from.top-box.top)+'px '+Math.max(0,box.right-from.right)+'px '+Math.max(0,box.bottom-from.bottom)+'px '+Math.max(0,from.left-box.left)+'px)';
      motion = view.animate(first ? [{clipPath:inset,opacity:.8},{clipPath:'inset(0)',opacity:1}] : [{opacity:.45},{opacity:1}],
        {duration:first?480:240,easing:'cubic-bezier(.23,1,.32,1)'});
    }
    schedule();
  }
  cards.forEach(card => {
    card.addEventListener('pointerenter', e => {
      if (stage.closest('#videos') || !fine.matches || e.pointerType !== 'mouse') return;
      clearTimeout(timer); timer = setTimeout(() => show(card),180);
    });
    card.addEventListener('pointerleave', () => clearTimeout(timer));
    card.addEventListener('click', e => {
      if (stage.closest('#videos')) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || selected === card) return;
      e.preventDefault(); show(card);
      if (e.detail === 0) link.focus({preventScroll:true});
    });
  });
  back.addEventListener('click', () => close(true));
  stage.addEventListener('keydown', e => {
    if (stage.closest('#videos') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const list = visible(), index = list.indexOf(document.activeElement);
      if (index >= 0) {
        e.preventDefault();
        const nextCard = list[Math.max(0, Math.min(list.length - 1, index + (e.key === 'ArrowRight' ? 1 : -1)))];
        nextCard.focus({preventScroll:true});
        rail.scrollTo({left:nextCard.offsetLeft - rail.offsetLeft,behavior:reduced.matches?'instant':'smooth'});
        return;
      }
    }
    if (e.key === 'Escape' && selected) {e.preventDefault();close(true)}
    if (selected && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault(); const list=visible(), i=list.indexOf(selected);
      show(list[(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length]);
    }
  });
  function scroll(direction) {
    const home = !!stage.closest('#videos');
    const card = visible()[0];
    const step = home && card ? card.getBoundingClientRect().width + (parseFloat(getComputedStyle(rail).columnGap) || 0) : rail.clientWidth*.7;
    rail.scrollBy({left:direction*step,behavior:reduced.matches?'instant':'smooth'});
  }
  prev.onclick=()=>scroll(-1); next.onclick=()=>scroll(1);
  function update() {
    frame=0; const rect=rail.getBoundingClientRect();
    prev.disabled=rail.scrollLeft<=1;
    next.disabled=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-1;
    const home = !!stage.closest('#videos');
    const stageRect = home ? stage.getBoundingClientRect() : null;
    const y = home && !reduced.matches && !selected
      ? Math.max(-12, Math.min(12, (window.innerHeight / 2 - stageRect.top - stageRect.height / 2) * .035)) : 0;
    stage.style.setProperty('--photo-y', y.toFixed(2) + 'px');
    for (const card of visible()) {
      const r=card.getBoundingClientRect();
      const shift=Math.max(-1,Math.min(1,(rect.left+rect.width/2-r.left-r.width/2)/Math.max(1,rect.width/2)));
      card.querySelector('img').style.setProperty('--photo-shift',reduced.matches||selected?'0px':(shift*r.width*.055).toFixed(2)+'px');
    }
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(update)}
  if (stage.closest('#videos')) {
    let hoverFrame = 0, hoverTarget = null;
    function stopHoverScroll() {
      if (hoverFrame) cancelAnimationFrame(hoverFrame);
      hoverFrame = 0;
      hoverTarget = null;
      rail.classList.remove('is-pointer-scrolling');
    }
    function followPointer() {
      hoverFrame = 0;
      if (hoverTarget === null) return;
      const distance = hoverTarget - rail.scrollLeft;
      rail.scrollLeft += distance * .12;
      if (Math.abs(distance) > .5) hoverFrame = requestAnimationFrame(followPointer);
    }
    rail.addEventListener('pointermove', event => {
      if (!fine.matches || reduced.matches || event.pointerType !== 'mouse' || event.buttons) return;
      const bounds = rail.getBoundingClientRect();
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 1) return;
      const fraction = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
      rail.classList.add('is-pointer-scrolling');
      hoverTarget = fraction * max;
      if (!hoverFrame) hoverFrame = requestAnimationFrame(followPointer);
    }, {passive:true});
    rail.addEventListener('pointerleave', stopHoverScroll);
    rail.addEventListener('pointerdown', stopHoverScroll);
    rail.addEventListener('wheel', stopHoverScroll, {passive:true});
    window.addEventListener('synaptik-category-change', stopHoverScroll);
    reduced.addEventListener('change', stopHoverScroll);
    let wheelTimer;
    rail.addEventListener('wheel', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? rail.clientWidth : 1;
      const delta = event.deltaY * unit;
      const max = rail.scrollWidth - rail.clientWidth;
      if (!delta || max <= 1 || (delta < 0 && rail.scrollLeft <= 1) || (delta > 0 && rail.scrollLeft >= max - 1)) return;
      if (!event.cancelable) return;
      event.preventDefault();
      rail.classList.add('is-wheel-scrolling');
      rail.scrollLeft = Math.max(0, Math.min(max, rail.scrollLeft + delta));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => rail.classList.remove('is-wheel-scrolling'), 180);
    }, {passive:false});
  }
  rail.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  if (stage.closest('#videos')) window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('synaptik-category-change',()=>{close();rail.scrollLeft=0;schedule()});
  new MutationObserver(schedule).observe(rail,{subtree:true,attributes:true,attributeFilter:['hidden']});
  reduced.addEventListener('change',()=>{motion?.cancel();schedule()});
  schedule();
})();
