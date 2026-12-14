// Ten real minutes at 1× using touch input. No game actions are dispatched directly.
// Set HT_PLAYWRIGHT to an existing Playwright module and HT_CHROMIUM to a browser if needed.
// HT_PROBE_AIRPORT=1 requires one affordable terminal upgrade after the queue warning threshold.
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
  const closeSide = async () => {
    const close = page.locator('.side:not(.hidden) .side-head button.close');
    if (!await close.isVisible()) return;
    for (let attempt = 0; attempt < 4; attempt++) {
      const side = await page.locator('.side:not(.hidden)').boundingBox();
      const box = await close.boundingBox().catch(() => null);
      if (!side || !box) return;
      if (box.y >= side.y && box.y + box.height <= side.y + side.height) {
        await tap(close);
        await close.waitFor({ state: 'hidden', timeout: 3000 });
        return;
      }
      await gesture({ x: side.x + side.width - 35, y: side.y + 60 },
        { x: side.x + side.width - 35, y: side.y + side.height - 30 });
      await page.waitForTimeout(150);
    }
    throw new Error('Route panel close button remains outside its scroll area');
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
      await closeSide();
      points = await locate();
      surfaces = await page.evaluate(ps => ps.map(p => document.elementFromPoint(p.x, p.y)?.outerHTML.slice(0, 200)), points);
    }
    if (surfaces.some(surface => !surface?.startsWith('<canvas id="game"'))) {
      const pan = await page.evaluate(async ps => {
        const { pickAirport } = await import('./src/picking.js');
        const { state, cam } = window.__game;
        for (const dx of [0, -120, 120, -240, 240]) for (const dy of [0, 120, -120, 220, -220]) {
          if (dx === 0 && dy === 0) continue;
          if (!ps.every(p => p.x + dx > 30 && p.x + dx < 1150 && p.y + dy > 100 && p.y + dy < 760
              && document.elementFromPoint(p.x + dx, p.y + dy)?.id === 'game')) continue;
          for (const x of [590, 350, 830, 180, 1000]) for (const y of [410, 300, 550]) {
            if (x + dx < 20 || x + dx > 1160 || y + dy < 100 || y + dy > 780) continue;
            if (document.elementFromPoint(x, y)?.id === 'game' && !pickAirport(state, cam, x, y)) return { x, y, dx, dy };
          }
        }
        return null;
      }, points);
      if (pan) {
        await gesture({ x: pan.x, y: pan.y }, { x: pan.x + pan.dx, y: pan.y + pan.dy });
        points = await locate();
        surfaces = await page.evaluate(ps => ps.map(p => document.elementFromPoint(p.x, p.y)?.outerHTML.slice(0, 200)), points);
      }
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
  // Find an unobstructed point on the actual route arc, then tap it as a player would.
  const selectRoute = async (from, to) => {
    await closeSide();
    const findPoint = () => page.evaluate(async ([a, b]) => {
      const { arcPoint } = await import('./src/sim/geo.js');
      const { worldToScreen } = await import('./src/engine/camera.js');
      const { pickAirport, pickRoute } = await import('./src/picking.js');
      const { state, cam } = window.__game;
      const route = state.routes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
      if (!route) return null;
      for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9]) {
        const world = arcPoint(route.a, route.b, t, {});
        const p = worldToScreen(cam, world.x, world.y);
        if (p.x < 30 || p.x >= 1150 || p.y < 120 || p.y >= 760) continue;
        if (document.elementFromPoint(p.x, p.y)?.id !== 'game' || pickAirport(state, cam, p.x, p.y)) continue;
        if (pickRoute(state, cam, p.x, p.y) === route.id) return { ...p, routeId: route.id };
      }
      return null;
    }, [from, to]);
    let point = await findPoint();
    for (let attempt = 0; !point && attempt < 4; attempt++) {
      const pan = await page.evaluate(async ([a, b]) => {
        const { arcPoint } = await import('./src/sim/geo.js');
        const { worldToScreen } = await import('./src/engine/camera.js');
        const { pickAirport } = await import('./src/picking.js');
        const { state, cam } = window.__game;
        const route = state.routes.find(r => (r.a === a && r.b === b) || (r.a === b && r.b === a));
        if (!route) return null;
        const middle = arcPoint(route.a, route.b, 0.5, {});
        const p = worldToScreen(cam, middle.x, middle.y);
        const dx = Math.max(-280, Math.min(280, 590 - p.x));
        const dy = Math.max(-250, Math.min(250, 410 - p.y));
        for (const x of [590, 350, 830, 180, 1000]) for (const y of [410, 300, 550]) {
          if (x + dx < 20 || x + dx > 1160 || y + dy < 100 || y + dy > 780) continue;
          if (document.elementFromPoint(x, y)?.id === 'game' && !pickAirport(state, cam, x, y)) return { x, y, dx, dy };
        }
        return null;
      }, [from, to]);
      if (!pan) break;
      await gesture({ x: pan.x, y: pan.y }, { x: pan.x + pan.dx, y: pan.y + pan.dy });
      point = await findPoint();
    }
    if (!point) throw new Error(`No visible route point for ${from}–${to}`);
    await page.touchscreen.tap(point.x, point.y);
    try {
      await page.waitForFunction(id => window.__game.view.selected?.kind === 'route' && window.__game.view.selected.id === id, point.routeId, { timeout: 5000 });
      await page.locator('.route-model:visible').first().waitFor({ state: 'visible', timeout: 5000 });
    }
    catch {
      const details = await page.evaluate(() => ({ selected: window.__game.view.selected, over: window.__game.state.over,
        side: document.querySelector('.side')?.textContent?.slice(0, 300) }));
      throw new Error(`Touch did not open ${from}–${to}: ${JSON.stringify({ point, ...details })}`);
    }
  };
  const revealInSide = async (locator) => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const side = await page.locator('.side:not(.hidden)').boundingBox();
      const box = await locator.boundingBox().catch(() => null);
      if (!side || !box) throw new Error('Route panel or target missing');
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const reachable = y >= side.y && y <= side.y + side.height && await locator.evaluate((el, p) => {
        const hit = document.elementFromPoint(p.x, p.y);
        return hit === el || el.contains(hit);
      }, { x, y });
      if (reachable) return locator;
      const up = y > side.y + side.height / 2;
      await gesture({ x: side.x + side.width - 35, y: side.y + (up ? side.height - 30 : 60) },
        { x: side.x + side.width - 35, y: side.y + (up ? 60 : side.height - 30) });
      await page.waitForTimeout(150);
    }
    throw new Error('Target remains outside the visible route panel');
  };
  const revealModel = () => revealInSide(page.locator('.route-model:visible').first());
  const selectAirport = async city => {
    await closeSide();
    const locate = () => page.evaluate(async cityId => {
      const { CITY } = await import('./src/sim/geo.js');
      const { worldToScreen } = await import('./src/engine/camera.js');
      const { pickAirport } = await import('./src/picking.js');
      const { state, cam } = window.__game;
      const point = worldToScreen(cam, CITY[cityId].x, CITY[cityId].y);
      return { ...point, hit: point.x >= 0 && point.x < 1180 && point.y >= 0 && point.y < 820
        && document.elementFromPoint(point.x, point.y)?.id === 'game' && pickAirport(state, cam, point.x, point.y) === cityId };
    }, city);
    let point = await locate();
    for (let attempt = 0; !point.hit && attempt < 4; attempt++) {
      const dx = Math.max(-280, Math.min(280, 590 - point.x));
      const dy = Math.max(-250, Math.min(250, 410 - point.y));
      await gesture({ x: 590, y: 300 }, { x: 590 + dx, y: 300 + dy });
      point = await locate();
    }
    if (!point.hit) throw new Error(`Airport ${city} is outside the touchable map: ${JSON.stringify(point)}`);
    await page.touchscreen.tap(point.x, point.y);
    await page.waitForFunction(id => window.__game.view.selected?.kind === 'airport'
      && window.__game.view.selected.id === id, city, { timeout: 5000 });
  };
  const nextNetworkDecision = async () => page.evaluate(async requireAirport => {
    const { distanceKm } = await import('./src/sim/geo.js');
    const { routeOpeningCost } = await import('./src/sim/actions.js');
    const { planeCosts } = await import('./src/sim/fleet.js');
    const { fleetForecast, priceForecast } = await import('./src/sim/route-forecast.js');
    const { CONFIG } = await import('./src/config.js');
    const { upgradePrice } = await import('./src/sim/airport.js');
    const { capacity } = await import('./src/sim/demand.js');
    const { waitingTotal } = await import('./src/sim/state.js');
    const s = window.__game.state;
    const signing = planeCosts(s, 'turboprop').signing;
    const empty = s.routes.find(r => !s.planes.some(p => p.route === r.id));
    if (empty && s.cash >= signing) return { kind: 'plane', from: empty.a, to: empty.b };
    if (empty) return null;
    if (requireAirport) for (const city of s.unlocked) {
      const airport = s.airports[city];
      const price = upgradePrice(city, airport.upgrades, 'terminal');
      if (waitingTotal(airport) >= capacity(city, s) * CONFIG.ui.queueImpatientShare
          && price !== null && s.cash >= price + routeOpeningCost(s)) {
        return { kind: 'airport', city, level: airport.upgrades.terminal, price };
      }
    }
    const connected = new Set(s.routes.flatMap(r => [r.a, r.b]));
    const fresh = s.unlocked.filter(id => !connected.has(id));
    let best = null;
    if (s.cash >= routeOpeningCost(s) + signing) {
      for (const to of fresh) for (const from of connected) {
        const distance = distanceKm(from, to);
        if (distance <= CONFIG.planes.turboprop.range && (!best || distance < best.distance)) best = { kind: 'route', from, to, distance };
      }
      if (best) return best;
    }
    if (s.cash >= signing) {
      for (const route of s.routes) {
        if (distanceKm(route.a, route.b) > CONFIG.planes.turboprop.range) continue;
        const { before, after } = fleetForecast(s, route, 'turboprop', { leased: true });
        const gain = after.profit - before.profit;
        if (before.demand > before.seats && gain > 0 && (!best || gain > best.gain)) {
          best = { kind: 'plane', from: route.a, to: route.b, gain };
        }
      }
      if (best) return best;
    }
    for (const route of s.routes) {
      if (!s.planes.some(p => p.route === route.id)) continue;
      const rows = priceForecast(s, route);
      const current = rows.find(row => row.price === route.price);
      if (!current || current.fullTerminals.length) continue;
      for (let index = 0; index < rows.length; index++) {
        const option = rows[index];
        const gain = option.profit - current.profit;
        if (!option.fullTerminals.length && gain >= 500 && (!best || gain > best.gain)) {
          best = { kind: 'price', from: route.a, to: route.b, price: option.price, index, count: rows.length, gain };
        }
      }
    }
    return best;
  }, process.env.HT_PROBE_AIRPORT === '1' && !actions.some(action => action.action.startsWith('upgrade terminal ')));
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
      await closeSide();
      await drag(a, b);
      const after = await observe();
      if (after.routes.length !== before + 1) throw new Error(`Touch route ${a}–${b} was not created`);
      record(`open ${a}–${b}`);
    }
    if (slot === 3) {
      const before = await observe();
      const model = await revealModel();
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
    if (slot === 4 || slot === 5 || slot === 7) {
      const [from, to] = slot === 4 ? ['PAR', 'LON'] : slot === 5 ? ['BER', 'LON'] : ['BER', 'AMS'];
      const before = await observe();
      await selectRoute(from, to);
      const model = await revealModel();
      if (await model.isDisabled()) throw new Error(`Aircraft unavailable on ${from}–${to}: ${await model.getAttribute('aria-label')}; cash ${before.cash}`);
      const lease = page.getByRole('button', { name: 'Leasen', exact: true });
      await tap(model);
      await page.waitForTimeout(200);
      if (!await lease.isVisible()) {
        const details = await page.evaluate(() => ({ selected: window.__game.view.selected,
          buttons: [...document.querySelectorAll('button')].filter(b => b.offsetWidth && b.offsetHeight).map(b => b.textContent).slice(-20) }));
        throw new Error(`Aircraft choice did not open on ${from}–${to}: ${JSON.stringify(details)}`);
      }
      await tap(lease);
      if ((await observe()).planes !== before.planes + 1) throw new Error(`Leasing did not add an aircraft for ${from}–${to}`);
      record(`lease aircraft for ${from}–${to}`);
    }
    if (slot === 6) {
      const before = await observe();
      if (!before.unlocked.includes('AMS')) throw new Error('Amsterdam is not open at the planned decision');
      await closeSide();
      await drag('BER', 'AMS');
      if ((await observe()).routes.length !== before.routes.length + 1) throw new Error('Touch route BER–AMS was not created');
      record('open BER–AMS');
    }
    if (slot >= 8 && slot * interval < minutes * 60) {
      const decision = await nextNetworkDecision();
      if (decision?.kind === 'airport') {
        await selectAirport(decision.city);
        const upgrade = await revealInSide(page.locator('button[data-upgrade="terminal"]:visible').first());
        if (await upgrade.isDisabled()) throw new Error(`Terminal upgrade unavailable in ${decision.city}`);
        await tap(upgrade);
        const level = await page.evaluate(city => window.__game.state.airports[city].upgrades.terminal, decision.city);
        if (level !== decision.level + 1) throw new Error(`Touch did not upgrade terminal in ${decision.city}`);
        record(`upgrade terminal ${decision.city} (${decision.price} €)`);
      } else if (decision?.kind === 'route') {
        const before = await observe();
        await closeSide();
        await drag(decision.from, decision.to);
        if ((await observe()).routes.length !== before.routes.length + 1) throw new Error('The planned route was not created');
        record(`open ${decision.from}–${decision.to}`);
      } else if (decision?.kind === 'plane') {
        const before = await observe();
        await selectRoute(decision.from, decision.to);
        const model = await revealModel();
        if (await model.isDisabled()) throw new Error('The planned aircraft is unavailable');
        await tap(model);
        const lease = page.getByRole('button', { name: 'Leasen', exact: true });
        await lease.waitFor({ state: 'visible', timeout: 5000 });
        await tap(lease);
        if ((await observe()).planes !== before.planes + 1) throw new Error('The planned aircraft was not added');
        record(`lease aircraft for ${decision.from}–${decision.to}`);
      } else if (decision?.kind === 'price') {
        await selectRoute(decision.from, decision.to);
        const priceButton = await revealInSide(page.locator('[data-price-preview]:visible').first());
        await tap(priceButton);
        const slider = page.locator('#route-price-slider:visible');
        await slider.waitFor({ state: 'visible', timeout: 5000 });
        const box = await slider.boundingBox();
        if (!box) throw new Error('Price slider is not visible');
        const x = box.x + 8 + (box.width - 16) * decision.index / Math.max(1, decision.count - 1);
        await page.touchscreen.tap(x, box.y + box.height / 2);
        if (Number(await slider.inputValue()) !== decision.index) throw new Error('Touch did not select the planned price');
        await tap(page.getByRole('button', { name: 'Preis übernehmen', exact: true }));
        const changed = await page.evaluate(([a, b, price]) => {
          const r = window.__game.state.routes.find(route => (route.a === a && route.b === b) || (route.a === b && route.b === a));
          return r?.price === price;
        }, [decision.from, decision.to, decision.price]);
        if (!changed) throw new Error('The planned price was not applied');
        record(`change price on ${decision.from}–${decision.to}`);
      }
    }
    if (slot * interval % 60 === 0) console.log(JSON.stringify({ seconds: slot * interval, state: await observe(), errors }));
  }
  if (errors.length) throw new Error(errors.join('\n'));
  const duration = slots * interval;
  const longestGapSeconds = Math.max(...decisionGaps(actions, duration));
  const airportTested = actions.some(action => action.action.startsWith('upgrade terminal '));
  console.log(JSON.stringify({ actions, durationSeconds: duration, longestGapSeconds, airportTested,
    targetMet: duration === 600 && longestGapSeconds <= 45,
    limitations: airportTested ? 'Airport, network, fleet and price decisions tested; iPad play remains unverified.'
      : 'Network, fleet and price decisions only; airport upgrades and iPad play remain unverified.' }));
  if (process.env.HT_PROBE_AIRPORT === '1' && duration === 600 && !airportTested) throw new Error('No airport upgrade was tested');
  if (process.env.HT_REQUIRE_ACTIVE === '1' && (duration !== 600 || longestGapSeconds > 45)) {
    throw new Error(`Active ten-minute target not met: ${duration} seconds, longest decision gap ${longestGapSeconds} seconds`);
  }
} finally {
  await browser.close();
  server.close();
}
