// Clean-Pass 2026-12-03 (Art, Fabrik-Panel): a factory panel shows its recipe as one picture row –
// [input icon + stock bar] + [input …] → [output icon + stock bar], the rate once under the arrow.
// The time per cycle and the recipe amounts wait behind „Details“. Pure: no DOM, no state access.
import { CONFIG } from './config.js';
import { t, LOCALE } from './i18n.js';

const DEC = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/**
 * f: {
 *   recipe: { in: {good: n}, out: {good: n} }, time (s per cycle, with all bonuses),
 *   input: {good: stock}, inCap: {good: cap}, output: {good: stock}, outCap,
 *   made: null | measured output per minute of the first output good (null while it is measured),
 *   waiting: true while the factory stands because an input is short (status noInput),
 * }
 * Returns { ins, outs, rate, detail }:
 *   ins / outs: [{ good, have, cap, share (0..1), tone ('good' | 'bad' | 'warn') }]
 *     an input below one recipe step is 'bad' while the factory waits for it, 'warn' while the running cycle still works;
 *     a full output store is 'warn' (nobody picks up).
 *   rate: output per minute, once („20/min“; „≈ 20/min“ while it is measured)
 *   detail: recipe with amounts and time („1 Erz + 1 Kohle → 1 Eisen je 3 s“)
 */
export function factoryView(f) {
  const name = (g) => CONFIG.goods[g]?.name ?? g;
  const slot = (good, have, cap, tone) => ({ good, have, cap, share: cap > 0 ? Math.max(0, Math.min(1, have / cap)) : 0, tone });
  const ins = Object.keys(f.recipe.in).map((g) => {
    const have = f.input[g] ?? 0;
    return slot(g, have, f.inCap?.[g] ?? 0, have >= f.recipe.in[g] ? 'good' : f.waiting ? 'bad' : 'warn');
  });
  const outs = Object.keys(f.recipe.out).map((g) => {
    const have = f.output[g] ?? 0;
    return slot(g, have, f.outCap ?? 0, have >= (f.outCap ?? 0) ? 'warn' : 'good');
  });
  const first = Object.keys(f.recipe.out)[0];
  const nominal = (f.recipe.out[first] * 60) / f.time;
  const rate = f.made === null ? `≈ ${DEC.format(Math.round(nominal))}/min` : `${DEC.format(Math.round(f.made))}/min`;
  const part = (r) => Object.entries(r).map(([g, n]) => `${n} ${name(g)}`).join(' + ');
  const detail = t('{recipe} je {s} s', { recipe: `${ins.length ? `${part(f.recipe.in)} → ` : ''}${part(f.recipe.out)}`, s: DEC.format(f.time) });
  return { ins, outs, rate, detail };
}
