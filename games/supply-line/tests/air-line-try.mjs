// POLISH (QA 17.12., Kohlental W10): with the wave preview open, is the red air line (flyers' route) left of the panel?
// node games/supply-line/tests/air-line-try.mjs [wave] [lang] [map] [shot.png]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, LAB_K } from './helpers.js';
// Kohlental airway (maps-chapter1.js): col 19 down to row 20, then east.

const [wave = '9', lang = 'de', mapId = 'kohlental', shot = ''] = process.argv.slice(2);
const s = playBot(LAB_K, { untilWave: Number(wave), mapId, rules: 'campaign', spend: true, grow: true });
s.mode = 'campaign';
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true, locale: lang === 'de' ? 'de-DE' : 'en-US' });
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save: serialize(s) });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1500);
  const look = () => page.evaluate(() => {
    const g = window.__game, c = g.cam;
    const p = document.querySelector('.preview:not(.hidden)')?.getBoundingClientRect();
    const pts = [[19, 0], [19, 10], [19, 19], [29, 19], [39, 19]].map(([x, y]) => g.tileAt(x, y).map(Math.round));
    const st = g.state;
    return { camx: Math.round(g.cam.x), wave: st.wave, phase: st.phase, learned: !!st.learned?.airway, sel: document.querySelector('.info:not(.hidden)') ? 'info' : '', open: !!p, panelLeft: p ? Math.round(p.left) : null, zoom: +c.zoom.toFixed(2), pts: pts.map((q) => q.join(',')).join(' '), cards: [...document.querySelectorAll('.card:not(.hidden) b, .modal b')].map((b) => b.textContent).slice(0, 2).join(' | ') };
  });
  console.log('loaded', JSON.stringify(await look()));
  await page.evaluate(() => document.querySelector('.preview-mini:not(.hidden)')?.click());
  await page.waitForTimeout(2500);
  console.log('preview', JSON.stringify(await look()));
  console.log('hidden', await page.evaluate(async () => {
    const { airHidden } = await import('./src/airview.js');
    const { getMap } = await import('./src/sim/map.js');
    const g = window.__game, p = document.querySelector('.preview').getBoundingClientRect();
    const free = { left: 12, top: document.querySelector('.hud-bar').getBoundingClientRect().bottom + 12, right: g.cam.viewW, bottom: document.querySelector('.build-bar').getBoundingClientRect().top - 12 };
    return JSON.stringify({ hid: airHidden(g.state, getMap(g.state.mapId), g.cam, p, free), free, p: [p.left, p.top, p.right, p.bottom].map(Math.round), ui: document.querySelector('#ui').className });
  }));
  if (shot) await page.screenshot({ path: shot });
} finally {
  await browser.close();
  server.close();
}
