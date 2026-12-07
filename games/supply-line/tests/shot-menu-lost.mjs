// POLISH 4 (QA 03.12., Hauptmenü nach einer Niederlage): screenshot of the main menu with a lost match behind it.
// node games/supply-line/tests/shot-menu-lost.mjs <out.png> [lang] [mapId]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';

const [out, lang = 'de', mapId = 'rostfluss'] = process.argv.slice(2);
const s = playBot([], { mapId, rules: 'campaign', spend: true });
const save = serialize(s);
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
  await page.addInitScript(({ save }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: { kohlental: { normal: 3 } }, best: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.waitForTimeout(1200);
  const info = await page.evaluate(() => [...document.querySelectorAll('.title button')].map((b) => b.textContent.trim()).join(' | '))
    + await page.evaluate(() => { const l = document.querySelector('.title-last'); return l ? ` (line ${l.offsetHeight} px${l.scrollWidth > l.clientWidth + 1 || l.scrollHeight > l.clientHeight + 1 ? ', CUT' : ''})` : ''; });
  await page.screenshot({ path: out });
  console.log(`${s.phase} W${s.wave}: ${info}; errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
