// The numbers the screen shows, as words. Pure functions: render.js and ui.js print them,
// the tests compare them with what the simulation does.
import { CONFIG } from './config.js';
import { TEXT, num } from './text.js';
import { damageOf, rangeOf, sellPrice, stockMax, upPrice } from './sim/state.js';

const GOOD = '#2F6B3A';
export const BAD = '#B3261E';

/**
 * Rows of the label above the finger while a line is drawn or a train is carried: [icon, words, number, colour].
 * `info` = { from, to, what, cost, next, halts, lost } with results of yieldOf (from = null for a new line), `what` = line, train
 * or wagon, `next` = price of the next one, `halts` = stops before and after, `lost` = a stop that would lose its line. `ware` = ware of the line.
 */
export function lineRows(info, ware) {
  if (!info) return [];
  const rows = [], was = info.from, good = info.lost ? '' : GOOD; // never green while a stop is cut off
  if (info.lost) rows.push(['no', TEXT.loses(info.lost), '', BAD]);
  const row = (icon, words, a, b) => { if (a || b) rows.push([icon, words, was && a !== b ? TEXT.change(a, b) : TEXT.perMinute(b), !was || a === b ? '' : b > a ? good : BAD]); };
  if (info.halts && was && info.halts[0] !== info.halts[1]) rows.push(['line', TEXT.halts, TEXT.fromTo(info.halts[0], info.halts[1]), '']); // a stop joins or leaves: say which
  row(`ware${ware}`, TEXT.perTower(ware), was ? Math.round(was.goods) : 0, Math.round(info.to.goods));
  row('sack', TEXT.gold, was ? Math.round(was.gold) : 0, Math.round(info.to.gold));
  if (info.what !== 'line' || !was) rows.push([info.what, TEXT.priceOf[info.what], TEXT.cost(info.cost, info.next, info.what), '']);
  return rows;
}

/** Rows of the label of a tower in the hand: what it does here, whether it hangs on a line at once, what it costs now and next. */
export function siteRows(spot, ware, cost, next) {
  if (!spot.ok) return [['no', TEXT.why[spot.why] ?? '', '', BAD]];
  const rows = [['hit', TEXT.shots(spot.hits), '']];
  if (spot.hill) rows.push(['hill', TEXT.onHill, '']);
  if (spot.risk) rows.push(['foe', TEXT.atRoad, '']);
  rows.push(['line', spot.join ? TEXT.joins : TEXT.joinsNot, '']);
  rows.push(['sack', TEXT.buy[ware], TEXT.cost(cost, next), '']);
  return rows;
}

/** The small sheet of a tapped tower: what it is, what the next level makes of it, both prices. */
export function towerSheet(s, t) {
  const next = t.level < CONFIG.towers.maxLevel ? { ...t, level: t.level + 1 } : null;
  const pair = (name, f) => `${name} ${num(f(t))}${next ? ` → ${num(f(next))}` : ''}`;
  return {
    title: TEXT.tower(t), vals: [pair(TEXT.damage, damageOf), pair(TEXT.range, rangeOf), pair(TEXT.stock, stockMax)],
    place: [t.hill && TEXT.onHill, t.near && TEXT.atRoad].filter(Boolean).join(' · '), // why its range or its pace differ from the tower next door
    up: next ? upPrice(t) : 0, lack: next ? Math.max(0, Math.ceil(upPrice(t) - s.gold)) : 0, sell: sellPrice(t),
  };
}
