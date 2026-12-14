// SL-071 (Code-Atlas, out of main.js): one row of milestoneDelta (sim/milestonedelta.js) as player text, and the
// window model of SLC-019 (Code-Atlas Scheibe 38).
import { CONFIG } from './config.js';
import { t, fill } from './i18n.js';
import { milestoneDelta } from './sim/milestonedelta.js';
import { fmt } from './uiparts.js';
import { fmtNum } from './infomodel.js';

/** „Gold 685 → 1.085“ */
export function milestoneLine(d) {
  const v = { a: fmt(d.from), b: fmt(d.to), n: d.n, w: d.wave };
  switch (d.kind) {
    case 'lives': return t('♥ {a} → {b} nach Welle {w}', v);
    case 'gold': return t('Gold {a} → {b}', v);
    case 'bossFp': return d.wave ? t('FP {a} → {b} ab Welle {w}', v) : t('FP {a} → {b} je Boss', v);
    case 'depotCost': return t('{n} Depots · nächstes {a} → {b} Gold', v);
    case 'buildTime': return t('Bauphase {a} → {b} s', v);
    case 'waveGold': return t('Gold je Welle {a} → {b}', v);
    case 'extraction': return t('{n} Werke: {a} → {b} Güter/min', { ...v, a: fmtNum(d.from), b: fmtNum(d.to) });
    case 'bossHp': return t('Boss-LP {a} → {b} (Welle {w})', v);
    case 'enemySpeed': return t('Zeit im Turmfeuer {a} → {b} s', { a: fmtNum(Math.round(d.from * 10) / 10), b: fmtNum(Math.round(d.to * 10) / 10) });
    default: return '';
  }
}

/** SLC-019: the milestone window – 3 bonuses with their price, the ones taken so far below. */
export function milestoneWindow(state) {
  const M = CONFIG.milestones;
  const o = state.milestoneOffer;
  const names = (state.milestones ?? []).map((id) => M.pool[id]?.name ?? id);
  return {
    title: fill(M.title, { n: o.wave }), text: M.text, taken: names.length ? fill(M.taken, { list: names.join(', ') }) : '',
    // SL-071: the numbers of this match under the window title and on every card (before → after).
    now: t('♥ {lives} · {gold} Gold · {depots} Depots · {fp} FP', { lives: state.lives, gold: fmt(state.gold),
      depots: state.buildings.filter((b) => b.type === 'depot').length, fp: fmt(Math.floor(state.fp)) }),
    cards: o.ids.map((id) => {
      const rows = milestoneDelta(state, id).map((d) => [milestoneLine(d), d.good]);
      return { id, icon: M.pool[id].icon, art: M.pool[id].art, name: M.pool[id].name, plus: M.pool[id].plus, minus: M.pool[id].minus,
        plusNow: rows.filter((r) => r[1]).map((r) => r[0]), minusNow: rows.filter((r) => !r[1]).map((r) => r[0]) };
    }),
  };
}
