// POLISH 2 (QA 05.12., Hafenfestung 1180 × 820): „Zurück zum Spiel“ stays visible in a tall research window.
// node games/supply-line/tests/shot-tech-foot.mjs <out.png> [lang] [map]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'tech-foot.png', lang = 'de', map = 'hafenfestung'] = process.argv.slice(2);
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: { kohlental: { normal: 3 } } }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate((m) => window.__game.start(m, 'normal'), map);
  await page.waitForTimeout(1000);
  for (let i = 0; i < 4; i++) { await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click()); await page.waitForTimeout(300); }
  await page.evaluate(() => document.querySelector('.tech-btn')?.click());
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => {
    const p = document.querySelector('.modal .panel');
    const b = [...document.querySelectorAll('.modal .panel button')].find((x) => x.classList.contains('stick-foot'));
    if (!p || !b) return { open: !!p, button: !!b };
    const pr = p.getBoundingClientRect(); const br = b.getBoundingClientRect();
    return { scroll: p.scrollHeight > p.clientHeight, panel: [Math.round(pr.top), Math.round(pr.bottom)], button: [Math.round(br.top), Math.round(br.bottom)], visible: br.top >= pr.top && br.bottom <= pr.bottom + 0.5 };
  });
  console.log(JSON.stringify(info));
  await page.screenshot({ path: out });
  if (errors.length) console.log('errors', errors);
} finally {
  await browser.close();
  server.close();
}
