// Check probe Werk-Vorrang (Frostsee): bot without Vorrang to wave 7 (foundry built first), the flak works selected.
// Shows the ★ row with „Eisen geht zuerst an: Gießerei“, taps ★ and prints the note. Console errors at the end.
// node games/supply-line/tests/shot-steer.mjs <out.png> [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { FLAK_F_NOSTEER } from './bots-frost.js';

const [out = 'steer.png', lang = 'de'] = process.argv.slice(2);
const s = playBot(FLAK_F_NOSTEER, { mapId: 'frostsee', rules: 'campaign', spend: true, untilWave: 7 });
const works = s.buildings.find((b) => b.type === 'flakworks');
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
  await page.waitForTimeout(700);
  await page.evaluate(([id, x, y]) => { const g = window.__game; g.cam.zoom = 1.4; g.cam.x = x; g.cam.y = y; g.select(id); },
    [works.id, (works.col + 0.5) * 48, (works.row + 0.5) * 48]);
  await page.waitForTimeout(500);
  const read = () => page.evaluate(() => ({
    note: document.querySelector('.steer-note')?.textContent ?? null,
    step: document.querySelector('.pgap')?.textContent ?? null,
    warn: !!document.querySelector('.steer-note.warn'),
    star: document.querySelector('.prio-row .btn.prio')?.textContent ?? null,
    frost: [...document.querySelectorAll('.line')].map((l) => l.textContent).find((x) => /Frost/.test(x)) ?? null,
    scroll: (() => { const p = document.querySelector('.panel.info, .info'); return p ? p.scrollHeight > p.clientHeight + 1 : null; })(),
  }));
  console.log('before', JSON.stringify(await read()));
  await page.screenshot({ path: out });
  await page.tap('.prio-row .btn.prio');
  await page.waitForTimeout(400);
  console.log('after ', JSON.stringify(await read()), 'prio', await page.evaluate((id) => window.__game.state.buildings.find((b) => b.id === id).prio, works.id));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
