// Ten real minutes at 1× using touch input. No game actions are dispatched directly.
// Set HT_PLAYWRIGHT to an existing Playwright module and HT_CHROMIUM to a browser if needed.
import { startServer } from '../../../scripts/serve.mjs';
const pw = await import(process.env.HT_PLAYWRIGHT || 'playwright');
const browser = await pw.chromium.launch(process.env.HT_CHROMIUM ? { executablePath: process.env.HT_CHROMIUM } : {});
const server = await startServer(0);
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  const errors = [];
  const actions = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/hub-tycoon/`);
  const tap = async (locator) => {
    const box = await locator.boundingBox();
    if (!box) throw new Error('Touch target is not visible');
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  await tap(page.getByRole('button', { name: 'Neues Spiel', exact: true }));
  const touch = await page.context().newCDPSession(page);
  const drag = async (from, to) => {
    const points = await page.evaluate(async ([a, b]) => {
      const { CITY } = await import('./src/sim/geo.js');
      const { worldToScreen } = await import('./src/engine/camera.js');
      return [a, b].map(id => worldToScreen(window.__game.cam, CITY[id].x, CITY[id].y));
    }, [from, to]);
    if (points.some(p => p.x < 0 || p.x >= 1180 || p.y < 0 || p.y >= 820)) throw new Error('Route endpoint outside viewport');
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [points[0]] });
    for (let i = 1; i <= 15; i++) {
      const f = i / 15;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: points[0].x + (points[1].x - points[0].x) * f, y: points[0].y + (points[1].y - points[0].y) * f }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await drag('BER', 'PAR');
  const start = Date.now();
  actions.push({ time: 0, action: 'open BER–PAR' });
  await tap(page.getByRole('button', { name: 'Weiter', exact: true }));
  const observe = async () => page.evaluate(() => {
    const s = window.__game.state;
    return { routes: s.routes.map(r => [r.a, r.b]), planes: s.planes.length, cash: s.cash,
      delivered: s.stats.delivered, reputation: s.reputation, unlocked: s.unlocked, over: s.over };
  });
  const minutes = process.env.HT_PROBE_MINUTES === undefined ? 10 : Number(process.env.HT_PROBE_MINUTES);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 10) throw new Error('HT_PROBE_MINUTES must be 0–10');
  for (let minute = 1; minute <= minutes; minute++) {
    await page.waitForTimeout(Math.max(0, start + minute * 60000 - Date.now()));
    if (minute === 2) {
      await tap(page.locator('.route-model').first());
      await tap(page.getByRole('button', { name: 'Leasen', exact: true }));
      actions.push({ time: Math.round((Date.now() - start) / 1000), action: 'lease second aircraft' });
    }
    console.log(JSON.stringify({ minute, state: await observe(), errors }));
  }
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ actions, limitations: 'Single-route probe; meaningful decision gaps and iPad play remain unverified.' }));
} finally {
  await browser.close();
  server.close();
}
