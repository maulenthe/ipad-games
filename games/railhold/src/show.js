// The numbers the screen shows, as words. Pure functions: render.js and ui.js print them,
// the tests compare them with what the simulation does.
import { CONFIG } from './config.js';
import { TEXT, num } from './text.js';
import { damageOf, rangeOf, sellPrice, stockMax, upPrice } from './sim/state.js';

const GOOD = '#2F6B3A';
export const BAD = '#B3261E';

/**
 * Rows of the label above the finger while a line is drawn or a train is carried: [icon, words, number, colour].
 * `info` = { from, to, cost } with results of yieldOf (from = null for a new line), `ware` = ware of the line.
 */
export function lineRows(info, ware) {
  if (!info) return [];
  const rows = [], was = info.from;
  const row = (icon, words, a, b) => { if (a || b) rows.push([icon, words, was && a !== b ? TEXT.change(a, b) : TEXT.perMinute(b), !was || a === b ? '' : b > a ? GOOD : BAD]); };
  row(`ware${ware}`, TEXT.perTower(ware), was ? Math.round(was.goods) : 0, Math.round(info.to.goods));
  row('sack', TEXT.gold, was ? Math.round(was.gold) : 0, Math.round(info.to.gold));
  if (info.cost) rows.push(['line', TEXT.newLine, TEXT.cost(info.cost), '']);
  return rows;
}

/** The small sheet of a tapped tower: what it is, what the next level makes of it, both prices. */
export function towerSheet(s, t) {
  const next = t.level < CONFIG.towers.maxLevel ? { ...t, level: t.level + 1 } : null;
  const pair = (name, f) => `${name} ${num(f(t))}${next ? ` → ${num(f(next))}` : ''}`;
  return {
    title: TEXT.tower(t), vals: [pair(TEXT.damage, damageOf), pair(TEXT.range, rangeOf), pair(TEXT.stock, stockMax)],
    up: next ? upPrice(t) : 0, lack: next ? Math.max(0, Math.ceil(upPrice(t) - s.gold)) : 0, sell: sellPrice(t),
  };
}
