// POLISH 2 „Schilder auf Gegnern und Gebäuden“ (QA 04.–06.12., Art 05.12.): finds map signs that cover what the player
// needs to see. Checks per scenario:
//  - a canvas label (ghost depot, suggestion „8 Turmplätze“, gap „Kein Weg zum HQ“) under an open card or the HUD,
//    cut by the screen edge, or on another label,
//  - an edge sign (gate, entrance, alarm) on live enemies that is not see-through (class `thin`),
//  - an edge sign on a path tile in the middle of the screen (more than `edgeBand` px from every screen edge).
// node games/supply-line/tests/sign-cover.mjs [lang]  – one line per scenario; SHOT=dir saves a screenshot each.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ICE_E } from './bots-eis.js';
import { ALL_H } from './bots-hafen.js';
import { BRIDGE_P } from './bots-polar.js';
import { BOTH_E } from './bots-eisen.js';
import { ACID_S } from './bots-salz.js';
import { getMap, entriesOf } from '../src/sim/map.js';
import { CONFIG } from '../src/config.js';

const [lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}

/** In the page: list of findings { what, why } for the current frame. */
function signCheck() {
  const g = window.__game;
  const out = [];
  const shown = (n) => n && !n.classList.contains('hidden') && n.offsetParent !== null && Number(getComputedStyle(n).opacity) > 0.05;
  const rectOf = (n) => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
  const overlap = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
  const covers = [...document.querySelectorAll('.info, .tool-info, .hint, .alert, .preview, .preview-mini, .coach, .hud-bar, .build-bar, .build-tabs, .wave-btn, .net-btn, .confirm, .wave-report, .report-chip, .unlock-card')]
    .filter(shown).map((n) => ({ n, r: rectOf(n) }));
  const ls = g.labels();
  ls.forEach((l, i) => {
    const what = `Etikett „${l.text.slice(0, 30)}“`;
    const hit = covers.find((c) => overlap(l, c.r));
    if (hit) out.push({ what, why: `unter ${hit.n.className.split(' ')[0]}` });
    if (l.left < 0 || l.top < 0 || l.right > innerWidth || l.bottom > innerHeight) out.push({ what, why: 'am Bildrand abgeschnitten' });
    const other = ls.slice(0, i).find((o) => overlap(l, o));
    if (other) out.push({ what, why: `auf „${other.text.slice(0, 20)}“` });
  });
  const foes = g.foes();
  const edgeBand = 120;
  for (const n of document.querySelectorAll('.gate-sign, .alarm')) {
    if (!shown(n)) continue;
    const r = rectOf(n);
    const name = `${n.className.split(' ')[0]} „${n.textContent.trim().slice(0, 20)}“`;
    const pad = 4;
    const on = foes.filter(([x, y]) => x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad).length;
    if (on && !n.classList.contains('thin')) out.push({ what: name, why: `deckt ${on} Gegner` });
    const mid = r.left > edgeBand && r.right < innerWidth - edgeBand && r.top > edgeBand && r.bottom < innerHeight - edgeBand;
    if (mid && g.pathUnder(r)) out.push({ what: name, why: 'liegt auf einem Pfad mitten im Bild' });
  }
  const n = (sel) => [...document.querySelectorAll(sel)].filter(shown).map((x) => x.textContent.trim().slice(0, 14) + (x.classList.contains('thin') ? ' (durchsichtig)' : ''));
  out.info = `Schilder ${JSON.stringify(n('.gate-sign, .alarm'))} · Etiketten ${JSON.stringify(g.labels().map((l) => l.text.slice(0, 18)))} · ${foes.length} Gegner · Zoom ${g.cam.zoom.toFixed(2)} · ${g.state.phase} W${g.state.wave} ♥${g.state.lives}`;
  const coords = JSON.stringify({ s: [...document.querySelectorAll('.gate-sign, .alarm')].filter(shown).map((x) => { const r = x.getBoundingClientRect(); return [x.textContent.trim().slice(0, 9), Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; }), f: foes.map(([x, y]) => [Math.round(x), Math.round(y)]) });
  return { out, info: out.info, coords };
}

const play = (bot, mapId, untilWave) => serialize(playBot(bot, { mapId, rules: 'campaign', spend: true, untilWave }));
const scenarios = [
  // QA 04.12.: Hafenfestung at zoom ≈ 1 – pier and gate signs in the middle of the map, „Südsteg“ on the middle path.
  { id: 'hafen-w6-zoom1', save: play(ALL_H, 'hafenfestung', 6), run: async (p) => {
    await p.evaluate(() => { const c = window.__game.cam; c.zoom = 1; });
  } },
  { id: 'hafen-w6-welle', save: play(ALL_H, 'hafenfestung', 6), run: async (p) => {
    await p.evaluate(() => { const c = window.__game.cam; c.zoom = 1; window.__game.dispatch({ type: 'startWave' }); });
    await p.waitForTimeout(2500);
  } },
  // QA 06.12.: Eisgang W7, depot ghost next to the HQ – „8 Turmplätze“ under the tower icon.
  { id: 'eisgang-w7-depot', save: play(ICE_E, 'eisgang', 7), run: async (p) => {
    await p.evaluate(() => { window.__game.cam.zoom = 1; window.__game.pick('depot'); });
    await p.waitForTimeout(300);
    // The first free tile near the HQ whose ghost label names tower spots (as in the QA report).
    const hq = await p.evaluate(() => { const h = window.__game.state.buildings.find((b) => b.type === 'hq'); return [h.col, h.row]; });
    const near = [];
    for (let d = 2; d <= 4; d++) for (let dr = -d; dr <= d; dr++) for (const dc of [-d, d]) near.push([dc, dr], [dr, dc]);
    for (const [dc, dr] of near) {
      const t = await p.evaluate(([c, r]) => {
        const s = window.__game.state;
        if (s.buildings.some((b) => c >= b.col && c < b.col + (b.type === 'hq' ? 2 : 1) && r >= b.row && r < b.row + (b.type === 'hq' ? 2 : 1))) return null;
        window.__game.pick('depot');
        return window.__game.tileAt(c, r);
      }, [hq[0] + dc, hq[1] + dr]);
      if (!t) continue;
      await p.touchscreen.tap(t[0], t[1]);
      await p.waitForTimeout(250);
      if (await p.evaluate(() => window.__game.labels().some((l) => /Turmpl|tower spots/.test(l.text)))) break;
    }
  } },
  // QA 05.12. (Polarnacht after the thaw): the red gap label „Kein Weg zum HQ – …“ under the building panel. Eisgang W7
  // after the thaw has the same gap: the panel of the cut-off building is open, the gap's ghost depot under it.
  { id: 'eisgang-w7-panel', save: play(ICE_E, 'eisgang', 7), run: async (p) => {
    await p.evaluate(() => {
      const g = window.__game;
      g.cam.zoom = 1.4;
      g.cam.x = 17.5 * 48 - (1000 - g.cam.viewW / 2) / g.cam.zoom; // the gap's ghost depot (17, 18) at screen x 1000
      g.cam.y = 18 * 48;
      g.select(671); // the cut-off building of this gap
    });
  } },
  // QA 05.12.: Polarnacht, depot tool – the tip „Depot: …“ over „South gate“ and „10 tower spots“.
  { id: 'polar-w9-tool', save: play(BRIDGE_P, 'polarnacht', 9), run: async (p) => {
    await p.evaluate(() => window.__game.pick('depot'));
    const t = await p.evaluate(() => window.__game.tileAt(21, 24));
    await p.touchscreen.tap(t[0], t[1]);
  } },
  // QA 06.12.: Salzküste at zoom 2.2 – „Anmarsch“ at the left edge on the first enemies (wave 2, the sign still shows).
  { id: 'salz-w2-zoom22', save: play(ACID_S, 'salzkueste', 1), run: async (p) => {
    const e = entriesOf(getMap('salzkueste'))[0];
    await p.evaluate(([x, y, T]) => {
      const c = window.__game.cam;
      c.zoom = 2.2;
      c.x = x * T - (-30 - c.viewW / 2) / c.zoom; // the entrance just off the left edge
      c.y = y * T;
      window.__game.dispatch({ type: 'startWave' });
    }, [e.x, e.y, CONFIG.world.tile]);
    await p.waitForTimeout(1500);
  } },
  // Art 05.12.: Eisenkessel W15 at zoom 1.8 – signs and the alarm over the runners at the gate.
  { id: 'eisen-w15-zoom18', save: play(BOTH_E, 'eisenkessel', 14), run: async (p) => {
    await p.evaluate(() => { const c = window.__game.cam; c.zoom = 1.8; window.__game.dispatch({ type: 'startWave' }); });
    await p.waitForTimeout(6000);
  } },
];

const server = await startServer(0);
const browser = await pw.chromium.launch();
let bad = 0;
try {
  for (const sc of scenarios) {
    const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true } }));
    }, { save: sc.save });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    await page.waitForTimeout(1500);
    await sc.run(page);
    await page.waitForTimeout(700);
    const { out: hits, info, coords } = await page.evaluate(signCheck);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${sc.id}.png` });
    bad += hits.length;
    console.log(`${sc.id.padEnd(18)} ${hits.length ? hits.map((x) => `\n  ${x.what}: ${x.why}`).join('') : 'frei'}${process.env.INFO ? `\n  (${info})` : ''}${process.env.INFO === '2' ? `\n  ${coords}` : ''}${errors.length ? ' ERR ' + errors.join(' | ') : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;
