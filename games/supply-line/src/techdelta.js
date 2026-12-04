// Probe „Forschung mit Weiche“ (Gesellschafter 03.12., „Forschung vertiefen“): every choice shows its effect first.
// For a research node with `fx` this lists before → after in this match (with all talents and research so far),
// measured on a crossbow, a bolt workshop, a lab and a carrier. Pure view data: no DOM, no state change.
import { CONFIG } from './config.js';
import { t, LOCALE } from './i18n.js';
import { talentMul, talentAdd } from './sim/talents.js';
import { recipeTime, ammoUse } from './sim/tech.js';
import { statsFor } from './sim/towers.js';

const num = (n) => (+n.toFixed(2)).toLocaleString(LOCALE);

/** Rows { label, before, after } (texts) for the `fx` keys of node id; [] for nodes without `fx`. */
export function techDelta(state, id) {
  const fx = CONFIG.tech.nodes[id]?.fx;
  if (!fx) return [];
  const rows = [];
  const row = (label, a, b, unit = '') => rows.push({ label, before: `${num(a)}${unit}`, after: `${num(b)}${unit}` });
  const bow = statsFor('crossbow', 0, 0);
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
  if (fx.range) {
    const r = bow.range + talentAdd(state, 'range');
    row(t('Reichweite Armbrust'), r, r + fx.range, ` ${t('Felder')}`);
  }
  return rows;
}
