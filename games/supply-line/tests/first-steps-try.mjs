// Messwerkzeug (POLISH QA 17.12., „zwei erste Schritte auf einmal“ und „Welle 2 ohne Armbrust ›“): a new match on
// normal, the player follows only the preview button („Kette + Armbrust ›“, „Bauen ✓“, „Armbrust ›“) and calls the
// wave when the button is gone. Prints the banner line and the preview before each wave.
// node games/supply-line/tests/first-steps-try.mjs [map] [waves] [lang]
import { startServer } from '../../../scripts/serve.mjs';

const [map = 'kohlental', waves = '3', lang = 'de'] = process.argv.slice(2);
let pw;
for (const name of ['playwright', '/opt/npm-tools/node_modules/playwright/index.mjs']) {
  try { pw = await import(name); break; } catch { /* next */ }
}
const server = await startServer(0);
const browser = await pw.chromium.launch();
const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.innerText.replace(/\s+/g, ' ').slice(0, 260) ?? '-', sel);
const visible = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && e.offsetParent !== null && !e.classList.contains('hidden'); }, sel);
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate((m) => window.__game.start(m, 'normal'), map);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  for (let w = 1; w <= Number(waves); w++) {
    for (let k = 0; k < 4; k++) {
      await page.waitForTimeout(6000); // the forecast runs
      const banner = await visible(page, '.hint') ? await text(page, '.hint') : '-';
      console.log(`W${w}.${k} banner: ${banner}`);
      await page.evaluate(() => document.querySelector('.preview-mini')?.click());
      await page.waitForTimeout(400);
      const shown = await text(page, '.preview');
      console.log(`W${w}.${k} preview: ${shown}`);
      // QA-Spaß 17.12. (Nordlager W8: „Niederlage“, no button): the gold plan behind „Dein Gold kann …“ on Normal.
      if (process.env.SAVE_DIR && k === 0) {
        const { writeFileSync } = await import('node:fs');
        writeFileSync(`${process.env.SAVE_DIR}/w${w}.json`, await page.evaluate(() => JSON.stringify(window.__game.state)));
      }
      if (/Dein Gold kann|Your gold can/.test(shown)) {
        console.log(`W${w}.${k} gold plan: ${await page.evaluate(async () => {
          const { goldPlanBest } = await import('./src/sim/trial.js');
          const s = window.__game.state;
          const g = goldPlanBest(s);
          return g ? `${s.gold} Gold · ${g.plan.ups.length} ups on ${g.plan.towers} towers, builds ${g.plan.builds.join('+') || '-'}, ${g.plan.cost} Gold → ${g.res.fatal ? 'lost' : `−${g.res.lives} ♥`}` : 'none';
        })}`);
      }
      const go = await page.evaluate(() => { const b = [...document.querySelectorAll('.preview .sgo')].find((x) => /›/.test(x.textContent) && !x.classList.contains('poor')); b?.click(); return b?.textContent ?? null; });
      if (!go) break;
      await page.waitForTimeout(1200);
      // „Flak ›“ (Nordlager W4): the chain plan first („Kette bauen ✓“), then the pinned tower.
      if (await page.evaluate(() => { const b = document.querySelector('.tool-plan:not(.hidden) .plan-go'); b?.click(); return !!b; })) await page.waitForTimeout(1500);
      await page.evaluate(() => document.querySelector('button.confirm:not(.hidden)')?.click());
      await page.waitForTimeout(600);
      console.log(`W${w}.${k} tapped ${go} → ${await page.evaluate(() => window.__game.state.buildings.map((b) => b.type).join(','))}`);
    }
    await page.evaluate(() => window.__game.dispatch({ type: 'startWave' }));
    await page.evaluate(async () => {
      const { step } = await import('./src/sim/state.js');
      const { CONFIG } = await import('./src/config.js');
      const s = window.__game.state;
      for (let i = 0; i < 400 * CONFIG.sim.tickRate && s.phase === 'wave'; i++) step(s, 1 / CONFIG.sim.tickRate);
    });
    console.log(`after W${w}: ♥ ${await page.evaluate(() => window.__game.state.lives)}`);
  }
  console.log(errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
