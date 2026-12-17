// QA-SOFORT 17.12. (Rostfluss W1 without a tower): new match, nothing built – the preview warns before wave 1 with the
// price at the call button and „Armbrust ›“; the tap pins a crossbow at the path. One picture after the tap.
// QA-SOFORT 17.12. (v0.370.0): „Kette + Armbrust ›“ builds the chain; taps = how often the button and „Bauen ✓“ are
// followed (the picture shows the preview after the last build).
// node games/supply-line/tests/shot-rost-w1.mjs [out.png] [lang] [map] [taps]
import { startServer } from '../../../scripts/serve.mjs';

const [out = 'rost-w1.png', lang = 'de', map = 'rostfluss', taps = '1'] = process.argv.slice(2);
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
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem('supply-line:meta', JSON.stringify({ tutorial: 'done', tipsSeen: { panZoom: true }, stars: {} }));
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/supply-line/?lang=${lang}`);
  await page.waitForFunction(() => !!window.__game);
  await page.evaluate((m) => window.__game.start(m, 'normal'), map);
  await page.waitForTimeout(1200);
  for (let i = 0; i < 3; i++) await page.evaluate(() => document.querySelector('.card .btn.primary, .modal .btn.primary')?.click());
  await page.waitForTimeout(6000); // the forecast runs
  console.log('mini:', await page.evaluate(() => document.querySelector('.preview-mini')?.innerText.replace(/\s+/g, ' ') ?? '-'));
  await page.evaluate(() => document.querySelector('.preview-mini')?.click());
  await page.waitForTimeout(400);
  console.log('open:', await page.evaluate(() => document.querySelector('.preview')?.innerText.replace(/\s+/g, ' ').slice(0, 400) ?? '-'));
  for (let i = 0; i < Number(taps); i++) {
    if (i) {
      await page.evaluate(() => document.querySelector('button.confirm:not(.hidden)')?.click());
      await page.waitForTimeout(6000); // the forecast runs again
      console.log(`after build ${i}:`, await page.evaluate(() => document.querySelector('.preview, .preview-mini')?.innerText.replace(/\s+/g, ' ').slice(0, 300) ?? '-'));
      await page.evaluate(() => document.querySelector('.preview-mini')?.click());
      await page.waitForTimeout(400);
    }
    await page.evaluate(() => [...document.querySelectorAll('.preview button, .preview .sgo')].find((x) => /Armbrust ›|Crossbow ›/.test(x.textContent))?.click());
    await page.waitForTimeout(1500);
    console.log('built:', await page.evaluate(() => window.__game.state.buildings.map((b) => b.type).join(',')));
    // POLISH QA 17.12. (Kohlental W1): „Neu: Depot“ waits until the forecast says „✓ hält“ (taps 3: shown after the 2nd crossbow).
    console.log('card:', await page.evaluate(() => document.querySelector('.unlock-card:not(.hidden) b')?.textContent ?? '-'));
  }
  console.log('call:', await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /Welle|wave/i.test(x.textContent) && /Gold|♥/.test(x.textContent))?.innerText.replace(/\s+/g, ' ') ?? '-'));
  console.log('ghost:', await page.evaluate(() => JSON.stringify(window.__game.ghost ?? null)?.slice(0, 200)));
  await page.screenshot({ path: out });
  console.log(out, errors.length ? `errors: ${errors.join(' | ')}` : 'no console errors');
} finally {
  await browser.close();
  server.close();
}
