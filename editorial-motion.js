const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const easeOut = 'cubic-bezier(.23, 1, .32, 1)';
const moves = new WeakMap();

export function reflowFilmCards(cards, filter) {
  if (reducedMotion.matches) return filter();

  const before = new Map(cards.filter(card => !card.hidden)
    .map(card => [card, card.getBoundingClientRect()]));
  cards.forEach(card => moves.get(card)?.cancel());
  filter();

  const shifts = cards.filter(card => !card.hidden && before.has(card)).map(card => {
    const start = before.get(card);
    const end = card.getBoundingClientRect();
    return { card, x: start.left - end.left, y: start.top - end.top };
  });

  for (const { card, x, y } of shifts) {
    if (x || y) {
      moves.set(card, card.animate(
        [{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }],
        { duration: 220, easing: easeOut }
      ));
    }
  }
}
