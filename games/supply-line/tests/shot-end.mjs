// Art check H3 (Ende-Bildschirm): screenshot of the end window 2.5 s after it opens, 1180 × 820.
// node games/supply-line/tests/shot-end.mjs <mapId> <botModule|-> <botName|-> <out.png> [lang] [difficulty]
// botModule "-" = no orders (the defence is empty: a defeat). Example (chapter I won):
// node games/supply-line/tests/shot-end.mjs eisenkessel ./bots-eisen.js BOTH_E /tmp/end.png
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot } from './helpers.js';

const [mapId, mod, botName, out, lang = 'de', difficulty = 'normal'] = process.argv.slice(2);
const orders = mod === '-' ? [] : (await import(new URL(mod, import.meta.url)))[botName];
const s = playBot(orders, { mapId, rules: 'campaign', spend: true, difficulty });
// SHOT_ENDLESS=1 (QA 06.12., Säule 7): the won match lost later in the endless – milestones and Dauerforschung chosen.
if (process.env.SHOT_ENDLESS) Object.assign(s, { endless: true, phase: 'lost', lives: 0, wave: s.wave + 13, milestones: ['fieldHospital', 'warBonds'], techLevel: { gunnery: 2, output: 1 } });
// SHOT_SAVE=<file> (POLISH 15.12.): a state saved as JSON by a measuring script takes the place of the bot match.
if (process.env.SHOT_SAVE) Object.assign(s, JSON.parse((await import('node:fs')).readFileSync(process.env.SHOT_SAVE, 'utf8')));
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
  // SHOT_BEST=<points>: an earlier record on this map (SLC-003.2: the end stage shows the record stamp).
  const best = process.env.SHOT_BEST ? { [mapId]: { [difficulty]: { wave: 15, won: true, lives: 1, total: 15, points: Number(process.env.SHOT_BEST) } } } : undefined;
  await page.addInitScript(({ save, best }) => {
    localStorage.clear();
    localStorage.setItem('supply-line:save', save);
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: {}, best }));
  }, { save, best });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue|Letzte Partie|Last match/i.test(x.textContent));
    b?.click();
  });
  await page.waitForSelector('.panel.end', { timeout: 5000 }).catch(async (e) => { console.log(await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => b.textContent.trim()).filter(Boolean).join(' | '))); throw e; });
  await page.waitForTimeout(2500);
  const fit = await page.evaluate(() => { const p = document.querySelector('.panel.end'); return { h: p.offsetHeight, sh: p.scrollHeight, scroll: p.scrollHeight > p.clientHeight + 3 }; });
  await page.screenshot({ path: out });
  console.log(`${s.phase} W${s.wave} ♥${s.lives}, panel ${fit.h} px (content ${fit.sh})${fit.scroll ? ' (scrolls)' : ''}, errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
