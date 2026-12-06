// ART J3 check: screenshot of the daily order window (telegram), 1180 × 820.
// node games/supply-line/tests/shot-daily.mjs <out.png> [lang]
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
    const stars = { kohlental: { normal: { win: true, lives: true } } };
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars,
      best: { kohlental: { normal: { wave: 12, won: true, lives: 14, total: 12 } } } }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.locator('.title-btn', { hasText: lang === 'en' ? 'Daily order' : 'Tagesbefehl' }).first().click();
  await page.waitForTimeout(400);
  await page.screenshot({ path: out });
  console.log(`errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
