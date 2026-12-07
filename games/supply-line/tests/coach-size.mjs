// Art check (ART H4.2, POLISH 1, 07.12.): every tutorial card fits 330 × 190 px at 1180 × 820, German and English.
// Fills the coach card with the text of each step (and its `then` text) and measures it. Exit code 1 if one is too big.
// node games/supply-line/tests/coach-size.mjs
import { startServer } from '../../../scripts/serve.mjs';

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const MAX = { w: 330, h: 190 };
let bad = 0;
const server = await startServer(0);
const browser = await pw.chromium.launch();
for (const lang of ['de', 'en']) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } });
  await page.addInitScript(() => { localStorage.clear(); localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 0, tipsSeen: {} })); });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => window.__game.start('kohlental', 'normal'));
  await page.locator('.coach:not(.hidden)').waitFor();
  const res = await page.evaluate(async () => {
    const { CONFIG } = await import('./src/config.js');
    const { t } = await import('./src/i18n.js');
    const c = document.querySelector('.coach');
    const out = [];
    const variants = [];
    CONFIG.tutorial.steps.forEach((s, i) => { variants.push([i, s.title, s.text, s.next, i === CONFIG.tutorial.steps.length - 1]); if (s.then?.text) variants.push([i + 'b', s.title, s.then.text, s.next, false]); });
    for (const [i, title, text, next, last] of variants) {
      const tt = c.querySelector('.coach-title'); tt.textContent = title ?? ''; tt.classList.toggle('hidden', !title);
      c.querySelector('.coach-main p').textContent = text;
      const nb = c.querySelector('.coach-next'); nb.textContent = next ?? ''; nb.classList.toggle('hidden', !next);
      c.querySelector('.coach-skip').classList.toggle('hidden', !!last);
      const b = c.getBoundingClientRect();
      out.push([i, Math.round(b.width), Math.round(b.height)]);
    }
    return out;
  });
  const over = res.filter(([, w, h]) => w > MAX.w || h > MAX.h);
  bad += over.length;
  console.log(lang, res.map(([i, , h]) => `${i}:${h}`).join(' '), over.length ? `– zu groß: ${over.map((x) => x[0]).join(', ')}` : '– ok');
  await page.close();
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
