// Kette G (Gesellschafter 20.12.): Eisenkessel with the research „Kette G“ – a sawmill, a colliery, a powder mill and
// two cannons near the HQ, wave 1 running. One picture (the build bar tab „Türme“ is open).
// node games/supply-line/tests/shot-chain-g.mjs [out.png] [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'chain-g.png', lang = 'de'] = process.argv.slice(2);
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
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: { kohlental: { normal: { win: true } } } }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('eisenkessel', 'normal'));
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) await page.evaluate(() => document.querySelector('.unlock-card:not(.hidden) .btn.primary, .card .btn.primary, .modal .btn.primary')?.click());
  console.log('built:', await page.evaluate(async () => {
    const { step } = await import('./src/sim/state.js');
    const g = window.__game;
    g.state.tech.chainG = true;
    g.state.gold = 2000;
    const hq = g.state.buildings.find((b) => b.type === 'hq');
    const done = [];
    for (const building of ['sawmill', 'colliery', 'depot', 'colliery', 'powdermill', 'cannon', 'cannon']) {
      search: for (let d = 1; d < 14; d++) for (let dc = -d; dc <= d; dc++) for (let dr = -d; dr <= d; dr++) {
        if (g.dispatch({ type: 'build', building, col: hq.col + dc, row: hq.row + dr }).ok) { done.push(building); break search; }
      }
    }
    g.dispatch({ type: 'startWave' });
    for (let i = 0; i < 20 * 16; i++) step(g.state, 0.05);
    return `${done.join(',')} · powder ${g.state.stats.made.powder ?? 0} · shots ${g.state.buildings.filter((b) => b.type === 'cannon').map((b) => b.shots).join('/')}`;
  }));
  await page.evaluate(() => [...document.querySelectorAll('.build-tabs .tab')].find((x) => /Türme|Towers/.test(x.textContent))?.click());
  await page.waitForTimeout(800);
  console.log('bar:', await page.evaluate(() => [...document.querySelectorAll('.build-bar button, .buildbar button')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' | ').slice(0, 300)));
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
