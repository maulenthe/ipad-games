// SL-071 (Code-Atlas, out of main.js): one row of milestoneDelta (sim/milestonedelta.js) as player text.
import { t } from './i18n.js';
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
