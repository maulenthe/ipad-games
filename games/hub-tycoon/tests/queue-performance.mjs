// Reproducible synthetic rendering load, not a naturally played match.
// HT_PLAYWRIGHT and HT_CHROMIUM point to tools already installed on the machine.
import { startServer } from '../../../scripts/serve.mjs';
const pw = await import(process.env.HT_PLAYWRIGHT || 'playwright');
const server = await startServer(0);
const browser = await pw.chromium.launch(process.env.HT_CHROMIUM ? { executablePath: process.env.HT_CHROMIUM } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/hub-tycoon/`);
  await page.evaluate(async () => {
    window.__smoke();
    const { CITIES } = await import('./src/sim/geo.js');
    const { createAirport, emptyRouteStats } = await import('./src/sim/state.js');
    const { createPlane } = await import('./src/sim/fleet.js');
    const { addWaiting } = await import('./src/sim/demand.js');
    const state = window.__game.state;
    state.unlocked = CITIES.slice(0, 18).map(city => city.id);
    state.airports = Object.fromEntries(state.unlocked.map(id => [id, createAirport(state.day, false)]));
    state.routes = state.unlocked.map((id, i, ids) => ({ id: i + 1, a: id, b: ids[(i + 1) % ids.length],
      colorIndex: i, opened: state.day, price: 100, week: emptyRouteStats(), month: emptyRouteStats(), lastWeek: null, totalPax: 0 }));
    state.planes = Array.from({ length: 40 }, (_, i) => {
      const route = state.routes[i % state.routes.length];
      const plane = createPlane(100 + i, 'turboprop', state.day);
      Object.assign(plane, { route: route.id, from: route.a, to: route.b, mode: 'air', t: (i % 8) / 8,
        load: [{ dest: route.b, n: 10, price: 100 }] });
      return plane;
    });
    for (const [i, id] of state.unlocked.entries()) {
      for (let j = 1; j <= 3; j++) {
        const dest = state.unlocked[(i + j) % state.unlocked.length];
        addWaiting(state.airports[id], dest, dest, 15 * j, state.day);
      }
    }
    state.cash = 10_000_000;
    state.over = null;
    state.progress = null;
    state.rhythm = false;
    state.nextId = 200;
    const cam = window.__game.cam;
    cam.x = 600; cam.y = 400; cam.zoom = 0.58;
    window.__game.select(null);
  });
  await page.getByRole('button', { name: 'Hauptmenü' }).click();
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await page.getByRole('button', { name: 'FPS-Anzeige einschalten', exact: true }).click();
  await page.getByRole('button', { name: 'Zurück', exact: true }).click();
  await page.getByRole('button', { name: 'Weiterspielen', exact: true }).click();
  await page.waitForTimeout(2500);
  const overlay = [];
  for (let i = 0; i < 5; i++) { await page.waitForTimeout(1100); overlay.push(await page.locator('.dev').innerText()); }
  const dimensions = await page.evaluate(() => ({ cities: window.__game.state.unlocked.length, planes: window.__game.state.planes.length }));
  console.log(JSON.stringify({ viewport: '1180x820 DPR 2', synthetic: true, overlay, dimensions, errors }));
  if (errors.length || dimensions.cities !== 18 || dimensions.planes !== 40) throw new Error('Stress scenario did not stay intact');
} finally { await browser.close(); server.close(); }
