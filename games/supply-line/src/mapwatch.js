// Map watchers (moved out of main.js, Code-Atlas Scheibe 15): what the map shows on top of the match and checks only a
// few times per second – the front break (SL-025), the red path coverage of the build phase (QA 2026-12-01) and the
// gate and entrance signs at the screen edge with the boss pointers (QA 2026-12-01, ART E3.2, POLISH 2 „Schilder“).
// Each remembers its state object, so a new or loaded match starts fresh.
// Scheibe 16: the alarm at the gate or the front break (QA, SL-025) and the enemies on screen that both see through.
// createMapWatch(ui, cam, getState) → { front, cover, alarm, view, updateFront, updateCover, updateGateSigns, screenFoes,
//   updateAlarm }. front.shown / cover.shown / view.signed / view.avoid go to the renderer; alarm.spot / alarm.gate to the
//   tap on the alarm marker.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { THEME } from './theme.js';
import { isOver } from './sim/state.js';
import { getMap, gatesOf, entriesOf, gateSpot, exitRoute, routeLen } from './sim/map.js';
import { trackLoss, lossFading } from './hints.js';
import { frontBreak, coverageHint } from './sim/breach.js';
import { worldToScreen } from './engine/camera.js';
import { gateSigns, gateName, entryName, signRoutes, signHalfW } from './gatesign.js';
import { bossRoutes, bossPointers, clearOfSigns } from './bossview.js';
import { foesUnder } from './signfit.js';

