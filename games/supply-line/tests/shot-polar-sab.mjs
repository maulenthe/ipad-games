// Art check Polarnacht saboteurs (06.12.): bot BRIDGE_P after wave 8 (build phase, the card „Saboteure am Südpfad“
// is due), then a few seconds into wave 9 (violet ring at the south crossing). Prints the card text and console errors.
// node games/supply-line/tests/shot-polar-sab.mjs <out.png> [lang] [seconds into wave 9]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { BRIDGE_P } from './bots-polar.js';

const [out = 'polar-sab.png', lang = 'de', secs = '0'] = process.argv.slice(2);
const s = playBot(BRIDGE_P, { mapId: 'polarnacht', rules: 'campaign', spend: true, untilWave: 8 });
const save = serialize(s);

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
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  const card = await page.evaluate(() => [...document.querySelectorAll('.panel:not(.hidden), .learn, .learn-card')]
    .map((p) => p.innerText.replace(/\n+/g, ' | ').slice(0, 300)).filter((x) => /Sabot/.test(x)));
  console.log('card', JSON.stringify(card));
  if (Number(secs) > 0) {
    await page.evaluate(() => [...document.querySelectorAll('.panel:not(.hidden) button')].find((b) => /OK|Verstanden|Got it|Weiter/.test(b.textContent))?.click());
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /Welle starten|Start wave/.test(b.textContent))?.click());
    await page.waitForTimeout(Number(secs) * 1000);
  }
  await page.screenshot({ path: out });
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
