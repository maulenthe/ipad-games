// Clean-Pass 2026-12-03 (Art, Depot-Panel): depot and HQ panels are built like the tower panel.
// Head (icon, name, state, Abriss, ✕) → load bar with one word → one upgrade card in the tower style
// (tree of stages, button with price chip, values before → after). Pure: no DOM, no state access.
import { CONFIG } from './config.js';
import { t, LOCALE } from './i18n.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const TONE = { ok: 'good', busy: 'warn', full: 'bad' };
const DEC = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });

/**
 * d: {
 *   kind: 'hq' | 'outpost' | 'depot', level (1 = base stage), stages (stages this map offers, ≥ level),
 *   load (0..1, null while the depot is outside the network), loadLevel ('ok' | 'busy' | 'full'),
 *   now: { radius, throughput, arms?, reach? }, next: null | { level, cost, radius, throughput, arms?, reach? (Leitstelle: tiles every
 *     depot reaches further), tech (name of the missing research or null) },
 *   gold, jam (seconds the depot stays jammed by a sapper, optional),
 *   store: null | { cap, on, goods: [[good, units]], slow: null | { good, gain, fix }, hq?, raw? } (depot or HQ store; now.store / next.store =
 *     cap per ammo good; slow: a good that will not be full when the wave comes, infomodel.js slowStore),
 *   branch: null | { name, icon } (the way this depot took), ways: null | [{ name, icon, desc, gain, next }] (both ways, before the choice;
 *     gain = netplan.js wayGain or null),
 * }
 * Returns { load, nodes, next, ways, pathName, doneText, store }:
 *   ways: null | [{ name, icon, desc, gain: null | { kind: 'land' | 'arms', text }, next }] – one card per way (next as below);
 *   pathName: head of the card
 *   store: null | { label, tip, share (0..1), rows: [{ good, text: '8 / 12' }], note ('' or why it stays empty), button (null at the HQ),
 *     raw: null | [{ good, text: '14' }] (HQ: raw goods without a cap bar) }
 *   load: null | { share (0..1), word, tone ('good' | 'warn' | 'bad'), tip ('' or what to do when full) }
 *   nodes: stages as upgrade-tree nodes ({ state: 'done' | 'next' | 'later', tech })
 *   next: null | { name, price (text for the price chip, costParts format), ok, rows: [{ key, label, from, to, unit }] }
 *   doneText: current values in one line at the top stage (the upgrade card shows them otherwise)
 */
export function depotView(d) {
  const P = CONFIG.panel.depot;
  const load = d.load === null ? null : {
    share: Math.max(0, Math.min(1, d.load)),
    word: P.loadWords[d.loadLevel],
    tone: TONE[d.loadLevel],
    tip: d.loadLevel === 'full' ? P.fullTip[d.kind] : '',
  };
  // SL-052 Sappeur: a jammed depot passes nothing – grey bar, the seconds, and the counter.
  if (load && d.jam > 0) {
    Object.assign(load, { share: 0, tone: 'bad', word: t('Depot lahm · noch {n} s', { n: Math.ceil(d.jam) }),
      tip: t('Ein Sappeur hat das Depot lahmgelegt. Ein Turm daneben stoppt den nächsten.') });
  }
  const nodes = Array.from({ length: d.stages }, (_, k) => ({
    state: k < d.level ? 'done' : k === d.level ? 'next' : 'later',
    tech: k === d.level && !!d.next?.tech,
  }));
  const card = (n) => {
    const gold = (v) => t('{n} Gold', { n: DEC.format(v) });
    const price = n.tech ? `🔒 ${n.tech} · ${gold(n.cost)}`
      : d.gold < n.cost ? t('fehlen {n} Gold', { n: DEC.format(n.cost - d.gold) }) : gold(n.cost);
    return {
      name: t('Stufe {n}', { n: ROMAN[n.level - 1] }),
      price,
      effect: n.effect ?? null,
      ok: !n.tech && d.gold >= n.cost,
      rows: [
        ...(n.arms ? [{ key: 'damage', label: P.armsLabel, from: d.now.arms ?? 0, to: n.arms, unit: P.armsUnit }] : []), // Zeughaus first: its gain
        ...(n.reach && n.reach !== (d.now.reach ?? 0) ? [{ key: 'reach', label: P.reachLabel, from: d.now.reach ?? 0, to: n.reach, unit: P.radiusUnit }] : []), // Leitstelle: every depot
        { key: 'range', label: P.radiusLabel, from: d.now.radius, to: n.radius, unit: P.radiusUnit },
        { key: 'rate', label: P.throughputLabel, from: d.now.throughput, to: n.throughput, unit: P.throughputUnit },
        ...(n.store ? [{ key: 'store', label: P.storeLabel, from: d.now.store, to: n.store, unit: P.storeUnit }] : []),
      ],
    };
  };
  const next = d.next ? card(d.next) : null;
  // Probe „Depot mit Weiche“: before the first upgrade both ways side by side, each with its own card.
  const ways = d.ways ? d.ways.map((w) => ({ name: w.name, icon: w.icon, desc: w.desc, gain: w.gain?.kind ? { kind: w.gain.kind, text: w.gain.text } : null, next: card(w.next) })) : null;
  const pathName = d.branch ? `${d.branch.icon} ${d.branch.name}` : P.pathName;
  const doneText = next ? '' : `${P.radiusLabel} ${DEC.format(d.now.radius)} ${P.radiusUnit} · ${P.throughputLabel} ${DEC.format(d.now.throughput)} ${P.throughputUnit}`;
  const g = d.store?.goods ?? [];
  // HQ-Lager im gleichen Bild (Gesellschafter 07.12., Paket C): the HQ store is always on (no button) and lists its raw goods.
  const hq = !!d.store?.hq;
  const store = d.store ? {
    label: P.storeLabel, tip: hq ? P.hqStoreTip : d.store.on ? P.storeTip : P.storeOffTip, on: !!d.store.on, button: hq ? null : d.store.on ? P.storeOn : P.storeOff,
    raw: hq ? d.store.raw.map(([good, n]) => ({ good, text: DEC.format(Math.floor(n)) })) : null,
    share: g.length ? Math.min(1, g.reduce((sum, [, n]) => sum + n, 0) / (d.store.cap * g.length)) : 0,
    rows: g.map(([good, n]) => ({ good, text: n >= d.store.cap ? `${d.store.cap} / ${d.store.cap} ✓` : `${Math.floor(n)} / ${d.store.cap}` })),
    // QA SOFORT 09.12.: a store that will not be full when the wave comes says why and what helps
    note: d.store.slow ? t('{good}: nur +{gain} in dieser Bauphase. Das Lager wird nicht voll. Mehr Überschuss: {fix}', {
      good: CONFIG.goods[d.store.slow.good].name, gain: d.store.slow.gain, fix: d.store.slow.fix }) : g.length || !d.store.on ? '' : P.storeNone,
  } : null;
  const done = next || !d.now.store ? doneText : `${doneText} · ${P.storeLabel} ${d.now.store}`;
  const top = !d.now.arms ? done : `${done} · ${P.armsLabel} +${d.now.arms} ${P.armsUnit}`;
  return { load, nodes, next, ways, pathName, doneText: next || !d.now.reach ? top : `${top} · ${P.reachLabel} +${d.now.reach} ${P.radiusUnit}`, store };
}
