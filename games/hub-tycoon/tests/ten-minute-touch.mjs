// Ten real minutes at 1× using touch input. No game actions are dispatched directly.
// Set HT_PLAYWRIGHT to an existing Playwright module and HT_CHROMIUM to a browser if needed.
import { startServer } from '../../../scripts/serve.mjs';
import { decisionGaps } from './decision-gaps.js';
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
    for (let attempt = 0; attempt < 10; attempt++) {
      const box = await locator.boundingBox({ timeout: 1000 }).catch(() => null);
      if (box) { await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2); return; }
      await page.waitForTimeout(50);
    }
    throw new Error('Touch target is not visible after retries');
  };
  await tap(page.getByRole('button', { name: 'Neues Spiel', exact: true }));
  const touch = await page.context().newCDPSession(page);
  const gesture = async (a, b) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    for (let i = 1; i <= 15; i++) {
      const f = i / 15;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }] });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const drag = async (from, to) => {
    const locate = async () => page.evaluate(async ([a, b]) => {
      const { CITY } = await import('./src/sim/geo.js');
      const { worldToScreen } = await import('./src/engine/camera.js');
      return [a, b].map(id => worldToScreen(window.__game.cam, CITY[id].x, CITY[id].y));
    }, [from, to]);
    let points = await locate();
    if (Math.abs(points[0].x - points[1].x) > 1000 || Math.abs(points[0].y - points[1].y) > 650) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 200, id: 1 }, { x: 700, y: 200, id: 2 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 440, y: 200, id: 1 }, { x: 560, y: 200, id: 2 }] });
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      points = await locate();
    }
    for (let i = 0; i < 3 && points.some(p => p.x < 40 || p.x > 1140); i++) {
      const left = Math.min(...points.map(p => p.x));
      const right = Math.max(...points.map(p => p.x));
      const dx = left < 40 ? Math.min(300, 80 - left) : Math.max(-250, 1100 - right);
      await gesture({ x: 400, y: 200 }, { x: 400 + dx, y: 200 });
      points = await locate();
    }
    if (points.some(p => p.x < 0 || p.x >= 1180 || p.y < 0 || p.y >= 820)) throw new Error(`Route ${from}–${to} endpoint outside viewport: ${JSON.stringify(points)}`);
    let surfaces = await page.evaluate(ps => ps.map(p => document.elementFromPoint(p.x, p.y)?.outerHTML.slice(0, 200)), points);
    if (surfaces.some(surface => !surface?.startsWith('<canvas id="game"'))) {
      const close = page.locator('.side .side-head button.close');
      if (await close.isVisible()) { await tap(close); await close.waitFor({ state: 'hidden', timeout: 3000 }); }
      points = await locate();
      surfaces = await page.evaluate(ps => ps.map(p => document.elementFromPoint(p.x, p.y)?.outerHTML.slice(0, 200)), points);
    }
    if (surfaces.some(surface => !surface?.startsWith('<canvas id="game"'))) throw new Error(`Route ${from}–${to} obstructed: ${JSON.stringify({ points, surfaces })}`);
    await gesture(points[0], points[1]);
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
  const interval = process.env.HT_PROBE_INTERVAL === undefined ? 30 : Number(process.env.HT_PROBE_INTERVAL);
  if (!Number.isFinite(interval) || interval <= 0 || interval > 30) throw new Error('HT_PROBE_INTERVAL must be > 0 and ≤ 30');
  const slots = process.env.HT_PROBE_SLOTS === undefined ? minutes * 60 / interval : Number(process.env.HT_PROBE_SLOTS);
  if (!Number.isInteger(slots) || slots < 0 || slots > minutes * 60 / interval) throw new Error('Invalid HT_PROBE_SLOTS');
  for (let slot = 1; slot <= slots; slot++) {
    await page.waitForTimeout(Math.max(0, start + slot * interval * 1000 - Date.now()));
    const record = action => actions.push({ time: Math.round((Date.now() - start) / 1000), action });
    if (slot === 1 || slot === 2) {
      const [a, b] = slot === 1 ? ['PAR', 'LON'] : ['BER', 'LON'];
      const before = (await observe()).routes.length;
      const close = page.locator('.side .side-head button.close');
      if (await close.isVisible()) { await tap(close); await close.waitFor({ state: 'hidden', timeout: 3000 }); }
      await drag(a, b);
      const after = await observe();
      if (after.routes.length !== before + 1) throw new Error(`Touch route ${a}–${b} was not created`);
      record(`open ${a}–${b}`);
    }
    if (slot === 3) {
      const before = await observe();
      const model = page.locator('.route-model:visible').first();
      await model.waitFor({ state: 'visible', timeout: 5000 });
      await tap(model);
      await page.waitForTimeout(200);
      if (!await page.getByRole('button', { name: 'Leasen', exact: true }).isVisible()) {
        throw new Error('Aircraft choice did not open: ' + JSON.stringify(await page.locator('button:visible').allTextContents()));
      }
      await tap(page.getByRole('button', { name: 'Leasen', exact: true }));
      await page.waitForTimeout(200);
      if ((await observe()).planes !== before.planes + 1) throw new Error('Leasing did not add the second aircraft');
      record('lease second aircraft');
    }
    if (slot * interval % 60 === 0) console.log(JSON.stringify({ seconds: slot * interval, state: await observe(), errors }));
  }
  if (errors.length) throw new Error(errors.join('\n'));
  const duration = slots * interval;
  const longestGapSeconds = Math.max(...decisionGaps(actions, duration));
  console.log(JSON.stringify({ actions, durationSeconds: duration, longestGapSeconds,
    targetMet: duration === 600 && longestGapSeconds <= 45,
    limitations: 'Only the opening is automated; later meaningful decisions and iPad play remain unverified.' }));
  if (process.env.HT_REQUIRE_ACTIVE === '1' && (duration !== 600 || longestGapSeconds > 45)) {
    throw new Error(`Active ten-minute target not met: ${duration} seconds, longest decision gap ${longestGapSeconds} seconds`);
  }
} finally {
  await browser.close();
  server.close();
}
