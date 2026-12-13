// Ticket price panel: price curve, rival card and the price choice.
import { CONFIG } from './config.js';
import { el } from './ui.js';
import { THEME } from './theme.js';
import { rivalPlaneSpriteName } from './sprites.js';
import { CITY, distanceKm } from './sim/geo.js';
import { money, int, days, span } from './sim/format.js';
import { priceForecast, rivalChoice } from './sim/route-forecast.js';
import { dearerPercent, rivalDaysLeft, rivalOnRoute, rivalPrice } from './sim/competition.js';
import { fare } from './sim/flights.js';
import { row, exactPrice, routeName, planePreview, signed } from './panel-kit.js';

const P = CONFIG.pricing;

function drawPriceCurve(canvas, estimates, selected) {
  const ctx = canvas.getContext('2d');
  const width = canvas.width / 2;
  const height = canvas.height / 2;
  const color = THEME.color;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const baseline = height - 24;
  const minPrice = estimates[0].price;
  const priceRange = Math.max(1, estimates.at(-1).price - minPrice);
  const queue = estimates.some(({ queued }) => queued > 0);
  const values = estimates.flatMap(({ profit, todayProfit }) => queue ? [profit, todayProfit] : [profit]);
  const low = Math.min(0, ...values);
  const span = Math.max(1, ...values) - low;
  const x = estimate => 34 + (estimate.price - minPrice) / priceRange * (width - 68);
  const y = value => baseline - (value - low) / span * (baseline - 25);
  const points = estimates.map(estimate => ({ x: x(estimate), y: y(estimate.profit), estimate }));
  ctx.lineWidth = 1;
  ctx.strokeStyle = color.panelLine;
  ctx.beginPath();
  ctx.moveTo(10, baseline);
  ctx.lineTo(width - 10, baseline);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = color.accent;
  if (queue) {
    // Today with the waiting passengers: dashed, above the ordinary day.
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (const estimate of estimates) ctx.lineTo(x(estimate), y(estimate.todayProfit));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.beginPath();
  for (const point of points) ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.font = '600 12px ' + THEME.font;
  ctx.textAlign = 'center';
  for (const { x: px, y: py, estimate } of points) {
    ctx.beginPath();
    ctx.arc(px, py, estimate === selected ? 5 : 3, 0, Math.PI * 2);
    ctx.fillStyle = color.accent;
    ctx.fill();
    ctx.fillStyle = color.ink;
    if (estimate === selected) ctx.fillText(money(estimate.profit), Math.max(44, Math.min(width - 44, px)), py - 10);
    ctx.fillText(exactPrice(estimate.ticket), px, height - 5);
  }
}

/** Rival on this route: both tickets, what it costs you, and the counter (stay not dearer for `beatDays`). */
export function rivalCard(state, route, { diverted = null, weeks = null } = {}) {
  const C = CONFIG.competition;
  const theirs = rivalPrice(route.a, route.b);
  const dearer = dearerPercent(state, route.a, route.b, route.price);
  const left = weeks === null ? rivalDaysLeft(state) : C.beatDays;
  const effect = weeks !== null ? `Startet in ${days(weeks, true)}. Je 1 % teurer bucht 1 % deiner Reisenden bei ${C.name}.`
    : dearer === 0 ? 'Du bist nicht teurer: Niemand wechselt.'
      : `Du bist ${dearer} % teurer: ${diverted === null ? Math.min(dearer, C.maxShare * 100) + ' %' : int(diverted)} deiner Reisenden pro Tag buchen bei ${C.name}.`;
  const counter = dearer > 0 || weeks !== null
    ? `Gegenmittel: Ticket ${exactPrice(theirs)} oder weniger. Nach ${days(C.beatDays, true)} gibt ${C.name} auf.`
    : `Noch ${days(left)} nicht teurer, dann gibt ${C.name} auf.`;
  return el('div', { class: 'rival-card' },
    el('div', { class: 'rival-card-heading' },
      planePreview(C.model, 84, rivalPlaneSpriteName, THEME.color.rival),
      el('div', { class: 'rival-tickets' },
        row(C.name, exactPrice(theirs)),
        row('Dein Ticket', exactPrice(fare(distanceKm(route.a, route.b), route.price, state.profile))))),
    el('small', {}, effect),
    el('div', { class: 'rival-beat', role: 'img', 'aria-label': `${C.beatDays - left} von ${C.beatDays} Tagen geschafft` },
      ...Array.from({ length: C.beatDays }, (_, i) => el('span', { class: i < C.beatDays - left ? 'done' : '' }))),
    el('small', {}, counter));
}

/** Match the rival or stay dearer: both profits per day side by side, the better one marked. */
function rivalChoiceCard(state, route) {
  const choice = rivalChoice(state, route);
  if (!choice) return null;
  const { match, stay } = choice;
  const C = CONFIG.competition;
  const option = (label, estimate, note) => el('div', { class: 'rival-option' + (!estimate.fullTerminals.length
    && estimate.profit >= Math.max(match.profit, stay.profit) ? ' best' : '') },
    el('span', {}, `${label} · ${exactPrice(estimate.ticket)}`),
    el('strong', {}, signed(estimate.profit, money) + ' pro Tag'),
    el('small', {}, note));
  return el('div', { class: 'rival-choice', role: 'group', 'aria-label': 'Gewinn pro Tag: mitgehen oder bleiben' },
    option('Mitgehen', match, `Nach ${days(C.beatDays, true)} gibt ${C.name} auf.`),
    option('Bleiben', stay, `${C.name} bleibt.`));
}

/** The choice the queue opens today: more seats for those without one, or a price that the waiting still fill. */
function queueHint(estimate, bestToday, best) {
  const dearer = bestToday.price > estimate.price;
  const later = bestToday === best ? '' : ` Danach bringt ${exactPrice(best.ticket)} mehr.`;
  if (estimate.unseated) return `${int(estimate.unseated)} Wartende finden heute keinen Sitz. Ein Flugzeug mehr nimmt sie mit`
    + (dearer ? `, oder ein Ticket für ${exactPrice(bestToday.ticket)} lässt ihnen Platz: heute bis ${money(bestToday.todayProfit)}.${later}` : '.');
  const all = `Alle ${int(estimate.waiting)} Wartenden fliegen heute mit.`;
  return dearer && !bestToday.unseated
    ? `${all} Bei ${exactPrice(bestToday.ticket)} füllen sie die Sitze auch: heute bis ${money(bestToday.todayProfit)}.${later}`
    : `${all} Ab morgen gilt der normale Tag.`;
}

export function pricePanel(state, route, { apply, close }) {
  const rival = rivalOnRoute(state, route.a, route.b);
  const estimates = priceForecast(state, route);
  const current = estimates.find(estimate => estimate.price === route.price);
  const best = estimates.reduce((top, estimate) => estimate.profit > top.profit ? estimate : top);
  const bestToday = estimates.reduce((top, estimate) => estimate.todayProfit > top.todayProfit ? estimate : top);
  const canvas = el('canvas', { class: 'price-curve', width: 840, height: 220, role: 'img',
    'aria-label': 'Gewinn pro Tag je Ticketpreis. ' + estimates.map(({ ticket, profit }) =>
      money(profit) + ' bei ' + exactPrice(ticket)).join('. ') });
  const metrics = el('div', { class: 'price-metrics', 'aria-live': 'polite' });
  const priceText = el('strong', { class: 'price-choice' });
  const slider = el('input', { id: 'route-price-slider', type: 'range', min: 0, max: estimates.length - 1, step: 1,
    value: estimates.indexOf(current), oninput: () => refresh() });
  const compare = (before, after, format) => before === after ? format(after) : format(before) + ' → ' + format(after);

  function refresh() {
    const next = estimates[Number(slider.value)];
    priceText.textContent = exactPrice(next.ticket) + (next.price === P.normal ? ' · Normalpreis' : ` · ${signed(next.price - P.normal, int)} %`);
    slider.setAttribute('aria-valuetext', priceText.textContent);
    metrics.replaceChildren(...[
      row('Wollen fliegen', compare(current.demand, next.demand, int)),
      rival ? row('Buchungen an Konkurrenz', compare(current.diverted, next.diverted, int)) : null,
      row(`Fluggäste (${int(next.seats)} Sitze)`, compare(current.passengers, next.passengers, int)),
      row('Umsatz', compare(current.revenue, next.revenue, money)),
      row('Kosten', money(next.costs)),
      row('Gewinn pro Tag', compare(current.profit, next.profit, money), next.profit < 0 ? 'bad total' : 'good total'),
      rival ? el('p', { class: 'rival-hint' }, dearerPercent(state, route.a, route.b, next.price) === 0
        ? `Nicht teurer als ${CONFIG.competition.name}: Nach ${days(CONFIG.competition.beatDays, true)} gibt sie auf.`
        : `Teurer als ${CONFIG.competition.name}: Sie bleibt und nimmt dir Reisende.`) : null,
      next.queued ? row('Heute mit Wartenden', 'bis ' + money(next.todayProfit)) : null,
      next.waiting ? el('p', { class: next.unseated ? 'rival-hint' : 'muted' }, queueHint(next, bestToday, best)) : null,
      el('p', { class: 'muted' }, next === best ? 'An einem normalen Tag bringt dieser Preis mit deinen Flugzeugen den höchsten Gewinn.'
        : next.demand > next.seats ? 'An einem normalen Tag bleiben bei höherem Preis genug Reisende für alle Sitze.'
          : 'An einem normalen Tag kann ein niedrigerer Preis leere Sitze füllen.')].filter(Boolean));
    drawPriceCurve(canvas, estimates, next);
  }
  refresh();
  return [
    el('h2', {}, 'Ticketpreis · ' + routeName(route)),
    el('p', { class: 'muted' }, '10 % teurer: 10 % weniger Reisende. Die Kurve zeigt den Gewinn pro Tag.'),
    estimates.some(({ queued }) => queued > 0) ? el('p', { class: 'muted' }, `Gestrichelt: heute mit den ${int(current.waiting)} Wartenden. Sie zahlen nur einmal.`) : null,
    current.fullTerminals.length ? el('p', { class: 'rival-hint' },
      `${current.fullTerminals.length === 1 ? 'Terminal' : 'Terminals'} ${current.fullTerminals.map(id => CITY[id].name).join(' und ')} voll: Neue Reisende gehen verloren, der Gewinn kann niedriger sein.`)
      : null,
    rival ? rivalCard(state, route) : null,
    rivalChoiceCard(state, route),
    canvas,
    el('div', { class: 'price-control' }, el('label', { for: slider.id }, 'Ticketpreis'), priceText, slider),
    metrics,
    el('div', { class: 'price-actions' },
      el('button', { class: 'btn wide', onclick: close }, 'Abbrechen'),
      el('button', { class: 'btn wide accent', onclick: () => apply(estimates[Number(slider.value)].price) }, 'Preis übernehmen')),
  ];
}
