// Small DOM helpers shared by the side panels.
import { el } from './ui.js';
import { THEME } from './theme.js';
import { drawPlaneSymbol } from './drawing.js';
import { planeSpriteNames, spritePreview } from './sprites.js';
import { CITY } from './sim/geo.js';
import { int } from './sim/format.js';

export function row(label, value, cls) {
  return el('div', { class: `row ${cls ?? ''}` }, el('span', {}, label), el('b', {}, value));
}

export const exactPrice = (amount) => int(amount === 0 ? 0 : amount) + ' €';

export const routeName = (r) => `${CITY[r.a].name} – ${CITY[r.b].name}`;

export function planePreview(type, size, sprite = planeSpriteNames[type], color = THEME.color.gate) {
  return spritePreview(sprite, size, (ctx, center) => {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(-Math.PI / 2);
    drawPlaneSymbol(ctx, center / 2, color, 3);
    ctx.restore();
  });
}

export function signed(value, format) {
  return (value > 0 ? '+' : '') + format(value);
}

// Open "Details" sections survive the rebuild of a panel.
export const openDetails = new Set();

export function details(id, label, ...content) {
  const node = el('details', { class: 'more', open: openDetails.has(id) ? '' : null }, el('summary', {}, label), ...content);
  node.addEventListener('toggle', () => { if (node.open) openDetails.add(id); else openDetails.delete(id); });
  return node;
}

/** Up to three key numbers of a panel, side by side: [label, value, tone?]. Everything else waits behind a tap. */
export function keyNumbers(...items) {
  return el('div', { class: 'key-numbers' }, ...items.filter(Boolean).map(([label, value, tone]) =>
    el('div', { class: 'key-number ' + (tone ?? '') }, el('b', {}, value), el('small', {}, label))));
}

/** Money with a real minus sign and a plus for gains: "+12.300 €", "−4.000 €". */
export const euro = n => (n > 0 ? '+' : n < 0 ? '−' : '') + exactPrice(Math.abs(n));
