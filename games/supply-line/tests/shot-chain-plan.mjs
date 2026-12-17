// Kettenplan mit einem Tipp (Gesellschafter 07.12.): Messingküste at the start with chain B researched, the mortar chosen.
// The missing chain stands as ghosts, the hint offers „Kette bauen“; the script taps it and checks the chain stands.
// node games/supply-line/tests/shot-chain-plan.mjs [out.png] [lang] [tower] [map]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { createState } from '../src/sim/state.js';
import { CONFIG } from '../src/config.js';

const [out = 'chain-plan.png', lang = 'de', tower = 'mortar', map = 'messingkueste'] = process.argv.slice(2);
const s = createState(1, map, 'normal', 'campaign');
for (const c of CONFIG.maps[map].campaign.learn ?? []) s.learned[c.id] = true;
s.tech = { ...s.tech, [CONFIG.buildings[tower].tech]: true };
s.gold = 600;
s.wave = 2; // a running match (the menu offers „Weiterspielen“)
s.countdown = 60;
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
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, stars: {} }));
  }, { save });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.evaluate((tw) => window.__game.pick(tw), tower);
  await page.waitForTimeout(800);
  const read = () => page.evaluate(() => document.querySelector('.tool-plan:not(.hidden)')?.textContent ?? null);
  console.log('plan', await read());
  // POLISH QA 17.12. (Nordlager W4, flak): the button stood past the right edge of the plan.
  console.log('overflow px', await page.evaluate(() => {
    const p = document.querySelector('.tool-plan')?.getBoundingClientRect();
    const b = document.querySelector('.tool-plan .plan-go')?.getBoundingClientRect();
    const g = document.querySelector('.tool-plan .plan-go');
    return p && b ? [Math.round(b.right - p.right), g.scrollWidth - g.clientWidth] : null; // [past the plan, text past the button]
  }));
  await page.screenshot({ path: out });
  const n0 = await page.evaluate(() => window.__game.state.buildings.length);
  await page.evaluate(() => document.querySelector('.tool-plan .plan-go')?.click());
  await page.waitForTimeout(1500);
  console.log('built', (await page.evaluate(() => window.__game.state.buildings.length)) - n0, 'plan after', await read());
  // QA-SOFORT 17.12. (Nordlager W4): after the chain an air tower stands pinned with „✓ Bauen“.
  console.log('confirm after', await page.evaluate(() => document.querySelector('button.confirm:not(.hidden)')?.innerText.replace(/\s+/g, ' ') ?? null));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
