// Flugzeuge erklären (Gesellschafter 20.12.): the match played fast to the build phase two waves before the first air
// wave – the lesson opens on the coach card. Pictures: step 1 (finder at the air line), step 3 (the tower to build) and
// the map after the last button; prints the three texts, the warning row of the preview and what the button pins.
// node games/supply-line/tests/shot-airlesson.mjs [out-prefix] [lang] [map]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'airlesson', lang = 'de', map = 'kohlental'] = process.argv.slice(2);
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate((m) => window.__game.start(m, 'normal'), map);
  await page.waitForTimeout(1200);
  const close = async () => { for (let i = 0; i < 4; i++) await page.evaluate(() => document.querySelector('.unlock-card:not(.hidden) .btn.primary, .card .btn.primary, .modal .btn.primary')?.click()); };
  await close();
  // Plays to the build phase two waves before the first air wave (lives stay high: only the lesson is under test).
  const at = await page.evaluate(async () => {
    const { step } = await import('./src/sim/state.js');
    const { CONFIG } = await import('./src/config.js');
    const { firstAir } = await import('./src/airlesson.js');
    const g = window.__game;
    const dt = 1 / CONFIG.sim.tickRate;
    g.state.lives = 900;
    for (const [building, col, row] of [['sawmill', 11, 7], ['boltshop', 10, 9], ['crossbow', 9, 5], ['crossbow', 8, 10], ['crossbow', 7, 6]]) g.dispatch({ type: 'build', building, col, row });
    const until = firstAir(g.state).wave - 2;
    while (!(g.state.wave === until && g.state.phase === 'build')) { if (g.state.phase === 'build') g.dispatch({ type: 'startWave' }); step(g.state, dt); }
    return until;
  });
  console.log('build phase after wave', at);
  for (let i = 0; i < 6; i++) { await page.waitForTimeout(900); await close(); }
  const card = () => page.evaluate(() => { const c = document.querySelector('.coach:not(.hidden)'); return c ? c.innerText.replace(/\s+/g, ' ') : '-'; });
  console.log('step 1:', await card());
  console.log('preview:', await page.evaluate(() => { document.querySelector('.preview-mini')?.click(); return document.querySelector('.preview .ahead')?.innerText.replace(/\s+/g, ' ') ?? '-'; }),
    '|', await page.evaluate(() => document.querySelector('.preview .ahead + .new-line')?.innerText ?? '-'));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${out}-1.png` });
  await page.evaluate(() => document.querySelector('.coach-next')?.click());
  await page.waitForTimeout(700);
  console.log('step 2:', await card());
  await page.evaluate(() => document.querySelector('.coach-next')?.click());
  await page.waitForTimeout(1200);
  console.log('step 3:', await card());
  console.log('finder:', await page.evaluate(() => { const f = document.querySelector('.spot:not(.learn-spot)'); return f ? `${f.className} ${f.style.transform} ${f.style.width}` : '-'; }));
  await page.screenshot({ path: `${out}-3.png` });
  await page.evaluate(() => document.querySelector('.coach-next')?.click());
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}-after.png` });
  console.log('after the last button: card', await card(), '| confirm', await page.evaluate(() => document.querySelector('button.confirm:not(.hidden)')?.innerText.replace(/\s+/g, ' ') ?? '-'),
    '| seen', await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('supply-line:meta')).tipsSeen).filter((k) => k.startsWith('lesson')).join()));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
