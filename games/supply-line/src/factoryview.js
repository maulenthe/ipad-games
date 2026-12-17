// Clean-Pass 2026-12-03 (Art, Fabrik-Panel): a factory panel shows its recipe as one picture row –
// [input icon + stock bar] + [input …] → [output icon + stock bar], the rate once under the arrow.
// The time per cycle and the recipe amounts wait behind „Details“. Pure: no DOM, no state access.
import { CONFIG } from './config.js';
import { t, LOCALE, low } from './i18n.js';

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

const ROMAN = ['I', 'II', 'III'];

/**
 * Probe „Werk mit Weiche“: the upgrade card of a processing factory in the shape of depotView (ui.js depotParts).
 * w: {
 *   recipe, time (s per cycle now, with all bonuses), level (1 = base), branch (null before the choice), gold,
 *   made: null | measured output per minute of the first output good, status (the factory's status),
 *   finite: its raw good comes from fields that run dry (Balance 10.12.: Tempo then only makes the same output sooner),
 * }
 * Returns { load: null, store: null, nodes, next, ways, pathName, doneText }: before the choice both ways (Tempo,
 * Sparwerk) side by side; each card shows the output and the raw goods per minute before → after (full pace), and a
 * line what the way brings here: a factory that waits for input gains from Sparwerk, one that runs full from Tempo.
 */
export function factoryWayView(w) {
  const W = CONFIG.factoryWays;
  const P = CONFIG.panel.factory;
  const name = (g) => CONFIG.goods[g]?.name ?? g;
  const out = Object.keys(w.recipe.out)[0];
  const ins = Object.keys(w.recipe.in);
  const cur = w.branch == null || w.level < 2 ? {} : W[w.branch].tiers[w.level - 2];
  const base = w.time * (cur.speed ?? 1); // the cycle without Tempo
  const paid = (tier) => (tier.free ? (tier.free - 1) / tier.free : 1); // share of cycles that take input
  const pace = (tier) => {
    const time = base / (tier.speed ?? 1);
    return { out: (w.recipe.out[out] * 60) / time, in: ins.map((g) => (w.recipe.in[g] * 60 * paid(tier)) / time) };
  };
  const now = pace(cur);
  const round = (v) => Math.round(v * 10) / 10;
  const card = (way, tier) => {
    const next = pace(tier);
    const gold = (v) => t('{n} Gold', { n: DEC.format(v) });
    return {
      name: t('Stufe {n}', { n: ROMAN[w.level] }),
      price: w.gold < tier.cost ? t('fehlen {n} Gold', { n: DEC.format(tier.cost - w.gold) }) : gold(tier.cost),
      ok: w.gold >= tier.cost,
      effect: null,
      rows: [
        { key: out, label: name(out), from: round(now.out), to: round(next.out), unit: P.perMin },
        // more raw goods per minute is a price, not a gain (worse: drawn as a warning)
        ...ins.map((g, i) => ({ key: g, label: name(g), from: round(now.in[i]), to: round(next.in[i]), unit: P.perMin, worse: next.in[i] > now.in[i] + 1e-9 })),
      ],
    };
  };
  // What a way brings here: measured output against the full pace. Below `full` the factory waits for input.
  const word = (g) => low(name(g)); // POLISH (QA 09.12.): goods inside an English sentence in lower case
  const gain = (way, tier) => {
    if (w.made === null) return { kind: 'none', text: P.measuring };
    const next = pace(tier);
    const full = w.made >= now.out * P.full;
    const n = (v) => DEC.format(Math.max(0, Math.round(v)));
    if (!full && w.status === 'outputFull') return { kind: 'none', text: P.outFull };
    if (tier.speed) {
      // Balance 10.12. (Ausgeschöpft): the field gives the same raw goods either way – Tempo moves output earlier, and the
      // late waves miss it. A warning, not a gain.
      if (full && w.finite) return { kind: 'warn', text: t('Hier: gleich viel {good} aus dem Feld, nur früher – es versiegt', { good: word(out) }) };
      return full ? { kind: 'rate', text: t('Hier: bis +{n} {good}/min, braucht +{m} {raw}/min', { n: n(next.out - now.out), good: word(out), m: n(next.in[0] - now.in[0]), raw: word(ins[0]) }) }
        : { kind: 'none', text: t('Hier: kaum mehr – das Werk wartet auf {raw}', { raw: word(ins[0]) }) };
    }
    return full ? { kind: 'none', text: t('Hier: spart {m} {raw}/min, gleich viel {good}', { m: n(now.in[0] - next.in[0]), raw: word(ins[0]), good: word(out) }) }
      : { kind: 'rate', text: t('Hier: +{n} {good}/min aus demselben {raw}', { n: n(Math.min(next.out, (w.made * paid(cur)) / paid(tier)) - w.made), good: word(out), raw: word(ins[0]) }) };
  };
  const stages = 1 + W[w.branch ?? 0].tiers.length;
  const tier = W[w.branch ?? 0].tiers[w.level - 1];
  const nodes = Array.from({ length: stages }, (_, k) => ({ state: k < w.level ? 'done' : k === w.level ? 'next' : 'later', tech: false }));
  const ways = w.branch == null ? W.map((way) => ({ name: way.name, icon: way.icon, desc: way.desc, gain: gain(way, way.tiers[0]), next: card(way, way.tiers[0]) })) : null;
  const next = w.branch != null && tier ? card(W[w.branch], tier) : null;
  return {
    load: null, store: null, nodes, ways, next,
    pathName: w.branch == null ? P.pathName : `${W[w.branch].icon} ${W[w.branch].name}`,
    doneText: next || ways ? '' : t('{good} {n}/min', { good: name(out), n: DEC.format(round(now.out)) }),
  };
}
