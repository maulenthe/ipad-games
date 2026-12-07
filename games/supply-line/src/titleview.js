// Main menu buttons as data (Clean-Pass 2026-12-03): each button is a name and one sub line, built the same way.
// UX-Pass U10: the difficulty switch lives in the campaign; the main button names the difficulty it starts with.
import { CONFIG } from './config.js';
import { fill } from './i18n.js';

/**
 * m: titleModel() from main.js. Returns the buttons from top to bottom:
 * [{ id, label, sub, primary, star (gold ★ before the line), tone ('free' | '') }].
 * Erstspieler-Pass 2026-12-03: a newcomer (m.fresh: tutorial not finished, no star, no record) sees one button
 * „Spielen“. The campaign comes with the end of the tutorial, the commander with the first star (first talent point).
 */
export function titleButtons(m) {
  const B = CONFIG.menu.buttons;
  const M = CONFIG.menu;
  const t = m.talents;
  const out = [];
  // UX-Pass U10: one main button – „Weiterspielen“ with a running match, else „Nächste Karte“ (name · difficulty).
  // Any other map starts from the campaign (no second way to the same place).
  if (m.cont) out.push({ id: 'cont', label: B.cont, sub: m.cont, primary: true });
  else if (m.fresh) out.push({ id: 'next', label: B.play, sub: fill(M.playLine, { map: m.next.name, diff: m.diffName }), primary: true });
  else out.push({ id: 'next', label: m.again ? B.again : m.first ? B.play : B.next, sub: m.diffName ? `${m.next.name} · ${m.diffName}` : m.next.name, primary: true });
  // QA 2026-12-04: stars of another level carry its name („2 von 15 Sternen · Leicht“).
  if (!m.fresh) out.push({ id: 'campaign', label: B.campaign, sub: fill(M.starsLine, m.stars) + (m.stars.level ? ` · ${m.stars.level}` : ''), star: true });
  if (t.points > 0) out.push({
    id: 'commander', label: B.commander,
    sub: t.points === 0 ? M.talentHint : t.free > 0 ? fill(t.free === 1 ? M.talentFree1 : M.talentFree, { n: t.free })
      : fill(t.spent === 1 ? M.talentSpent1 : M.talentSpent, { n: t.spent }),
    tone: t.free > 0 ? 'free' : '',
  });
  return out.map((b) => ({ primary: false, star: false, tone: '', ...b }));
}

/**
 * POLISH 4 (QA 03.12., Hauptmenü nach einer Niederlage): the finished match is no big button any more, it is one small
 * text line under the main button („Letzte Partie ansehen · Niederlage · Rostfluss · Welle 3/15 ›“). null = none.
 */
export function titleLastLine(m) {
  // A long line wraps only between the parts („Welle 3/15“ stays together).
  return m.last ? { label: CONFIG.menu.buttons.last, sub: m.last.split(' · ').map((p) => p.replace(/ /g, '\u00a0')).join(' · ') } : null;
}
