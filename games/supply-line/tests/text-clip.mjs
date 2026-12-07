// POLISH 3 „Wellen-Vorschau abgeschnitten“ (QA 04.12.): prints every text that runs out of its box (scrollWidth >
// clientWidth + 1) in the open wave preview (Hafenfestung W10) and in the cableway panel (Bergpass), German and English.
// node games/supply-line/tests/text-clip.mjs   (SHOT=dir: one picture per case)
import { startServer } from '../../../scripts/serve.mjs';
import { serialize } from '../src/sim/save-format.js';
import { playBot, LAB_K } from './helpers.js';
import { ALL_H } from './bots-hafen.js';

const hafen = playBot(ALL_H, { mapId: 'hafenfestung', rules: 'campaign', spend: true, untilWave: 9 });
const berg = playBot([...LAB_K.slice(0, 40), ['cableway', 11, 13], ...LAB_K.slice(40)], { mapId: 'bergpass', rules: 'campaign', spend: true, untilWave: 13 });
const cable = berg.buildings.find((b) => b.type === 'cableway');
const cases = [
  { id: 'hafen-preview', save: serialize(hafen), open: async (p) => { await p.evaluate(() => document.querySelector('.preview-mini')?.click()); } },
  { id: 'berg-cableway', save: serialize(berg), open: async (p) => { await p.evaluate((id) => window.__game.select(id), cable?.id); } },
  { id: 'berg-preview', save: serialize(berg), open: async (p) => { await p.evaluate(() => document.querySelector('.preview-mini')?.click()); } },
];

let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
let bad = 0;
try {
  for (const lang of ['de', 'en']) {
    for (const c of cases) {
      const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(({ save }) => {
        localStorage.clear();
        localStorage.setItem('supply-line:save', save);
        localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true } }));
      }, { save: c.save });
      await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
      await page.waitForFunction(() => !!window.__game);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Weiterspielen|Continue/.test(x.textContent))?.click());
      await page.waitForTimeout(1200);
      await c.open(page);
      await page.waitForTimeout(700);
      const cut = await page.evaluate(() => {
        const out = [];
        for (const e of document.querySelectorAll('#ui *')) {
          if (!e.childNodes.length || e.closest('.hidden')) continue;
          const cs = getComputedStyle(e);
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.overflow === 'visible' && cs.textOverflow !== 'ellipsis') continue;
          if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
          if (e.scrollWidth > e.clientWidth + 1) out.push(`${e.className || e.tagName}: „${e.textContent.trim().slice(0, 60)}“ (${e.scrollWidth} > ${e.clientWidth})`);
        }
        return out;
      });
      const open = await page.evaluate(() => [...document.querySelectorAll('.preview, .info')].filter((e) => !e.classList.contains('hidden') && e.getBoundingClientRect().height > 40)
        .map((e) => `${e.className.split(' ')[0]}:${e.textContent.trim().slice(0, 30)}`).join(' | '));
      console.log(`  open: ${open || '–'}`);
      if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/${c.id}-${lang}.png` });
      bad += cut.length;
      console.log(`${c.id}-${lang} ${cut.length ? cut.map((x) => `\n  ${x}`).join('') : 'ganz'}${errors.length ? ' ERR ' + errors.join(' | ') : ''}`);
      await page.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = bad ? 1 : 0;
