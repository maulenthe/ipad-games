// Art check (ART H4, Art 06.12.): the tutorial card and finder at a step of the first match on Kohlental.
// node games/supply-line/tests/shot-tutorial.mjs <out.png> [step 0-based] [lang] [tapBuild 0|1]
import { startServer } from '../../../scripts/serve.mjs';

const [out, step = '1', lang = 'de', tapBuild = '0'] = process.argv.slice(2);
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
  await page.addInitScript(({ step }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: step, tipsSeen: {} }));
  }, { step: Number(step) });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('kohlental', 'normal'));
  await page.locator('.coach:not(.hidden)').waitFor();
  if (tapBuild === '1') await page.locator('.spot:not(.hidden)').evaluate((n) => n.getBoundingClientRect()).then((r) => page.mouse.click(r.x + r.width / 2, r.y + r.height / 2));
  await page.waitForTimeout(900);
  await page.screenshot({ path: out });
  const label = await page.locator('.coach-step').innerText();
  console.log(`coach ${label}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
