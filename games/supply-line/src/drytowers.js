// Code-Atlas Scheibe 40 (15.12.): „Zeigen ›“ for towers without ammo – the dry marks, the camera on them and the
// tap on a node advice (lab, research, HQ/depot). Moved out of main.js; main keeps tool, ghost and selection and
// hands them in through `pick`.
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { def, centerOf } from './sim/network.js';
import { isUnlocked, isAvailable } from './sim/buildings.js';
import { supplyCheck } from './sim/stats.js';
import { supplyStep, stepTarget, depotSpotFor } from './netplan.js';
import { feedCause } from './feedcause.js';
import { ammoComing } from './marks.js';
import { fitBoxView } from './engine/camera.js';

/**
 * deps: state(), selectedId(), pick({ tool, ghost, selectedId }) (sets main's values), ui(), cam, glideTo, freeArea,
 * fc (forecast run), advise(), duelAdvice(), goldPreview(shown), slowStep(state, check), showJammer().
 */
export function createDryTowers(deps) {
  const { cam, glideTo, freeArea, fc } = deps;
  const T = CONFIG.world.tile;
  let dryMark = null; // { list: [{ id, secs }], spot, until } (real seconds)

  function showDryTowers() {
    const state = deps.state();
    // QA 2026-12-02: with a forecast the button shows the towers that would stand empty in the next wave.
    const forecast = fc.shown && fc.shown.wave === state.wave + 1 && !fc.shown.ok;
    const c = forecast ? fc.shown : supplyCheck(state);
    if (!c || c.ok) return;
    // Erstspieler-Pass (CEO 2026-12-03): a node step leads to its goal – the lab to build, the research, or the node.
    const step0 = deps.advise() && !(forecast && (deps.duelAdvice() || deps.goldPreview(fc.shown))) ? supplyStep(state, c) : null;
    const step = forecast && step0?.kind === 'chain' && step0.fix ? deps.slowStep(state, c) ?? step0 : step0; // QA 07.12.
    if (goToStep(stepTarget(state, step))) return;
    const list = c.list.filter(({ id }) => state.buildings.some((b) => b.id === id));
    if (!list.length) { deps.ui().showToast(t('Diese Türme stehen nicht mehr')); return; }
    deps.pick({ tool: null, ghost: null, selectedId: null });
    // QA 2026-12-02 (Rostfluss W5): with the depot step the button also marks the free tile for the new depot.
    const spot = supplyStep(state, c)?.kind === 'depot' ? depotSpotFor(state, list.map((x) => x.id)) : null;
    dryMark = { list, spot, until: performance.now() / 1000 + CONFIG.preview.dryMarkSeconds };
    frameTowers(list, spot);
  }

  /**
   * Erstspieler-Pass (CEO 2026-12-03): carries out a tap on a node advice. 'lab': the lab is picked for building,
   * 'tech': research opens at the node, 'node': the HQ/depot is selected and framed (its panel shows the upgrade).
   * Returns false for 'towers' (the caller marks the dry towers).
   */
  function goToStep(target) {
    const state = deps.state();
    if (target.kind === 'lab') {
      if (!isAvailable(state, 'lab') || !isUnlocked(state, 'lab')) return false;
      deps.pick({ tool: 'lab', ghost: null, selectedId: null });
      deps.ui().showToast(t('Baue ein Labor – danach erforsche „{name}“', { name: CONFIG.tech.nodes[target.tech].name }), 3200);
      return true;
    }
    if (target.kind === 'tech') { deps.ui().openResearch(target.tech); return true; }
    if (target.kind === 'node') {
      const b = state.buildings.find((x) => x.id === target.id);
      if (!b) return false;
      deps.pick({ tool: null, ghost: null, selectedId: b.id });
      const c = centerOf(b);
      glideTo({ x: c.x * T, y: c.y * T, zoom: cam.zoom });
      return true;
    }
    return false;
  }

  /**
   * UX-Pass U3: „Zeigen ›“ in the tower panel – where the ammo is missing. Build phase: the wave preview opens (the one
   * place of the diagnosis) and the towers the forecast sees empty get their marks. Wave: the camera frames the towers
   * that stand empty now (their marks stand on the map).
   */
  function showCause() {
    const state = deps.state();
    const id = deps.selectedId();
    const sel = state.buildings.find((x) => x.id === id);
    deps.pick({ selectedId: null });
    // QA 2026-12-04: a tower in a radio hole shows the jammer, not the dry towers.
    if (state.phase === 'wave' && sel && feedCause(state, sel)?.kind === 'radio') { deps.showJammer(); return; }
    if (state.phase === 'build') { deps.ui().openPreview(); showDryTowers(); return; }
    const list = state.buildings.filter((b) => def(b.type).tower && b.status === 'noAmmo').map((b) => ({ id: b.id }));
    if (list.length) frameTowers(list, null);
  }

  /** UX-Pass U3: the panel offers „Zeigen ›“ for a tower without ammo or with little (not while ammo is on the way). */
  function showsCause(b) {
    return (b.status === 'noAmmo' || b.status === 'lowAmmo') && !ammoComing(deps.state(), b);
  }

  /** The camera frames towers `list` ([{ id }]) and a free depot tile `spot` (or null) in the free area. */
  function frameTowers(list, spot) {
    const state = deps.state();
    const pad = CONFIG.camera.netPad;
    const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    if (spot) {
      const s = def('depot').size;
      box.x0 = (spot.col - pad) * T; box.y0 = (spot.row - pad) * T;
      box.x1 = (spot.col + s + pad) * T; box.y1 = (spot.row + s + pad) * T;
    }
    for (const { id } of list) {
      const b = state.buildings.find((x) => x.id === id);
      const s = def(b.type).size;
      box.x0 = Math.min(box.x0, (b.col - pad) * T);
      box.y0 = Math.min(box.y0, (b.row - pad) * T);
      box.x1 = Math.max(box.x1, (b.col + s + pad) * T);
      box.y1 = Math.max(box.y1, (b.row + s + pad) * T);
    }
    glideTo(fitBoxView(cam, box, freeArea(), CONFIG.camera.startZoom));
  }

  /** Marks of the empty towers while they last (null otherwise); a new wave ends them. */
  function dryMarkView(now) {
    if (!dryMark) return null;
    if (now >= dryMark.until || deps.state().phase === 'wave') { dryMark = null; return null; }
    return { list: dryMark.list, spot: dryMark.spot, left: dryMark.until - now };
  }

  return { showDryTowers, goToStep, showCause, showsCause, dryMarkView };
}
