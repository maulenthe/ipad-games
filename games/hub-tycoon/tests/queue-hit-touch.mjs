// Local touch probe. HT_PLAYWRIGHT and HT_CHROMIUM select existing installations.
import { startServer } from '../../../scripts/serve.mjs';

const pw = await import(process.env.HT_PLAYWRIGHT || 'playwright');
const browser = await pw.chromium.launch(process.env.HT_CHROMIUM ? { executablePath: process.env.HT_CHROMIUM } : {});
const server = await startServer(0);
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/games/hub-tycoon/`);
  const point = await page.evaluate(async () => {
    window.__smoke();
    const { state, cam } = window.__game;
    const { addWaiting } = await import('./src/sim/demand.js');
    const { CITY } = await import('./src/sim/geo.js');
    const { worldToScreen } = await import('./src/engine/camera.js');
    const { airportRadius } = await import('./src/render.js');
    state.airports.BER.waiting = [];
    addWaiting(state.airports.BER, 'PAR', 'PAR', 220, state.day);
    window.__game.select(null);
    const city = worldToScreen(cam, CITY.BER.x, CITY.BER.y);
    return { x: city.x + airportRadius('BER', state.airports.BER.upgrades.terminal) + 11 + 4 * 28 + 10, y: city.y + 18 };
  });
  await page.waitForTimeout(300);
  await page.touchscreen.tap(point.x, point.y);
  await page.waitForTimeout(200);
  const selected = await page.evaluate(() => window.__game.view.selected);
  const panel = await page.locator('.side').innerText();
  console.log(JSON.stringify({ point, selected, panel: panel.slice(0, 350), errors }));
  if (selected?.kind !== 'airport' || selected.id !== 'BER' || !panel.includes('Paris') || errors.length) {
    throw new Error('Queue tap did not open the expected airport and destination');
  }
} finally {
  await browser.close();
  server.close();
}