export function createMapWatch(ui, cam, getState) {
  const T = CONFIG.world.tile;
  // --- Alarm (QA, SL-025): where do enemies break through, and what did it cost? ----------------
  // gate: exit route the alarm points to; spot: front break (tiles); showing: the gate whose sign hides under the arrow.
  const alarm = { lives: null, lost: 0, until: 0, map: null, gate: 0, spot: null, showing: null };
  const foesOnScreen = [];
  const hqPt = [[0, 0]];

  // --- Front breaks (SL-025): enemies pass towers without ammo, no armed tower reaches them ----------
  // frontBreak() is checked a few times per second; shown after holdSeconds, kept keepSeconds (no flicker).
  const front = { shown: null, since: 0, last: 0, next: 0, of: null };
  function updateFront(now) {
    const state = getState();
    if (front.of !== state || state.phase !== 'wave') { front.shown = null; front.since = 0; front.of = state; if (state.phase !== 'wave') return; }
    if (now < front.next) return;
    front.next = now + CONFIG.front.checkSeconds;
    const f = frontBreak(state);
    if (f) {
      front.since ||= now;
      front.last = now;
      if (now - front.since >= CONFIG.front.holdSeconds) front.shown = f;
    } else {
      front.since = 0;
      if (front.shown && now - front.last > CONFIG.front.keepSeconds) front.shown = null;
    }
  }

  // --- Path coverage in the build phase (QA 2026-12-01): red dashes where no tower reaches the path ----
  // cover.key also keys the crossbow fix of the wave preview (main.js crossbowFix).
  const cover = { shown: null, next: 0, of: null, key: '' };
  function updateCover(now) {
    const state = getState();
    const key = `${state.phase}|${state.buildings.length}|${state.buildings.reduce((n, b) => n + (b.ups ? b.ups[0] + b.ups[1] : 0), 0)}`;
    if (cover.of === state && cover.key === key && now < cover.next) return;
    cover.of = state; cover.key = key; cover.next = now + CONFIG.cover.refreshSeconds;
    cover.shown = coverageHint(state);
  }

  // --- Signs at the screen edge -------------------------------------------------------------------
  // view.signed: routes whose entrance has an edge sign; view.avoid: screen rects of cards and HUD (map labels stay off).
  const view = { signed: [], avoid: [] };
  // Art 2026-12-03 (Rostfluss W12): text width of a gate sign (bold like .gate-sign b), cached per name.
  const signWidths = new Map();
  let signCtx = null;
  function signTextW(name) {
    let w = signWidths.get(name);
    if (w == null) {
      signCtx ??= document.createElement('canvas').getContext('2d');
      signCtx.font = `800 ${THEME.css['fs-body']} ${THEME.font}`; // = style.css .gate-sign b
      w = Math.ceil(signCtx.measureText(name).width);
      signWidths.set(name, w);
    }
    return w;
  }
  const sgRect = { left: 0, top: 0, right: 0, bottom: 0 };
  const bossPulse = { st: null, wave: -1, done: new Set() }; // gate signs that pulsed for the boss of this wave
  /** QA 2026-12-01 (Eisenkessel): a sign at the screen edge for every gate off screen (src/gatesign.js). */
  function updateGateSigns() {
    const state = getState();
    // POLISH 2 „Schilder“: the cards and the HUD also keep the map labels of the renderer free (view.avoid).
    const cards = ui.isTitleOpen() ? [] : ui.cardRects();
    const hud = ui.isTitleOpen() ? [] : ui.hudRects();
    view.avoid = cards.concat(hud);
    if (ui.isTitleOpen() || ui.isModalOpen() || isOver(state)) { ui.setGateSigns([]); ui.setBossPointers([]); view.signed = []; return; }
    const map = getMap(state.mapId);
    const mapDef = CONFIG.maps[state.mapId];
    const hidden = alarm.showing;
    const gates = gatesOf(map)
      .map((g, i) => ({ route: g.route, name: gateName(mapDef, i), s: worldToScreen(cam, g.x * T, g.y * T) }))
      .filter((g) => g.route !== hidden);
    // QA 2026-12-01 (Kupferschlucht): the entrance gets a sign, too, so the player sees where the enemies come from.
    // ART E3.2: the signs of a route with a boss this wave carry its dome icon and pulse 2× the first time they show.
    const routes = bossRoutes(state);
    // POLISH 2 „Schilder“ (QA 04.12. Hafenfestung: 6 signs at once): after the first waves the player knows where the
    // enemies come from – an entrance sign stays only on a route with a boss this wave.
    const early = state.wave <= CONFIG.gateSign.entryWaves;
    for (const e of entriesOf(map)) {
      if (early || routes.has(e.route)) gates.push({ route: e.route, name: entryName(map, e.route), kind: 'entry', s: worldToScreen(cam, e.x * T, e.y * T) });
    }
    if (bossPulse.st !== state || bossPulse.wave !== state.wave) { bossPulse.st = state; bossPulse.wave = state.wave; bossPulse.done.clear(); }
    for (const g of gates) {
      g.boss = routes.get(g.route) ?? null;
      g.halfW = signHalfW(signTextW(g.name), g.kind) + (g.boss ? CONFIG.gateSign.size.boss / 2 + CONFIG.gateSign.size.gap / 2 : 0);
    }
    const A = CONFIG.alarm.inset;
    const box = { l: A.side, r: cam.viewW - A.side, t: A.top, b: cam.viewH - A.bottom };
    const signs = gateSigns(gates, box, cards, { l: 0, r: cam.viewW, t: 0, b: cam.viewH }, hud);
    for (const sg of signs) {
      // POLISH 2 „Schilder“ (QA 06.12. Salzküste W12: „Anmarsch“ on the first enemies): over enemies a sign is see-through.
      sgRect.left = sg.x - sg.halfW; sgRect.right = sg.x + sg.halfW;
      sgRect.top = sg.y - CONFIG.gateSign.halfH; sgRect.bottom = sg.y + CONFIG.gateSign.halfH;
      sg.thin = foesUnder(sgRect, foesOnScreen) > 0;
      const key = `${sg.kind}|${sg.route}`;
      if (sg.boss && state.phase === 'wave' && !bossPulse.done.has(key)) { bossPulse.done.add(key); sg.pulse = true; }
    }
    view.signed = signRoutes(signs); // QA 2026-12-02: a front with an edge sign shows no name on the map
    ui.setGateSigns(signs);
    // ART E3.2: a pointer at the edge for every boss off screen (tap: the camera glides to it)
    ui.setBossPointers(clearOfSigns(bossPointers(state, box, (x, y) => worldToScreen(cam, x * T, y * T)), signs));
  }


  /** POLISH 2 „Schilder“: live enemies on screen (screen px), filled once per UI update, reused (no allocation per frame). */
  function screenFoes() {
    const state = getState();
    let n = 0;
    for (const e of state.enemies) {
      if (e.hp <= 0) continue;
      const p = worldToScreen(cam, e.x * T, e.y * T);
      if (p.x < 0 || p.y < 0 || p.x > cam.viewW || p.y > cam.viewH) continue;
      if (n < foesOnScreen.length) { foesOnScreen[n][0] = p.x; foesOnScreen[n][1] = p.y; } else foesOnScreen.push([p.x, p.y]);
      n++;
    }
    foesOnScreen.length = n;
  }

  function updateAlarm(now) {
    const state = getState();
    alarm.showing = null; // exit route of the gate the alarm arrow points to (its gate sign hides)
    if (alarm.map !== state.mapId || alarm.lives === null || state.lives > alarm.lives) { alarm.lives = state.lives; alarm.lost = 0; alarm.map = state.mapId; alarm.gate = 0; }
    if (trackLoss(alarm, state.lives, state.phase, now)) ui.flashHurt();
    const map = getMap(state.mapId);
    const nearT = CONFIG.alarm.nearTiles;
    // SL-032 map 5: the alarm points to the gate the most advanced enemy near an exit heads for.
    let near = null;
    if (state.phase === 'wave') {
      for (const e of state.enemies) {
        if (e.hp <= 0) continue;
        const rest = routeLen(map, e.route) - e.pos;
        if (rest <= nearT && (!near || rest < near.rest)) near = { rest, route: e.route };
      }
    }
    if (near) alarm.gate = exitRoute(map, near.route);
    // SL-025: no enemy at the gate yet, but the front breaks – the alarm points to the gap.
    // QA 07.12.: a held front (second row, frontBreak held) costs no life – no red alarm at the edge.
    alarm.spot = !alarm.lost && !near && front.shown && !front.shown.held ? { x: front.shown.x, y: front.shown.y } : null;
    if ((!alarm.lost && !near && !alarm.spot) || ui.isTitleOpen()) { ui.setAlarm(null); return; }
    const g = alarm.spot ?? gateSpot(map, alarm.gate ?? 0);
    const s = worldToScreen(cam, g.x * T, g.y * T);
    const A = CONFIG.alarm.inset;
    const box = { l: A.side, r: cam.viewW - A.side, t: A.top, b: cam.viewH - A.bottom };
    const onScreen = s.x >= box.l && s.x <= box.r && s.y >= box.t && s.y <= box.b;
    // A visible front break shows itself on the map (red reach); the arrow only points to one off screen.
    if (alarm.spot && onScreen) { ui.setAlarm(null); return; }
    let { x, y } = s;
    if (!onScreen) {
      // Point on the inset box edge in the direction of the gate, seen from the box centre.
      const cx = (box.l + box.r) / 2;
      const cy = (box.t + box.b) / 2;
      const dx = s.x - cx;
      const dy = s.y - cy;
      const f = Math.min(dx ? (dx > 0 ? box.r - cx : box.l - cx) / dx : Infinity, dy ? (dy > 0 ? box.b - cy : box.t - cy) / dy : Infinity);
      x = cx + dx * f;
      y = cy + dy * f;
    }
    if (!alarm.spot) alarm.showing = alarm.gate ?? 0;
    // POLISH 2 „Schilder“ (QA 04.12. Hafenfestung, Art 05.12. Eisenkessel W15): over enemies or the HQ the marker is
    // see-through, so the fight under it stays readable.
    const lift = onScreen ? CONFIG.alarm.lift : 0;
    const ar = { left: x - CONFIG.alarm.halfW, right: x + CONFIG.alarm.halfW, top: y - lift - CONFIG.alarm.halfH, bottom: y - lift + CONFIG.alarm.halfH };
    const hq = map.hq ? worldToScreen(cam, (map.hq.col + 1) * T, (map.hq.row + 1) * T) : null;
    hqPt[0][0] = hq?.x ?? -1e4; hqPt[0][1] = hq?.y ?? -1e4;
    const thin = foesUnder(ar, foesOnScreen) > 0 || foesUnder(ar, hqPt, T * cam.zoom) > 0;
    ui.setAlarm({
      x, y, off: !onScreen, thin, angle: Math.atan2(s.y - y, s.x - x), fade: lossFading(alarm, now),
      text: alarm.lost ? `−${alarm.lost} ♥` : alarm.spot ? t('Front bricht') : t('Gegner am Tor'),
    });
  }

  return { front, cover, alarm, view, updateFront, updateCover, updateGateSigns, screenFoes, updateAlarm };
}
