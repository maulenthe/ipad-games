// QA 07.12. check: first victory on Leicht (Kohlental), Feldzug opened on Normal. Shows the won map with faint
// stars and „auf Leicht“, prints meta.diffChosen after opening (must stay false) and the menu's next map.
// node games/supply-line/tests/shot-ride-stars.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'ride.png', lang = 'de'] = process.argv.slice(2);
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
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, diffChosen: false, difficulty: 'normal',
      stars: { kohlental: { easy: { win: true, lives: true, challenge: false } } } }));
  });
  const url = `http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`;
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /^(Kampagne|Campaign)/.test(x.textContent.trim()))?.click());
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelector('.camp-net [data-map="kohlental"]')?.click());
  await page.waitForTimeout(600);
  const info = await page.evaluate(() => ({
    chosen: JSON.parse(localStorage.getItem('supply-line:meta')).diffChosen,
    total: document.querySelector('.camp-stars')?.textContent,
    card: document.querySelector('.camp-bar .card-stars')?.textContent,
  }));
  await page.screenshot({ path: out });
  await page.goto(url);
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(800);
  const menu = await page.evaluate(() => document.body.innerText.match(/(Nächste Karte|Next map)[^\n]*\n?[^\n]*/)?.[0] ?? '');
  console.log(`diffChosen ${info.chosen}, total ${info.total}, card ${info.card}, menu „${menu.replace(/\n/g, ' | ')}“, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
