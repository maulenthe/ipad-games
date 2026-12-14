// The camera behind the main menu (moved out of main.js, Code-Atlas Scheibe 38). Art 2026-12-01: without a running
// match the menu shows a fixed showcase network (src/sim/showcase.js); with a match it drifts over that match's map.
// createTitleCam(host) → { showcase(t) → showcase state | null, drift(t) }
//   host: { state: () => state, cam, titleOpen: () => bool }
import { CONFIG } from './config.js';
import { getMap } from './sim/map.js';
import { isOver } from './sim/state.js';
import { clampCamera } from './engine/camera.js';
import { createShowcase, stepShowcase, showcaseView } from './sim/showcase.js';

export function createTitleCam(host) {
  const T = CONFIG.world.tile;
  const { cam } = host;
  let showcase = null;
  let last = 0;
  let acc = 0;

  /** The showcase state for this frame, or null while a match runs (then the menu drifts over its map). */
  function showcaseFrame(t) {
    const state = host.state();
    if (!host.titleOpen() || (!isOver(state) && (state.wave > 0 || state.buildings.length > 1))) { last = 0; return null; }
    const S = CONFIG.menu.showcase;
    showcase ??= createShowcase(S);
    const dt = 1 / CONFIG.sim.tickRate;
    if (last) acc = Math.min(acc + (t - last), dt * S.maxStepsPerFrame);
    last = t;
    while (acc >= dt) { stepShowcase(showcase, dt, S); acc -= dt; }
    const v = showcaseView(cam.viewW, t, S);
    cam.zoom = v.zoom;
    cam.x = v.x;
    cam.y = v.y;
    return showcase;
  }

  /** Camera path behind the main menu: a slow figure around the HQ, which sits right of the buttons. */
  function drift(t) {
    const M = CONFIG.menu;
    const hq = getMap(host.state().mapId).hq;
    cam.zoom = M.zoom;
    cam.x = (hq.col + 1) * T - (cam.viewW * 0.22) / cam.zoom + Math.sin(t * M.drift.speed) * M.drift.tilesX * T;
    cam.y = (hq.row + 1) * T + Math.sin(t * M.drift.speed * 1.7) * M.drift.tilesY * T;
    clampCamera(cam, true); // the HQ stays right of the menu buttons, also near the board edge
  }

  return { showcase: showcaseFrame, drift };
}
