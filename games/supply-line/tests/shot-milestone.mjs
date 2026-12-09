// Art check (POLISH 4, QA 06.12.): the milestone window – icons like the build bar, cards of equal height.
// node games/supply-line/tests/shot-milestone.mjs <out.png> [lang] [ids comma-separated]
import { startServer } from '../../../scripts/serve.mjs';

const [out, lang = 'de', list = 'fieldHospital,piecework,bounty'] = process.argv.slice(2);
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
  await page.evaluate(() => window.__game.start('eisenkessel', 'normal'));
  await page.waitForTimeout(800);
  await page.evaluate((ids) => { window.__game.state.milestoneOffer = { wave: 10, ids }; }, list.split(','));
  await page.locator('.mile-chip:not(.hidden)').click({ timeout: 5000 }); // the offer waits as a button
  await page.locator('.milestone-card').first().waitFor({ timeout: 5000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: out });
  const h = await page.locator('.milestone-card').evaluateAll((ns) => ns.map((n) => Math.round(n.getBoundingClientRect().height)));
  console.log(`card heights ${h.join(' · ')} · errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
