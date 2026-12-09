// Art check J1 „Die lange Schicht“: the same endless match (Eisenkessel, bot BOTH_E) at endless wave 5 (Abend) and 25
// (Tiefe Nacht) side by side in one picture – a tester should say without text which one is later.
// node games/supply-line/tests/shot-shift.mjs <out.png> [lang] [mapId bots BOT]
// SHOT_CHIP=1: instead the moment the milestone window after endless wave 30 closes (chip under the wave bar, glide).
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { waveCount } from '../src/sim/waves.js';
import { playBot } from './helpers.js';

const [out = 'shift.png', lang = 'de', mapId = 'eisenkessel', botFile = './bots-eisen.js', botName = 'BOTH_E'] = process.argv.slice(2);
const bots = await import(botFile);
const base = playBot(bots[botName], { mapId, rules: 'campaign', spend: true, endless: true, untilWave: 18 });
const saveAt = (held, offer = false) => {
  const s = structuredClone(base);
  s.wave = waveCount(s) + held;
  s.phase = 'build';
  s.milestoneOffer = offer ? { wave: held, ids: ['piecework', 'warBonds', 'bounty'] } : null;
  return serialize(s);
};

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
const errors = [];
async function shot(save, chip) {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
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
  if (chip) {
    await page.locator('.mile-chip:not(.hidden)').click({ timeout: 5000 });
    await page.evaluate(() => document.querySelector('.milestone-card')?.click());
    await page.waitForTimeout(1500);
  }
  const buf = await page.screenshot();
  const info = await page.evaluate(() => ({ goal: document.querySelector('#hud-goal')?.textContent, chip: document.querySelector('.shift-chip.show')?.textContent ?? null }));
  await page.close();
  return { buf, info };
}
try {
  if (process.env.SHOT_CHIP) {
    const a = await shot(saveAt(30, true), true);
    (await import('node:fs')).writeFileSync(out, a.buf);
    console.log('chip', JSON.stringify(a.info));
  } else {
    const a = await shot(saveAt(5));
    const b = await shot(saveAt(25));
    const page = await browser.newPage({ viewport: { width: 1180, height: 410 }, deviceScaleFactor: 1 });
    const src = (x) => `data:image/png;base64,${x.buf.toString('base64')}`;
    await page.setContent(`<body style="margin:0;display:flex;background:#000"><img src="${src(a)}" style="width:590px"><img src="${src(b)}" style="width:590px"></body>`);
    await page.waitForTimeout(200);
    await page.screenshot({ path: out });
    console.log('left', JSON.stringify(a.info), 'right', JSON.stringify(b.info));
  }
  console.log(`errors: ${errors.length ? errors.join(' | ') : 'none'}`);
} finally {
  await browser.close();
  server.close();
}
