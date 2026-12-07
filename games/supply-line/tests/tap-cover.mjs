// POLISH 2 „Knöpfe und Texte verdeckt“ (QA 04.–05.12.): finds buttons and texts that another HUD element covers.
// Every visible button, the warning line, the tip, the toast and the coach card is sampled at 5 points; the first
// painted element above it that is not its own (and not a see-through wrapper) counts as a cover.
// node games/supply-line/tests/tap-cover.mjs [w] [h] [lang]  – one line per scenario; SHOT=dir saves a screenshot each.
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { MAIN_A } from './bots-ausg.js';
import { SOLID } from './helpers.js';
import { CONFIG } from '../src/config.js';

const [w = '1180', h = '820', lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}

/** In the page: list of { what, by } for every covered tap target or text. */
function coverCheck() {
  const shown = (e) => {
    for (let n = e; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false;
    }
    return true;
  };
  const solid = (e) => {
    if (e.tagName === 'CANVAS' || e === document.body || e === document.documentElement) return false;
    const cs = getComputedStyle(e);
    if (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none') return true;
    if (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none') return true;
    return [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
  };
  const name = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).join('.') : ''} „${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28)}“`;
  const style = document.createElement('style');
  style.textContent = '* { pointer-events: auto !important; }';
  document.head.append(style);
  const out = [];
  const seen = new Set();
  for (const b of document.querySelectorAll('button, .alert, .hint, .toast.show, .coach, .banner.show, .unlock-card')) {
    if (!shown(b)) continue;
    const r = b.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) continue;
    for (const [fx, fy] of [[0.5, 0.5], [0.12, 0.5], [0.88, 0.5], [0.5, 0.2], [0.5, 0.8]]) {
      const x = r.left + r.width * fx; const y = r.top + r.height * fy;
      if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) continue;
      let by = null;
      for (const e of document.elementsFromPoint(x, y)) {
        if (b === e || b.contains(e)) break;
        if (e.contains(b)) break; // clipped by its own scroll box
        if (!shown(e) || !solid(e)) continue;
        if (!b.closest('.modal') && (e.closest('.modal') || e.closest('.toast.top'))) break; // an open window covers the game on purpose
        by = e;
        break;
      }
      if (!by) continue;
      const key = `${name(b)}|${name(by)}`;
      if (!seen.has(key)) { seen.add(key); out.push({ what: name(b), by: name(by), at: [Math.round(x), Math.round(y)] }); }
    }
  }
  style.remove();
  return out;
}

const ausgSave = serialize(playBot(MAIN_A, { mapId: 'ausgeschoepft', rules: 'campaign', spend: true, untilWave: 10 }));
const labSave = serialize((() => {
  const s = playBot(SOLID, { mapId: 'kohlental', rules: 'campaign', spend: true, untilWave: 6 });
  s.fp = 999;
  return s;
})());

const scenarios = [
  // QA 04.12.: „Neu: Bergpass“ over „Auswahl aufheben“. Every map: the stage card open (via the wave button), a tool picked.
  ...CONFIG.campaign.order.map((map) => ({ id: `${map}-card-tool`, map, run: async (p) => {
    await p.evaluate(() => document.querySelector('.wave-btn')?.click());
    await p.waitForTimeout(300);
    await p.evaluate(() => window.__game.pick('depot'));
  } })),
  // QA 04.12.: the ghost depot „✓ Bauen ● 40“ over the chips.
  { id: 'kohlental-ghost', map: 'kohlental', run: async (p) => {
    await p.evaluate(() => window.__game.pick('depot'));
    const t = await p.evaluate(() => window.__game.tileAt?.(13, 6));
    if (t) await p.touchscreen.tap(t[0], t[1]);
  } },
  // QA 05.12.: a toast over „Zeigen ›“ (Ausgeschöpft W10).
  { id: 'ausg-w10', save: ausgSave, run: async (p) => { await p.evaluate(() => window.__game.toast?.('Rang: Veteran · Armbrust (12, 7)')); } },
  { id: 'ausg-w10-wave', save: ausgSave, run: async (p) => {
    await p.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
    await p.waitForTimeout(2500);
  } },
  // QA 05.12.: the toast „Erforscht“ on the edge of the research window.
  { id: 'kohlental-research', save: labSave, run: async (p) => {
    await p.evaluate(() => document.querySelector('.tech-btn')?.click());
    await p.waitForTimeout(500);
    await p.evaluate(() => window.__game.toast?.('Erforscht: Fließband'));
  } },
];

const server = await startServer(0);
const browser = await pw.chromium.launch();
let bad = 0;
try {
  for (const sc of scenarios) {
    const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1, hasTouch: true });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(({ save }) => {
      localStorage.clear();
      if (save) localStorage.setItem('supply-line:save', save);
      localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: { kohlental: { normal: 3 } } }));
    }, { save: sc.save ?? null });
    await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
    await page.waitForFunction(() => !!window.__game);
    if (sc.save) await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
    else await page.evaluate(([m]) => window.__game.start(m, 'normal'), [sc.map]);
    await page.waitForTimeout(4000);
    await sc.run(page);
    await page.waitForTimeout(600);
    const hits = await page.evaluate(coverCheck);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${sc.id}.png` });
    bad += hits.length;
    console.log(`${sc.id.padEnd(20)} ${hits.length ? hits.map((x) => `\n  ${x.what} ← ${x.by} @${x.at}`).join('') : 'frei'}${errors.length ? ' ERR ' + errors.join(' | ') : ''}`);
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;
