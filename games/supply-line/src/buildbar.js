// Clean-Pass (QA 2026-12-03, Kohlental W1–12): the build bar without tabs while few buildings are on offer.
// Pure: ui.js asks which buttons stand and where a thin line separates two groups.
import { CONFIG } from './config.js';

/**
 * tabs: CONFIG.buildTabs, shown: types with a button on the bar (not absent), max: most buttons in one row.
 * → { flat, starts }: flat = one row without tabs (shown ≤ max); starts = first type of every group after the
 * first one (a thin line stands left of it). The order stays the tab order (Rohstoffe → Verarbeitung → Türme → Netz).
 */
export function barMode(tabs = CONFIG.buildTabs, shown = [], max = CONFIG.buildBar.flatMax) {
  const set = new Set(shown);
  const groups = tabs.map((t) => t.items.filter((i) => set.has(i))).filter((g) => g.length);
  const count = groups.reduce((n, g) => n + g.length, 0);
  const flat = count <= max;
  return { flat, starts: flat ? groups.slice(1).map((g) => g[0]) : [] };
}
