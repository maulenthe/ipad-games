// Tutorial flow and context-tip memory (moved out of main.js, Code-Atlas Scheibe 25): advances the guided steps, keeps
// the countdown hold in sync, feeds the coach card and runs the route view of step 1 (Art 2026-12-01).
// createCoachFlow(host) → { active, set, markTipSeen, update, fresh }
//   host: { now: () => ({ state, meta, tool, speed, ghost }), ui: () => ui, cam, camView, dispatch, saveMeta,
//           dropTool, playedBefore, lessonOpen? }
//   fresh(): a new match – the route view ends, the finder waits for the HQ lamp again (ART O2).
import { CONFIG } from './config.js';
import { isOver } from './sim/state.js';
import { getMap, gateSpot, routeBox } from './sim/map.js';
import { worldToScreen, fitBoxView, belowBar, snapTop } from './engine/camera.js';
import { challengeIntro } from './sim/challenge.js';
import { isGuided } from './campaign.js';
import { stepAt, stepCount, settle, focusOf, focusTaps, wantsHold, stepText, autoEnds, stepSign } from './tutorial.js';

export function createCoachFlow(host) {
  const T = CONFIG.world.tile;
  const { cam, dispatch } = host;
  const { rectOf, freeArea, glideTo, resetCamera, view } = host.camView;
  let routeView = null; // Art 2026-12-01: tutorial step whose route view is on screen (null = none)
  let lightOnAt = -1e9; // ART O2: performance.now() of the last new match – the tutorial finder waits for the HQ lamp
  const autoStep = { index: null, at: 0, wave: 0 }; // when the current `auto` step came on screen

  /** The tutorial runs only on its own map; on other maps it waits (and tips show). */
  function active() {
    const { state, meta } = host.now();
    return meta.tutorial !== 'done' && state.mapId === CONFIG.tutorialMap;
  }

  function set(progress) {
    const { state, meta } = host.now();
    const ui = host.ui();
    const wasOn = active();
    meta.tutorial = typeof progress === 'number' && progress >= stepCount() ? 'done' : progress;
    host.saveMeta();
    // QA: the challenge waits until the tutorial is over, then shows once (also after skipping).
    // U6 (03.12.): the first match has no challenge toast (the goal bar shows the star); it comes from the second match on.
    const intro = wasOn && meta.tutorial === 'done' && !isOver(state) && host.playedBefore() ? challengeIntro(state) : null;
    if (intro) ui.showToast(intro, 6000, false, true);
    if (meta.tutorial === 'done' && state.hold) dispatch({ type: 'hold', on: false });
  }

  function markTipSeen(id) {
    const { meta } = host.now();
    if (!id || meta.tipsSeen[id]) return;
    meta.tipsSeen[id] = true;
    host.saveMeta();
  }

  /** Screen rectangle of a tile block [col, row, w, h]. */
  function tileRect([c, r, w, h]) {
    const a = worldToScreen(cam, c * T, r * T);
    return { x: a.x, y: a.y, w: w * T * cam.zoom, h: h * T * cam.zoom };
  }

  /** Advances finished steps, keeps the countdown hold in sync, feeds the coach card. */
  function update() {
    const { state, meta, tool, speed, ghost } = host.now();
    const ui = host.ui();
    if (!active()) {
      if (routeView !== null) leaveRouteView(); // „Überspringen“ in step 1
      // Flugzeuge erklären (20.12.): the flyer lesson uses the coach card after the tutorial – it sets the card itself.
      const lesson = !!host.lessonOpen?.();
      if (!lesson) ui.setCoach(null);
      // QA 2026-11-30: a new stage card is read in the build phase – the countdown stands until „Verstanden“.
      // Erstspieler-Pass 2026-12-03: in the guided first match the countdown always waits for the player.
      const hold = state.phase === 'build' && (lesson || ui.stagePending() || (CONFIG.tutorial.guided.hold && isGuided(meta.stars, state)));
      if (hold !== !!state.hold) dispatch({ type: 'hold', on: hold });
      return;
    }
    if (isOver(state)) { set('done'); ui.setCoach(null); return; }
    const i = settle(meta.tutorial, state);
    if (i !== meta.tutorial) {
      // Asked building placed: leave build mode, so the next spotlight is easy to follow.
      const prev = stepAt(meta.tutorial);
      if (prev?.build && tool === prev.build) host.dropTool();
      set(i);
    }
    const step = stepAt(meta.tutorial);
    if (routeView !== null && routeView !== meta.tutorial) leaveRouteView();
    if (!step) { ui.setCoach(null); return; }
    if (step.auto) {
      // QA 2026-12-01: the last card does not block the tips – it closes after a few seconds or with the next wave.
      const now = performance.now() / 1000;
      if (autoStep.index !== meta.tutorial) Object.assign(autoStep, { index: meta.tutorial, at: now, wave: state.wave });
      if (autoEnds(step, now - autoStep.at, state.wave - autoStep.wave)) { set(meta.tutorial + 1); ui.setCoach(null); return; }
    }
    const hold = wantsHold(step, state);
    if (hold !== !!state.hold) dispatch({ type: 'hold', on: hold });
    // ART O2: the first picture of the match belongs to the HQ lamp – the finder and its dim come after it.
    if (performance.now() - lightOnAt < CONFIG.tutorial.lightOnSeconds * 1000) { ui.setCoach(null); return; }
    const cur = host.now().tool; // set() may have dropped the build tool
    const focus = focusOf(step, cur, state, speed, !!(ghost?.pinned && ghost.ok && ghost.type === step.build));
    let rect = null;
    if (focus?.tile) rect = tileRect(focus.tile);
    else if (focus?.ui) rect = ui.uiRect(focus.ui);
    const modal = ui.isModalOpen();
    ui.setCoach({
      step: `Tutorial ${meta.tutorial + 1}/${stepCount()}`,
      index: meta.tutorial,
      count: stepCount(),
      sign: stepSign(step),
      title: step.title ?? null,
      text: stepText(step, state, ui.openTab(), cur, speed),
      tap: !!rect && focusTaps(step),
      next: step.next ?? null,
      last: meta.tutorial === stepCount() - 1,
      rect: modal ? null : rect,
      gate: modal || !step.gate ? null : gateRect(state),
    });
    if (step.view === 'route' && routeView === null && !modal) showRoute();
  }

  // --- Art 2026-12-01: tutorial step 1 shows the whole way of the enemies, entrance to gate ------------
  /** Screen rect of the frame around the exit gate (route 0). */
  function gateRect(state) {
    const g = gateSpot(getMap(state.mapId), 0);
    const s = CONFIG.tutorial.gateFrame;
    return tileRect([g.x - s / 2, g.y - s / 2, s, s]);
  }
  /** Camera fits the whole path into the free area above the coach card (the card never covers the path). */
  function showRoute() {
    const card = rectOf('.coach');
    if (!card || document.querySelector('.coach.up')) return; // the card is not laid out yet: next frame
    const { state, meta } = host.now();
    routeView = meta.tutorial;
    const b = routeBox(getMap(state.mapId), CONFIG.tutorial.routePad);
    const free = freeArea();
    free.bottom = Math.min(free.bottom, card.top - CONFIG.camera.freeMargin);
    // Clean-Pass 2026-12-03 (CEO): a path near the map top takes the map top along – no row under the top bar.
    const box = { x0: b.x0 * T, y0: snapTop(b.y0 * T, CONFIG.camera.topSnap * T), x1: b.x1 * T, y1: b.y1 * T };
    glideTo(belowBar(fitBoxView(cam, box, free, CONFIG.camera.startZoom), cam.viewH, free.top));
  }
  /** The step is over: the camera glides back to the start view of the map. */
  function leaveRouteView() {
    routeView = null;
    const keep = { x: cam.x, y: cam.y, zoom: cam.zoom };
    resetCamera();
    const home = view();
    Object.assign(cam, keep);
    glideTo(home);
  }

  function fresh() {
    lightOnAt = performance.now();
    routeView = null;
  }

  return { active, set, markTipSeen, update, fresh };
}
