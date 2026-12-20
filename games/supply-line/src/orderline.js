// Wellen-Aufträge (Gesellschafter 20.12.): the order of the next / running wave as one HUD line – what to do, a bar
// with the progress, the reward. Words and DOM only; the rule is sim/orders.js.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { orderProgress, hqStock } from './sim/orders.js';

/** „Lagere 40 Bolzen im HQ“ – what order o asks for, one short line. */
export function orderText(o) {
  if (o.kind === 'stock') return t('Lagere {n} {good} im HQ', { n: o.need, good: CONFIG.goods[o.good].name });
  if (o.kind === 'kills') return t('{tower}: besiege {n} Gegner', { tower: CONFIG.buildings[o.tower].name, n: o.need });
  if (o.kind === 'fed') return t('Kein Turm steht leer');
  return t('Halte die Welle ohne Verlust');
}

/** „+20 Gold“ / „+11 FP“. */
export function rewardText(r) {
  return r.fp ? t('+{n} FP', { n: r.fp }) : t('+{n} Gold', { n: r.gold });
}

/**
 * Pure: the line for the HUD, or null without an order. { key, text, pay, share (0–1), state ('wait' before its wave,
 * 'open', 'done', 'failed'), count („8/15“ for a counting order in its wave; the store of a stock order also before
 * the wave, else '') }.
 */
export function orderModel(state) {
  const o = state.order;
  if (!o || state.phase === 'won' || state.phase === 'lost') return null;
  const live = state.phase === 'wave' && o.wave === state.wave;
  const got = o.kind === 'stock' && !o.done ? Math.min(o.need, hqStock(state, o.good)) : o.got;
  const p = orderProgress(o, got);
  const st = !live && p.state === 'open' ? 'wait' : p.state;
  const count = o.need > 0 && st !== 'failed' && (live || o.kind === 'stock') ? `${got}/${o.need}` : '';
  return { key: `${o.wave}|${o.kind}|${st}|${count}`, text: orderText(o), pay: rewardText(o.reward), share: st === 'wait' && o.need === 0 ? 0 : p.share, state: st, count };
}

export function createOrderLine(root) {
  const text = el('span', { class: 'ol-text' });
  const fill = el('i', {});
  const count = el('b', { class: 'ol-count' });
  const pay = el('em', { class: 'ol-pay' });
  const line = el('div', { class: 'order-line hidden', role: 'status' }, el('span', { class: 'ol-tag' }, t('Auftrag')), text,
    el('span', { class: 'ol-bar' }, fill), count, pay);
  root.append(line);
  let key = '';
  return {
    /** m: orderModel(state). Writes the DOM only when the line changed. */
    set(m) {
      const k = m?.key ?? '';
      if (k === key) return;
      key = k;
      line.classList.toggle('hidden', !m);
      if (!m) return;
      line.className = `order-line ${m.state}${m.state === 'wait' && !m.count ? ' nobar' : ''}`; // lean: no empty bar before the wave
      text.textContent = m.text;
      count.textContent = m.state === 'done' ? '✓' : m.state === 'failed' ? t('verfehlt') : m.count;
      pay.textContent = m.pay;
      fill.style.transform = `scaleX(${m.share})`;
    },
  };
}
