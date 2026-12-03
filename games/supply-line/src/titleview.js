// Main menu buttons as data (Clean-Pass 2026-12-03): each button is a name and one sub line, built the same way.
// The difficulty stands only at its switch below the buttons; a running or finished match names its own.
import { CONFIG } from './config.js';

const fill = (text, vals) => text.replace(/\{(\w+)\}/g, (_, k) => String(vals[k] ?? ''));

/**
 * m: titleModel() from main.js. Returns the buttons from top to bottom:
 * [{ id, label, sub, primary, star (gold ★ before the line), tone ('free' | '') }].
 */
export function titleButtons(m) {
  const B = CONFIG.menu.buttons;
  const M = CONFIG.menu;
  const t = m.talents;
  const out = [];
  if (m.cont) out.push({ id: 'cont', label: B.cont, sub: m.cont, primary: true });
  out.push({ id: 'next', label: B.next, sub: m.next.name, primary: !m.cont });
  if (m.last) out.push({ id: 'last', label: B.last, sub: m.last });
  out.push({ id: 'campaign', label: B.campaign, sub: fill(M.starsLine, m.stars), star: true });
  out.push({
    id: 'commander', label: B.commander,
    sub: t.points === 0 ? M.talentHint : t.free > 0 ? fill(M.talentFree, { n: t.free }) : fill(M.talentSpent, { n: t.spent }),
    tone: t.free > 0 ? 'free' : '',
  });
  return out.map((b) => ({ primary: false, star: false, tone: '', ...b }));
}
