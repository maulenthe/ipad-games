// POLISH (QA 08.–14.12.): long tower names and long warnings take two lines instead of „Säurewer…“ / „8 enem…“.
// Plays Salzküste to a wave, opens the acid sprayer, then the bolt workshop, and shows a long warning card.
// node games/supply-line/tests/shot-cut-text.mjs [out-prefix] [lang] [wave]
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';
import { ACID_S } from './bots-salz.js';

const [out = 'cut-text', lang = 'de', wave = '12'] = process.argv.slice(2);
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
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true, locale: lang === 'de' ? 'de-DE' : 'en-US' });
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
  await page.waitForTimeout(500);
  // the warning card with the longest short line QA saw (W21, English) – the card itself comes from ui.js
  const long = lang === 'de' ? ['5× Armbrust leer – 8 Gegner an der ersten Reihe vorbei', 'Baue eine zweite Bolzenwerkstatt am Sägewerk'] : ['5× Crossbow empty – 8 enemies past the first row', 'Build a second bolt workshop at the sawmill'];
  await page.evaluate((long) => { const a = document.querySelector('.alert'); a.classList.remove('hidden'); a.querySelector('.alert-t').innerHTML = `<b>⚠ ${long[0]}</b><small>${long[1]}</small>`; }, long);
  for (const type of ['acidSprayer', 'boltshop']) {
    const id = await page.evaluate((type) => window.__game.state.buildings.find((b) => b.type === type)?.id, type);
    if (id == null) { console.log(`no ${type}`); continue; }
    await page.evaluate((id) => window.__game.select(id), id);
    await page.waitForTimeout(400);
    const title = await page.evaluate(() => { const b = document.querySelector('.info-title b'); return b ? { text: b.textContent, cut: b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1, h: b.clientHeight } : null; });
    console.log(type, JSON.stringify(title));
    await page.screenshot({ path: `${out}-${type}.png` });
  }
  const alert = await page.evaluate(() => [...document.querySelectorAll('.alert .alert-t > *')].map((x) => ({ cut: x.scrollHeight > x.clientHeight + 1, h: x.clientHeight })));
  console.log('alert', JSON.stringify(alert));
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
