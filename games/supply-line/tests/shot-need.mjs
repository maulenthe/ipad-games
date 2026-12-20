// Bedarf sichtbar (Gesellschafter 20.12.): new match, a crossbow and a bolt workshop without a chain – every building
// that lacks a good shows it as a red sign, the HUD lists them under „Fehlt gerade“. One picture; `tap` = 1 taps the
// first sign of the HUD row before the picture (the tip with its button), 2 also taps the button of the tip.
// `wave` = 1: the HQ starts without bolts and wave 1 runs (a crossbow stands empty in a wave); 2: wave 1 is played
// fast, the picture shows the build phase before wave 2.
// node games/supply-line/tests/shot-need.mjs [out.png] [lang] [map] [tap] [types] [wave]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'need.png', lang = 'de', map = 'kohlental', tap = '0', types = 'crossbow,boltshop', wave = '0'] = process.argv.slice(2);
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
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  // Build each type on the first free tile next to the HQ that takes it (a player without a plan).
  console.log('built:', await page.evaluate((list) => {
    const g = window.__game;
    const hq = g.state.buildings.find((b) => b.type === 'hq');
    const done = [];
    for (const building of list) {
      search: for (let d = 2; d < 9; d++) for (let dc = -d; dc <= d; dc++) for (let dr = -d; dr <= d; dr++) {
        if (g.dispatch({ type: 'build', building, col: hq.col + dc, row: hq.row + dr }).ok) { done.push(building); break search; }
      }
    }
    return done.join(',');
  }, types.split(',')));
  if (wave === '1') {
    await page.evaluate(() => {
      const g = window.__game;
      for (const b of g.state.buildings) { if (b.type === 'hq') b.store.bolts = 0; if (b.type === 'crossbow') b.input.bolts = 0; }
      g.dispatch({ type: 'startWave' });
    });
  }
  if (wave === '2') { // wave 1 played fast: the build phase before wave 2 (wave order, report chip and „Fehlt gerade“ together)
    await page.evaluate(async () => {
      const { step } = await import('./src/sim/state.js');
      const g = window.__game;
      g.dispatch({ type: 'startWave' });
      while (g.state.phase === 'wave') step(g.state, 0.05);
    });
  }
  await page.waitForTimeout(5000);
  console.log('needs:', await page.evaluate(() => document.querySelector('.lack-bar')?.innerText.replace(/\s+/g, ' ') ?? '-'));
  if (tap !== '0') {
    await page.evaluate(() => document.querySelector('.lack-bar button')?.click());
    await page.waitForTimeout(900);
    console.log('tip:', await page.evaluate(() => document.querySelector('.lack-tip')?.innerText.replace(/\s+/g, ' ') ?? '-'));
  }
  if (tap === '2') {
    await page.evaluate(() => document.querySelector('.lack-tip .btn')?.click());
    await page.waitForTimeout(900);
    console.log('after the button:', await page.evaluate(() => document.querySelector('.chain-plan, .build-bar')?.innerText.replace(/\s+/g, ' ').slice(0, 200) ?? '-'));
  }
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
