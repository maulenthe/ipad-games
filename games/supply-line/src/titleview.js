// Main menu buttons as data (Clean-Pass 2026-12-03): each button is a name and one sub line, built the same way.
// UX-Pass U10: the difficulty switch lives in the campaign; the main button names the difficulty it starts with.
import { CONFIG } from './config.js';
import { fill } from './i18n.js';

/**
 * m: titleModel() from main.js. Returns the buttons from top to bottom:
 * [{ id, label, sub, primary, star (gold ★ before the line), tone ('free' | '') }].
 */
export function titleButtons(m) {
  const B = CONFIG.menu.buttons;
  const M = CONFIG.menu;
  const t = m.talents;
  const out = [];
  // UX-Pass U10: one main button – „Weiterspielen“ with a running match, else „Nächste Karte“ (name · difficulty).
  // Any other map starts from the campaign (no second way to the same place).
  if (m.cont) out.push({ id: 'cont', label: B.cont, sub: m.cont, primary: true });
  else out.push({ id: 'next', label: B.next, sub: m.diffName ? `${m.next.name} · ${m.diffName}` : m.next.name, primary: true });
  if (m.last) out.push({ id: 'last', label: B.last, sub: m.last });
  out.push({ id: 'campaign', label: B.campaign, sub: fill(M.starsLine, m.stars), star: true });
  out.push({
    id: 'commander', label: B.commander,
    sub: t.points === 0 ? M.talentHint : t.free > 0 ? fill(M.talentFree, { n: t.free }) : fill(M.talentSpent, { n: t.spent }),
    tone: t.free > 0 ? 'free' : '',
  });
  return out.map((b) => ({ primary: false, star: false, tone: '', ...b }));
}
