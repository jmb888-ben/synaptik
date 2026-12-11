const menu = document.querySelector('#navigation');
let pressed;
function release() {
  pressed?.classList.remove('is-pressed');
  pressed = null;
}
menu.addEventListener('pointerdown', event => {
  release();
  if (event.pointerType === 'touch') {
    pressed = event.target.closest('a.filter');
    pressed?.classList.add('is-pressed');
  }
});
for (const type of ['pointerup', 'pointercancel', 'blur', 'pagehide']) {
  window.addEventListener(type, release);
}
