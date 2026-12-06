// Daily order panel: uses the same modal elements and buttons as the other menu screens.
// ART J3: the order is a telegram – paper, typewriter lines with „STOP“, a red date stamp at the top right,
// the modifiers as brass medallions in one row. Only the window; the map keeps its own light.
import { t, LOCALE } from './i18n.js';
import { CONFIG } from './config.js';
import { encodeResult } from './sim/daily.js';

/** „06 DEZ“ from „2026-12-06“ (UTC, the order's day). */
export function stampDate(date) {
  const d = new Date(`${date}T00:00:00Z`);
  const fmt = (o) => new Intl.DateTimeFormat(LOCALE, { timeZone: 'UTC', ...o }).format(d);
  return { day: fmt({ day: '2-digit' }).replace('.', ''), month: fmt({ month: 'short' }).replace('.', '').toUpperCase() };
}

/**
 * model: { order, remaining, streak, result, running, points? { win, max, factor } }.
 * medal(id): optional node with the icon of a modifier (ui.js); without it the medallion shows the config sign.
 */
export function dailyPanel(el, model, onStart, onBack, onCopy, medal = null) {
  const { order, remaining, streak, result, running, points } = model;
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const map = CONFIG.maps[order.mapId].name;
  const level = CONFIG.difficulty.levels[order.difficulty].name;
  const today = result && result.date === order.date ? result : null;
  const info = result ? t('Letztes Ergebnis: Welle {wave} · {points} Punkte · {stars} Sterne', result) : t('Noch kein Tagesergebnis');
  const stamp = stampDate(order.date);
  const fact = (n) => new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }).format(n);
  const num = (n) => new Intl.NumberFormat(LOCALE).format(n);
  const telegram = el('div', { class: 'telegram' },
    el('div', { class: 'tg-stamp', 'aria-label': order.date }, el('b', {}, stamp.day), el('span', {}, stamp.month)),
    el('h2', { class: 'tg-head' }, t('Tagesbefehl')),
    el('p', { class: 'tg-kind' }, t('Telegramm an alle Fronten')),
    el('p', { class: 'tg-line' }, t('Karte {map} · {level} · STOP', { map, level })),
    el('p', { class: 'tg-line' }, t('Für alle gleich · STOP')),
    el('div', { class: 'tg-medals' }, ...order.modifiers.map((id) => el('div', { class: 'tg-medal' },
      el('span', { class: 'medal' }, medal ? medal(id) : CONFIG.modifiers[id].icon),
      el('span', { class: 'medal-name' }, CONFIG.modifiers[id].name),
      el('span', { class: 'medal-score' }, `×${fact(CONFIG.modifiers[id].score)}`)))),
    // SLC-003: what a try brings – a victory with 1 life up to all lives, already with the factor.
    points ? el('p', { class: 'tg-line tg-points' }, t('Sieg bringt {a}–{b} Punkte · STOP', { a: num(points.win), b: num(points.max) })) : '',
    today ? el('p', { class: 'tg-line tg-today' }, t('Dein Bestes heute: {points} Punkte', today)) : '',
    el('p', { class: 'tg-foot', 'data-daily-clock': '' }, t('Neuer Befehl in {h} Std. {m} Min. · Serie: {n} Tage', { h: hours, m: minutes, n: streak })),
    today ? '' : el('p', { class: 'tg-foot' }, info));
  const nodes = [
    telegram,
    el('button', { class: 'btn wide primary', onclick: onStart }, t('Tagesbefehl starten')),
  ];
  if (running) nodes.splice(1, 0, el('p', { class: 'warn-line' }, t('Dein laufender Spielstand wird ersetzt.')));
  if (result) nodes.push(el('button', { class: 'btn wide', onclick: () => onCopy(result, encodeResult(result)) }, t('Ergebnis kopieren')));
  nodes.push(el('button', { class: 'btn wide', onclick: onBack }, t('Zurück')));
  return nodes;
}
