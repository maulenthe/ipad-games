// ART R1 „Die Welle ist gehalten“: Kohlental (bot SOLID) – the next wave ends, pictures of the moment and Prüfung R
// (20 pictures à 100 ms from the hold: how many differ from the one before, and when the report shows).
// node games/supply-line/tests/shot-held.mjs [out-prefix] [lang] [wave]   → <prefix>-0.5s.png, <prefix>-1.2s.png, <prefix>-2.0s.png
// (a picture takes ≈ 100 ms: the names say when it was asked for)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, SOLID } from './helpers.js';

const [prefix = 'held', lang = 'de', wave = '3'] = process.argv.slice(2);
const s = playBot(SOLID, { untilWave: Number(wave), mapId: 'kohlental', spend: true });
s.mode = 'campaign';
const save = serialize(s);

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
  await page.waitForTimeout(1500);
  // The last enemy is gone: the next tick holds the wave.
  await page.evaluate(() => { const g = window.__game.state; g.spawnQueue.length = 0; g.enemies.length = 0; });
  const t0 = Date.now();
  let prev = null;
  let changed = 0;
  let reportAt = null;
  const shots = { 400: `${prefix}-0.5s.png`, 1100: `${prefix}-1.2s.png`, 2000: `${prefix}-2.0s.png` }; // 2.0 s: chip (QA-Spaß 09.12.)
  for (let i = 1; i <= 20; i++) {
    await page.waitForTimeout(Math.max(0, t0 + i * 100 - Date.now()));
    const ms = i * 100;
    const buf = await page.screenshot(shots[ms] ? { path: shots[ms] } : {});
    if (prev && !buf.equals(prev)) changed++;
    prev = buf;
    if (reportAt == null && await page.evaluate(() => { const c = document.querySelector('.report-chip:not(.hidden)'); return !!c && c.textContent.includes(` ${window.__game.state.wave} `); })) reportAt = Date.now() - t0;
  }
  console.log(`Prüfung R: ${changed} von 19 Bildern ändern sich · Bericht/Chip ab ${reportAt ?? '–'} ms · ${errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors'}`);
  await page.close();
} finally {
  await browser.close();
  server.close();
}
