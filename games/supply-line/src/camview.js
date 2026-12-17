// Code-Umbau Scheibe 8 (Code-Atlas): the camera views of main.js – start view, free area beside the HUD, glides.
// host.now() → { state, selectedId }. No game state changes here; only the camera object `cam`.
import { CONFIG } from './config.js';
import { def } from './sim/network.js';
import { TERRAIN, getMap } from './sim/map.js';
import { setViewport, worldToScreen, clampCamera, fitRowsView, revealLeftOf, fitBoxView, clearView, zoomTries, belowBar, startRows } from './engine/camera.js';
import { netGaps } from './netgap.js';
import { airHidden } from './airview.js';
import { waveGroups, waveCount } from './sim/waves.js';

const T = CONFIG.world.tile;

export function createCamView(cam, host) {
  let state;
  let selectedId;
  const sync = () => ({ state, selectedId } = host.now());
  let glide = null; // { from, to, t0, hold, dur, home } – camera views { x, y, zoom }; touch input cancels it
  let revealedId = null; // the selection the camera already moved for (once per selection: the player may pan back)
  let airShown = ''; // map|wave the camera already moved the air route out from under the preview for (revealAir)
  const view = () => ({ x: cam.x, y: cam.y, zoom: cam.zoom });
  const startView = () => getMap(state.mapId).camera;

  /** Puts the camera on the start view of the current map. */
  function resetCamera() {
    const v = startView();
    cam.x = (v.col + 0.5) * T;
    cam.y = (v.row + 0.5) * T;
    cam.zoom = CONFIG.camera.startZoom;
    // Art 2026-12-01: the start view is centred in the free area between the top bar and the build bar
    // (and the wave card), not in the screen centre – fewer fields lie under the HUD.
    const top = document.querySelector('.hud-bar')?.getBoundingClientRect().bottom || 0;
    const barTop = document.querySelector('.build-tabs')?.getBoundingClientRect().top || document.querySelector('.build-bar')?.getBoundingClientRect().top || cam.viewH;
    if (!v.rows) cam.y -= ((top + Math.min(barTop, cam.viewH)) / 2 - cam.viewH / 2) / cam.zoom;
    // Clean-Pass 2026-12-03 (CEO, Eisenkessel W9): no map row lies under the top bar at the start. A plain view that
    // would put the map top under the bar shows the rows from the map top to CONFIG.camera.focusBelow rows below its
    // focus instead (startRows in camera.js).
    const rows = startRows(v, worldToScreen(cam, 0, 0).y < top, state.world.rows, CONFIG.camera);
    // QA 2026-12-01: a map may name rows that must be visible at the start (Eisenkessel: ore and coal
    // behind both fronts). Zoom out just enough to show them between the top bar and the build bar.
    if (rows) {
      // QA 2026-12-01 (Messingküste): the rows also stay above the wave preview (bottom right, over the wave button),
      // so the south pier is visible at the start. The preview may not be drawn yet: reserve its wave-1 height.
      const btnTop = document.querySelector('.wave-btn')?.getBoundingClientRect().top || cam.viewH;
      const bottom = Math.min(barTop, btnTop - CONFIG.camera.previewReserve, cam.viewH);
      const width = v.cols ? (v.cols[1] - v.cols[0] + 1) * T : 0;
      const fit = fitRowsView(cam, rows[0] * T, (rows[1] + 1) * T, top, bottom, CONFIG.camera.startZoom, width);
      if (v.cols) cam.x = ((v.cols[0] + v.cols[1] + 1) / 2) * T;
      cam.y = fit.y;
      cam.zoom = fit.zoom;
    }
    // U9 „Karte frei“ (POLISH 2): no path tile and no HQ under the HUD – the view pans, then zooms out a little.
    {
      const C = CONFIG.camera;
      const hq = getMap(state.mapId).hq;
      const board = { w: state.world.cols * T, h: state.world.rows * T };
      // A map with named rows (v.rows) keeps them: its view may only zoom out (down to the camera's own limit).
      const lo = v.rows ? C.minZoom : Math.min(C.clearMinZoom, cam.zoom);
      const zooms = zoomTries(cam.zoom, lo, v.rows ? cam.zoom : Math.max(cam.zoom, C.startZoom), C.clearZoomStep);
      const o = { T, zooms, reach: C.clearReach, step: C.clearStep, top, edge: C.edgeTiles * T, bottom: Math.min(barTop, cam.viewH) };
      const v2 = clearView(cam, view(), pathPoints(), hqBox(hq), hudRects(), board, o);
      cam.x = v2.x; cam.y = v2.y; cam.zoom = v2.zoom;
    }
    // The last guard: the zoom limit may leave the band taller than the free area – the map top still wins.
    cam.y = belowBar({ x: cam.x, y: cam.y, zoom: cam.zoom }, cam.viewH, top).y;
    cam.bounds = { minX: 0, minY: 0, maxX: state.world.cols * T, maxY: state.world.rows * T };
    // POLISH 2 „Kamera zeigt Schwarz“: panning and glides show at most edgeTiles of table beside the board.
    cam.edge = CONFIG.camera.edgeTiles * T;
    cam.top = top;
    cam.bottom = Math.min(barTop, cam.viewH);
    setViewport(cam, cam.viewW, cam.viewH);
  }

  // --- Free area (Art 2026-12-01): fields, signs and gates never lie under a HUD element -----------
  /** Visible rect of the first matching, shown element, or null. */
  function rectOf(sel) {
    const e = document.querySelector(sel);
    if (!e || e.classList.contains('hidden')) return null;
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? r : null;
  }

  /** Screen rect free of HUD: below the top bar, above build bar and wave card, left of an open panel. */
  function freeArea() {
    const m = CONFIG.camera.freeMargin;
    const bottoms = ['.build-tabs', '.build-bar', '.preview', '.wave-btn'].map((s) => rectOf(s)?.top ?? cam.viewH);
    return {
      left: m,
      top: (rectOf('.hud-bar')?.bottom ?? 0) + m,
      right: (rectOf('.info') ? rectOf('.info').left : cam.viewW) - m,
      bottom: Math.min(cam.viewH, ...bottoms) - m,
    };
  }

  /** U9 „Karte frei“ (POLISH 2): HUD elements that may cover the map – top bar, build bar, wave card, boss bar. */
  const HUD_COVER = ['.hud-bar', '.build-tabs', '.build-bar', '.preview', '.wave-btn', '.net-btn', '.boss'];

  /** U9: centres of all path tiles of the map (world px) – the start view keeps them out from under the HUD. */
  function pathPoints() {
    const map = getMap(state.mapId);
    const pts = [];
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) if (map.terrain[r * map.cols + c] === TERRAIN.path) pts.push([(c + 0.5) * T, (r + 0.5) * T]);
    }
    return pts;
  }

  /** U9: world box of the HQ plus CONFIG.camera.hqPad tiles – the start view shows the whole HQ, free of the HUD. */
  function hqBox(hq) {
    const p = CONFIG.camera.hqPad;
    const s = def('hq').size;
    return { x0: (hq.col - p) * T, y0: (hq.row - p) * T, x1: (hq.col + s + p) * T, y1: (hq.row + s + p) * T };
  }

  /**
   * U9: screen rects of the HUD (HUD_COVER, freeMargin px larger), plus the wave preview over the wave button:
   * at the start it may not be drawn yet (QA 2026-12-01), so its wave-1 height is reserved.
   */
  function hudRects() {
    const m = CONFIG.camera.freeMargin;
    const out = [];
    for (const sel of HUD_COVER) {
      for (const e of document.querySelectorAll(sel)) {
        if (e.classList.contains('hidden')) continue;
        const r = e.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) out.push({ left: r.left - m, top: r.top - m, right: r.right + m, bottom: r.bottom + m });
      }
    }
    const btn = rectOf('.wave-btn');
    if (btn) out.push({ left: btn.left - m, top: btn.top - CONFIG.camera.previewReserve - m, right: btn.right + m, bottom: btn.top });
    return out;
  }

  /** Path tiles in view and those whose centre lies under a HUD element ({ path, off, hidden, where, zoom }). */
  function hudCover() {
    const map = getMap(state.mapId);
    const rects = HUD_COVER.flatMap((sel) => [...document.querySelectorAll(sel)].filter((e) => !e.classList.contains('hidden'))
      .map((e) => [sel, e.getBoundingClientRect()])).filter(([, r]) => r.width > 0 && r.height > 0);
    let path = 0, off = 0, hidden = 0;
    const where = {};
    for (let r = 0; r < map.rows; r++) {
      for (let c = 0; c < map.cols; c++) {
        if (map.terrain[r * map.cols + c] !== TERRAIN.path) continue;
        path++;
        const p = worldToScreen(cam, (c + 0.5) * T, (r + 0.5) * T);
        if (p.x < 0 || p.y < 0 || p.x > cam.viewW || p.y > cam.viewH) { off++; continue; }
        const hit = rects.find(([, b]) => p.x >= b.left && p.x <= b.right && p.y >= b.top && p.y <= b.bottom);
        if (hit) { hidden++; where[hit[0]] = (where[hit[0]] ?? 0) + 1; }
      }
    }
    return { path, off, hidden, where: JSON.stringify(where), zoom: cam.zoom };
  }

  /** QA 2026-12-05 (Eisgang W8): screen band for the gap labels on the map – under the top bar, above the build bar. */
  // POLISH (Art 17.12., Eisenkessel W5): the front names on maps with piers use the same band.
  function gapLabelBox() {
    if (!getMap(state.mapId).piers && !netGaps(state).some((g) => g.spot)) return null;
    const m = CONFIG.camera.freeMargin;
    const bottoms = ['.build-tabs', '.build-bar'].map((sel) => rectOf(sel)?.top ?? cam.viewH);
    return { top: (rectOf('.hud-bar')?.bottom ?? 0) + m, bottom: Math.min(cam.viewH, ...bottoms) - m };
  }

  /** „Netz-Ansicht“: the camera glides to show all buildings in the free area. */
  function frameNet() {
    if (!state.buildings.length) return;
    const pad = CONFIG.camera.netPad;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const b of state.buildings) {
      const s = def(b.type).size;
      box.x0 = Math.min(box.x0, (b.col - pad) * T);
      box.y0 = Math.min(box.y0, (b.row - pad) * T);
      box.x1 = Math.max(box.x1, (b.col + s + pad) * T);
      box.y1 = Math.max(box.y1, (b.row + s + pad) * T);
    }
    glideTo(fitBoxView(cam, box, freeArea(), CONFIG.camera.startZoom));
  }

  /** Art 2026-12-01: a selected building under the open panel glides left of the panel. */
  function revealSelection() {
    if (selectedId === revealedId) return;
    revealedId = selectedId;
    const b = selectedId === null ? null : state.buildings.find((x) => x.id === selectedId);
    const panel = b && rectOf('.info');
    if (!panel) return;
    const at = { ...cam, ...(glide ? glide.to : view()) }; // where the camera is going
    const s = def(b.type).size;
    const top = worldToScreen(at, 0, b.row * T).y;
    const bottom = worldToScreen(at, 0, (b.row + s) * T).y;
    if (bottom < panel.top || top > panel.bottom) return;
    const x = revealLeftOf(at, b.col * T, (b.col + s) * T, panel.left, CONFIG.camera.panelGap);
    if (x !== at.x) glideTo({ x, y: at.y, zoom: at.zoom });
  }

  /**
   * POLISH (QA 17.12., Kohlental W10): before a wave with flyers the open air route („Armbrüste an die rote Linie“)
   * lay under the open wave preview; the player saw it only after „Armbrust ›“. Once per wave the camera glides it
   * left of the preview – not while a panel is open or another glide runs (the player may pan back).
   */
  function revealAir() {
    const key = `${state.mapId}|${state.wave}`;
    if (airShown === key || state.phase !== 'build' || selectedId != null || glide) return;
    const panel = rectOf('.preview');
    if (!panel) return;
    airShown = key;
    const num = state.wave + 1;
    if (num > waveCount(state) || !waveGroups(num, state).some((g) => CONFIG.enemies[g.type]?.air)) return;
    const m = CONFIG.camera.freeMargin;
    const free = { left: m, top: (rectOf('.hud-bar')?.bottom ?? 0) + m, right: cam.viewW, bottom: (rectOf('.build-bar')?.top ?? cam.viewH) - m };
    const hid = airHidden(state, getMap(state.mapId), cam, panel, free);
    if (!hid) return;
    const x = revealLeftOf(cam, hid.x0 - T, hid.x1 + T, panel.left, CONFIG.camera.panelGap); // a tile beside the line
    if (x !== cam.x) glideTo({ x, y: cam.y, zoom: cam.zoom });
  }

  // --- Camera glide (QA): overview at the match start, tap on the alarm arrow ---------------
  /** home: the glide ends on the start view measured when the hold ends (homeView). */
    function glideTo(to, hold = 0, dur = CONFIG.camera.glideSeconds, home = false) {
      glide = { from: view(), to, t0: performance.now() / 1000, hold, dur, home };
    }

  /**
   * U9 „Karte frei“: the start view of the map, measured against the HUD as it stands now (the camera stays). A glide
   * with `home` takes this view as its goal when the hold ends – then the build bar and the wave preview are laid out.
   */
  function homeView() {
    const keep = view();
    resetCamera();
    const home = view();
    Object.assign(cam, keep);
    return home;
  }

  function stepGlide(now) {
    if (!glide) return;
    if (glide.home && now >= glide.t0 + glide.hold) {
      glide.home = false;
      glide.to = homeView();
      glide.from = view();
    }
    const k = Math.max(0, Math.min(1, (now - glide.t0 - glide.hold) / glide.dur));
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; // ease in-out
    const { from: a, to: b } = glide;
    cam.zoom = a.zoom + (b.zoom - a.zoom) * e;
    cam.x = a.x + (b.x - a.x) * e;
    cam.y = a.y + (b.y - a.y) * e;
    clampCamera(cam);
    if (k >= 1) glide = null;
  }

  /** New match: the camera shows the whole map (path, gate, HQ), then glides to the start view. */
  function startIntro() {
    const start = view();
    const mw = state.world.cols * T;
    const mh = state.world.rows * T;
    cam.zoom = Math.max(CONFIG.camera.minZoom, Math.min(cam.viewW / mw, cam.viewH / mh));
    cam.x = mw / 2;
    cam.y = mh / 2;
    const I = CONFIG.camera.intro;
    glideTo(start, I.holdSeconds, I.glideSeconds, true);
  }

  // every entry point reads the current match first
  const fresh = (f) => (...a) => { sync(); return f(...a); };
  return {
    view, rectOf, freeArea, gliding: () => !!glide, stopGlide: () => { glide = null; },
    resetCamera: fresh(resetCamera), hudCover: fresh(hudCover), gapLabelBox: fresh(gapLabelBox), frameNet: fresh(frameNet),
    revealSelection: fresh(revealSelection), revealAir: fresh(revealAir), glideTo, homeView: fresh(homeView), stepGlide: fresh(stepGlide), startIntro: fresh(startIntro),
  };
}
