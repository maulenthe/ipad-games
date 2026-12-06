// Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“): every choice shows its effect first.
// For a research node with `fx` this lists before → after in this match (with all talents and research so far),
// measured on a crossbow, a bolt workshop, a lab and a carrier. Pure view data: no DOM, no state change.
import { CONFIG } from './config.js';
import { t, LOCALE } from './i18n.js';
import { talentMul, talentAdd, upgradeCost } from './sim/talents.js';
import { recipeTime, ammoUse, techLevel } from './sim/tech.js';
import { statsFor } from './sim/towers.js';

const num = (n) => (+n.toFixed(2)).toLocaleString(LOCALE);

/** Rows { label, before, after } (texts) for the `fx` keys of node id; [] for nodes without `fx`. */
export function techDelta(state, id) {
  const fx = CONFIG.tech.nodes[id]?.fx;
  if (!fx) return [];
  const rows = [];
  const row = (label, a, b, unit = '') => rows.push({ label, before: `${num(a)}${unit}`, after: `${num(b)}${unit}` });
  const bow = statsFor('crossbow', 0, 0);
  // Säule 7 (CEO 06.12., „+5 % je Stufe spürt man kaum“): a repeatable node first shows its whole bonus so far and
  // with the next level, e.g. „Gesamt +21 % → +33 %“ – the levels add up where the player decides.
  if (CONFIG.tech.nodes[id].repeat) {
    const l = techLevel(state, id);
    const m = Object.values(fx)[0];
    const pct = (k) => `+${Math.round((m ** k - 1) * 100)} %`;
    rows.push({ label: t('Gesamt'), before: pct(l), after: pct(l + 1) });
  }
  if (fx.speed) {
    const now = recipeTime(state, { type: 'boltshop' });
    row(t('Takt Werkstatt'), now, now / fx.speed, ' s');
  }
  if (fx.fp) {
    const fp = CONFIG.buildings.lab.lab.fp;
    const m = talentMul(state, 'fp');
    row(t('FP je Bolzen'), fp.bolts * m, fp.bolts * m * fx.fp);
    row(t('FP je Eisen'), fp.iron * m, fp.iron * m * fx.fp);
  }
  if (fx.carrierSpeed) {
    const v = CONFIG.logistics.carrierSpeed * talentMul(state, 'carrierSpeed');
    row(t('Träger'), v, v * fx.carrierSpeed, ` ${t('Felder/s')}`);
  }
  if (fx.carry) {
    const c = talentMul(state, 'carry');
    row(t('Güter je Fahrt'), c, c * fx.carry);
  }
  if (fx.damage) {
    const d = bow.damage * talentMul(state, 'damage');
    row(t('Schaden Armbrust'), d, d * fx.damage);
  }
  if (fx.ammo) {
    const a = ammoUse(state, bow.ammoPerShot);
    row(t('Bolzen je Schuss'), a, a * fx.ammo);
  }
  // Weiche II (05.12.): tower upgrade price, depot throughput and reach, spare shots.
  if (fx.upgradeMul) {
    const c = CONFIG.buildings.mortar.paths[0].tiers[0].cost;
    row(t('Ausbau Mörser'), upgradeCost(state, c), upgradeCost(state, c) * fx.upgradeMul, ` ${t('Gold')}`);
  }
  if (fx.throughput) {
    const v = CONFIG.buildings.depot.upgrades[0].throughput * talentMul(state, 'throughput');
    row(t('Durchsatz Depot II'), v, v * fx.throughput, ` ${t('Güter/s')}`);
  }
  if (fx.radius) {
    const r = CONFIG.buildings.depot.depot.radius + talentAdd(state, 'radius');
    row(t('Netzradius Depot'), r, r + fx.radius, ` ${t('Felder')}`);
  }
  if (fx.shots) {
    const n = talentAdd(state, 'shots');
    row(t('Schuss ohne Nachschub'), n, n + fx.shots);
  }
  if (fx.range) {
    const r = bow.range + talentAdd(state, 'range');
    row(t('Reichweite Armbrust'), r, r + fx.range, ` ${t('Felder')}`);
  }
  return rows;
}

/**
 * QA-Spaß 05.12. (Forschung mit Weiche): one line with the price ladder and the time to the next switch, e.g.
 * „Nächste Weiche 100 FP · danach 220 · 400 – bei +21/min in ~4 Min.“. '' without open switches.
 */
export function ladderText(ladder, fp, rate) {
  if (!ladder?.length) return '';
  const [next, ...after] = ladder;
  // QA 05.12.: a free switch (Forschungsakte) reads „Nächste Weiche gratis“, never „0 FP“.
  let s = next === 0 ? t('Nächste Weiche gratis') : t('Nächste Weiche {n} FP', { n: next });
  if (after.length) s += t(' · danach {list}', { list: after.join(' · ') });
  if (next === 0) return s;
  if (fp >= next) s += t(' – jetzt möglich');
  else if (rate > 0) s += t(' – bei +{r}/min in ~{m} Min.', { r: rate, m: Math.max(1, Math.ceil((next - fp) / rate)) });
  return s;
}
