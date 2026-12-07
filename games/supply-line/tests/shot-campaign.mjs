// Art check H2 (Art 05.12.): screenshot of the campaign (Feldzug) with the first n maps won on Normal.
// node games/supply-line/tests/shot-campaign.mjs <won> <out.png> [width] [height] [lang] [threeStars]
// Example: node games/supply-line/tests/shot-campaign.mjs 7 /tmp/camp.png 1180 820 de 3
// threeStars = how many of the won maps have all 3 stars (the first ones). Prints the net size and console errors.
import { startServer } from '../../../scripts/serve.mjs';
import { CONFIG } from '../src/config.js';

const [won = '7', out = 'camp.png', width = '1180', height = '820', lang = 'de', full = '3'] = process.argv.slice(2);
const order = CONFIG.campaign.order;
const stars = Object.fromEntries(order.slice(0, Number(won)).map((id, i) => [id, {
  normal: { win: true, lives: i < Number(full) || i % 2 === 0, challenge: i < Number(full) },
}]));

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: Number(width), height: Number(height) }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(({ stars }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars, diffChosen: true, difficulty: 'normal' }));
  }, { stars });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /^(Kampagne|Campaign)/.test(x.textContent.trim()));
    b?.click();
  });
  await page.waitForTimeout(1500);
  // PICK=<mapId>: tap this map in the net first (POLISH 4: the delivery arrow, the points line of its card).
  if (process.env.PICK) { await page.evaluate((id) => document.querySelector(`.camp-net [data-map="${id}"], .camp-net button[data-id="${id}"]`)?.click(), process.env.PICK); await page.waitForTimeout(900); }
  const size = await page.evaluate(() => {
    const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return `${Math.round(b.width)}×${Math.round(b.height)}`; };
    return { net: r('.camp-net'), bar: r('.camp-bar'), head: r('.camp-head') };
  });
  // CHIPS=1 (POLISH 4): tap every map and list chips or card lines that are cut.
  if (process.env.CHIPS) {
    const cut = await page.evaluate(async () => {
      const bad = [];
      for (const b of document.querySelectorAll('.camp-net .net-node')) {
        b.click();
        await new Promise((r) => setTimeout(r, 60));
        for (const e of document.querySelectorAll('.camp-bar .modifier-choice:not(.hidden), .camp-bar .rec, .camp-bar .card-title')) {
          if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) bad.push(`${b.dataset.map}: ${e.textContent.trim()}`);
        }
      }
      return bad;
    });
    console.log(cut.length ? `cut: ${cut.join(' | ')}` : 'cut: none');
  }
  await page.screenshot({ path: out });
  console.log(`net ${size.net}, bar ${size.bar}, head ${size.head}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
