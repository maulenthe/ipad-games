// Map watchers (moved out of main.js, Code-Atlas Scheibe 15): what the map shows on top of the match and checks only a
// few times per second – the front break (SL-025), the red path coverage of the build phase (QA 2026-12-01) and the
// gate and entrance signs at the screen edge with the boss pointers (QA 2026-12-01, ART E3.2, POLISH 2 „Schilder“).
// Each remembers its state object, so a new or loaded match starts fresh.
// createMapWatch(ui, cam, getState, alarmShowing, foesOnScreen) → { front, cover, view, updateFront, updateCover,
//   updateGateSigns }. front.shown / cover.shown / view.signed / view.avoid go to the renderer.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { isOver } from './sim/state.js';
import { getMap, gatesOf, entriesOf } from './sim/map.js';
import { frontBreak, coverageHint } from './sim/breach.js';
import { worldToScreen } from './engine/camera.js';
import { gateSigns, gateName, entryName, signRoutes, signHalfW } from './gatesign.js';
import { bossRoutes, bossPointers, clearOfSigns } from './bossview.js';
import { foesUnder } from './signfit.js';

export function createMapWatch(ui, cam, getState, alarmShowing, foesOnScreen) {
  const T = CONFIG.world.tile;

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
    const hidden = alarmShowing();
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

  return { front, cover, view, updateFront, updateCover, updateGateSigns };
}
