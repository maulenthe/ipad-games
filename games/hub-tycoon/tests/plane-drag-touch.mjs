// Touch probe for HT-103: drag an aircraft from the hangar chip onto a route, then a flying aircraft onto another route.
// Setup goes through window.__game; both drags are real touch gestures (CDP). Usage: node games/hub-tycoon/tests/plane-drag-touch.mjs [during-drag.png] [after-drop.png]
import { startServer } from '../../../scripts/serve.mjs';
const mod = await import(process.env.HT_PLAYWRIGHT || 'playwright');
const pw = mod.chromium ? mod : mod.default;
const browser = await pw.chromium.launch();
const server = await startServer(0);
try {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/games/hub-tycoon/`);
  await page.getByRole('button', { name: 'Neues Spiel', exact: true }).tap();
  const setup = await page.evaluate(() => {
    const g = window.__game;
    g.state.cash = 5_000_000;
    const a = g.dispatch({ type: 'openRoute', a: 'BER', b: 'PAR' }).routeId;
    const b = g.dispatch({ type: 'openRoute', a: 'LON', b: 'PAR' }).routeId;
    if (g.state.planes.some((p) => p.route === b)) g.dispatch({ type: 'unassignPlane', routeId: b }); // no error toast in the picture (QA 16.12.)
    g.dispatch({ type: 'buyPlane', planeType: 'turboprop', leased: true });
    g.select(null);
    return { a, b, hangar: g.state.planes.filter((p) => p.route === null).length };
  });
  for (const name of ['Weiter', 'Überspringen']) {
    const button = page.getByRole('button', { name, exact: true });
    if (await button.isVisible().catch(() => false)) await button.tap();
  }
  await page.waitForTimeout(400);
  const touch = await page.context().newCDPSession(page);
  const gesture = async (a, b, probe) => {
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [a] });
    for (let i = 1; i <= 15; i++) {
      const f = i / 15;
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }] });
    }
    const during = probe ? await probe() : null;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return during;
  };
  const routeMid = (id) => page.evaluate(async (routeId) => {
    const { arcPoint } = await import('./src/sim/geo.js');
    const { worldToScreen } = await import('./src/engine/camera.js');
    const r = window.__game.state.routes.find((q) => q.id === routeId);
    const p = arcPoint(r.a, r.b, 0.5, { x: 0, y: 0, angle: 0 });
    return worldToScreen(window.__game.cam, p.x, p.y);
  }, id);
  const chip = await page.locator('.fleet-grab').boundingBox();
  if (!chip) throw new Error('Hangar chip missing');
  const onB = () => page.evaluate((id) => window.__game.state.planes.filter((p) => p.route === id).length, setup.b);
  const before = await onB();
  const hint = await gesture({ x: chip.x + chip.width / 2, y: chip.y + chip.height / 2 }, await routeMid(setup.b),
    async () => {
      if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
      return page.evaluate(() => document.querySelector('.hint')?.textContent ?? '');
    });
  await page.waitForTimeout(300);
  const afterHangar = await onB();
  // The drop opens no panel: the map stays free, a short line with "Route ›" names the route.
  const afterDrop = await page.evaluate(() => ({
    selected: window.__game.view?.selected ?? null,
    toast: document.querySelector('.toast.show')?.textContent ?? '',
  }));
  if (process.argv[3]) await page.screenshot({ path: process.argv[3] });
  // "Route ›" opens the route panel of the drop.
  await page.locator('.toast-action').tap();
  afterDrop.linkOpens = await page.evaluate(() => window.__game.view.selected?.id ?? null);
  // Close every window before the second gesture.
  await page.evaluate(() => window.__game.select(null));
  // A flying aircraft on BER–PAR: find it on screen and drop it on LON–PAR.
  let moved = null;
  for (let i = 0; i < 40 && !moved; i++) {
    const at = await page.evaluate(async (routeId) => {
      const { arcPoint } = await import('./src/sim/geo.js');
      const { worldToScreen } = await import('./src/engine/camera.js');
      const g = window.__game;
      const p = g.state.planes.find((q) => q.route === routeId && q.mode === 'air' && q.t > 0.2 && q.t < 0.7);
      if (!p) return null;
      const t = 0.5 * p.t + 0.5 * p.t * p.t * (3 - 2 * p.t);
      const w = arcPoint(p.from, p.to, t, { x: 0, y: 0, angle: 0 });
      return { id: p.id, ...worldToScreen(g.cam, w.x, w.y) };
    }, setup.a);
    if (!at) { await page.waitForTimeout(250); continue; }
    // Only x and y: a CDP touch point's "id" is the finger, and the moves use finger 0.
    await gesture({ x: at.x, y: at.y }, await routeMid(setup.b));
    moved = await page.evaluate((id) => window.__game.state.planes.find((p) => p.id === id).pendingRoute, at.id);
  }
  const result = { hangar: setup.hangar, hint, afterDrop, onLonParBefore: before, onLonParAfterHangarDrag: afterHangar, flyingPendingRoute: moved, routeB: setup.b, errors };
  console.log(JSON.stringify(result, null, 1));
  if (afterHangar !== before + 1 || afterDrop.selected || !afterDrop.toast.includes('Route ›') || afterDrop.linkOpens !== setup.b || moved !== setup.b || errors.length) process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
}
