// Art check (ART H4.4, POLISH 1, 07.12.): a stage card that opens a building points at its button with the finder.
// Kohlental after wave 5: card „Neu: Labor und Forschung“, finder on „Labor“ (or its tab).
// node games/supply-line/tests/shot-learn-spot.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [out, lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, tipsOn: false }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('kohlental', 'normal'));
  await page.waitForTimeout(800); // the start view and its messages settle first
  await page.evaluate(() => {
    const s = window.__game.state;
    for (const id of ['network', 'veterans', 'upgrade']) s.learned[id] = true;
    s.wave = 5;
    s.phase = 'build';
  });
  await page.locator('.unlock-card:not(.hidden)').waitFor({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(600);
  await page.screenshot({ path: out });
  const r = await page.evaluate(() => {
    const box = (q) => { const n = document.querySelector(q); if (!n || n.classList.contains('hidden')) return null; const b = n.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map(Math.round).join(','); };
    return { card:document.querySelector('.unlock-card:not(.hidden) b')?.textContent ?? null, spot: box('.learn-spot'), rules: window.__game.state.rules };
  });
  console.log(`card ${r.card} · finder ${r.spot} · rules ${r.rules} · errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
