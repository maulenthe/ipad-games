// Local touch probe: with the route panel open, Berlin's queue row moves left of the city and stays tappable.
// HT_PLAYWRIGHT and HT_CHROMIUM select existing installations; HT_SHOT=path saves a screenshot first.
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
    const { state, cam, view } = window.__game;
    const { addWaiting } = await import('./src/sim/demand.js');
    const { CITY } = await import('./src/sim/geo.js');
    const { worldToScreen } = await import('./src/engine/camera.js');
    const { airportRadius } = await import('./src/render.js');
    state.airports.BER.waiting = [];
    addWaiting(state.airports.BER, 'PAR', 'PAR', 60, state.day);
    state.airports.PAR.waiting = [];
    addWaiting(state.airports.PAR, 'BER', 'BER', 374, state.day);
    const city = worldToScreen(cam, CITY.BER.x, CITY.BER.y);
    const panel = document.querySelector('.side').getBoundingClientRect();
    const radius = airportRadius('BER', state.airports.BER.upgrades.terminal);
    return { x: city.x - radius - 5 - 14, y: city.y + 18, cityX: city.x, panelLeft: panel.left, side: view.panelSide };
  });
  await page.waitForTimeout(300);
  if (process.env.HT_SHOT) await page.screenshot({ path: process.env.HT_SHOT });
  await page.touchscreen.tap(point.x, point.y);
  await page.waitForTimeout(200);
  const selected = await page.evaluate(() => window.__game.view.selected);
  console.log(JSON.stringify({ point, selected, errors }));
  if (point.side !== 'right' || point.cityX + 150 < point.panelLeft) throw new Error('Probe setup: Berlin is not next to the panel');
  if (selected?.kind !== 'airport' || selected.id !== 'BER' || errors.length) throw new Error('Berlin queue row is not left of the city');
} finally {
  await browser.close();
  server.close();
}
