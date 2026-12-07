// POLISH 1 (CEO 03.12.): „Überspringen“ in the tutorial asks once – the armed button fits the coach card.
// node games/supply-line/tests/shot-skip-arm.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'skip-arm.png', lang = 'de'] = process.argv.slice(2);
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
  await page.addInitScript(() => localStorage.clear());
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('kohlental', 'normal'));
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('.coach-skip')?.click());
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => {
    const b = document.querySelector('.coach-skip');
    const c = document.querySelector('.coach');
    const r = b.getBoundingClientRect(); const cr = c.getBoundingClientRect();
    return { text: b.textContent, armed: b.classList.contains('armed'), fits: r.right <= cr.right + 0.5 && r.left >= cr.left - 0.5, over: b.scrollWidth > b.clientWidth + 1, tut: window.__game.meta?.tutorial };
  });
  console.log(JSON.stringify(info));
  await page.screenshot({ path: out });
  if (errors.length) console.log('errors', errors);
} finally {
  await browser.close();
  server.close();
}
