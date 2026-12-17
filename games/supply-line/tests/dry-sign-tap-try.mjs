// POLISH (QA 16.12., Gletscher W20): after „Zeigen ›“ a tap on a ⚠ sign of an empty tower opens that tower's panel.
// Plays the Salzküste bot to a wave, selects a tower the forecast sees empty, taps „Zeigen ›“, then taps the ⚠ sign.
// node games/supply-line/tests/dry-sign-tap-try.mjs [wave] [lang]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ACID_S } from './bots-salz.js';

const [wave = '22', lang = 'de'] = process.argv.slice(2);
const s = playBot(ACID_S, { untilWave: Number(wave), mapId: 'salzkueste', rules: 'campaign', spend: true, grow: true });
s.mode = 'campaign';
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
  await page.waitForTimeout(6000);
  const ids = await page.evaluate(() => window.__game.state.buildings.filter((b) => b.type === 'crossbow').map((b) => b.id));
  let shown = false;
  for (const id of ids) {
    await page.evaluate((id) => window.__game.select(id), id);
    await page.waitForTimeout(150);
    const btn = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /(Zeigen|zeigen|Show|show) ›/.test(x.textContent.trim()) && x.offsetParent); if (b) b.click(); return !!b; });
    if (btn) { shown = true; break; }
  }
  console.log("Zeigen › found:", shown, await page.evaluate(() => [...document.querySelectorAll("button")].filter((x) => x.offsetParent && /›/.test(x.textContent)).map((x) => x.textContent.trim()).join(" | ")));
  await page.waitForTimeout(1500);
  const signs = await page.evaluate(() => window.__game.labels().filter((l) => l.text.startsWith('⚠')).map((l) => ({ ...l })));
  console.log('⚠ signs:', signs.length, signs[0] ? `${signs[0].text} chip=${signs[0].chip}` : '');
  const panel = () => page.evaluate(() => { const e = document.querySelector('.line.ammo'); return !!e?.offsetParent && e.closest('.panel, [class*=panel]')?.textContent.slice(0, 40); });
  console.log('panel before tap:', await panel());
  if (signs[0]) {
    const l = signs[0];
    await page.touchscreen.tap((l.left + l.right) / 2, (l.top + l.bottom) / 2);
    await page.waitForTimeout(400);
    console.log('panel after tap on ⚠:', await panel());
  }
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
