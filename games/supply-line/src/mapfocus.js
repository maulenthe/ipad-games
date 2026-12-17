// Code-Atlas Scheibe 41 (17.12.): where a „Zeigen ›“ leads – the warning line, the supply button of the wave preview, the
// cause button of a panel and the gaps of the network (way back, thaw card). The camera glides there and the tool, the
// pinned preview or the panel opens. Moved out of main.js; main keeps tool, ghost and selection and hands them in
// through `pick`, as drytowers.js does. The rules stay as they were.
import { CONFIG } from './config.js';
import { getNetwork, def, centerOf, linkMid } from './sim/network.js';
import { isUnlocked, isAvailable } from './sim/buildings.js';
import { chainPlan } from './sim/chainplan.js';
import { isConvoy } from './sim/convoy.js';
import { trialSpot } from './sim/trial.js';
import { threatJam, convoyRoute } from './threatalerts.js';
import { netGaps, gapFor, gapAlert, gapCostsStar } from './netgap.js';
import { feedCause } from './feedcause.js';
import { airSpot, airNear, airDepotSpot } from './placement.js';
import { fitBoxView } from './engine/camera.js';

/**
 * deps: state(), tool(), pick({ tool, ghost, selectedId }) (sets main's values), pinGhost(col, row), ui(), cam, glideTo,
 * freeArea(), glideToEntry(route), jammerSpot(), showDryTowers(), buildChainPlan(), openThaw(), wavePole(col, row).
 */
export function createMapFocus(deps) {
  const { cam, glideTo, freeArea } = deps;
  const T = CONFIG.world.tile;
  let peekUntil = 0; // QA-Spaß 04.12. (Saboteur): „Zeigen ›“ at a link shows the network view for a moment
  let gapFix = null; // POLISH 4: { id, ashore, col, row } – the depot of a way back fixGap pinned

  /** The camera glides to tile coordinates (x, y), the zoom stays. */
  const glide = (x, y) => glideTo({ x: x * T, y: y * T, zoom: cam.zoom });
  /** QA-SOFORT 17.12. (Nordlager W4: the outpost lay under the open wave preview): tile (x, y) in the middle of the free map. */
  const glideFree = (x, y) => glideTo(fitBoxView(cam, { x0: x * T, y0: y * T, x1: x * T, y1: y * T }, freeArea(), cam.zoom));

  /** QA-Spaß 04.12.: glide to a depot link and show the network view for CONFIG.settings.netPeek seconds. */
  function showLink(key) {
    const l = getNetwork(deps.state()).links.find((x) => x.key === key);
    if (!l) return;
    deps.pick({ tool: null, ghost: null });
    const m = linkMid(l);
    glide(m.x, m.y);
    peekUntil = performance.now() + CONFIG.settings.netPeek * 1000;
  }

  /** „Zeigen ›“ of the jammer line: the first way in the radio hole (network view), else the entry of the jammers. */
  function showJamZone() {
    const z = threatJam(deps.state());
    if (!z) return;
    if (z.links.length) { showLink(z.links[0]); return; }
    deps.glideToEntry(z.routes[0] ?? 0);
  }

  /** Probe Tross: glide to the living wagon, in the build phase to the entry of the next wagon's path. */
  function showConvoy() {
    const state = deps.state();
    const e = state.enemies.find((x) => x.hp > 0 && isConvoy(x.type));
    if (e) { deps.pick({ tool: null, ghost: null }); glide(e.x, e.y); return; }
    const r = convoyRoute(state, state.wave + 1);
    if (r >= 0) deps.glideToEntry(r);
  }

  function showJammer() {
    const h = deps.jammerSpot();
    if (!h) return;
    deps.pick({ tool: null, ghost: null });
    glide(h.x, h.y);
  }

  /** Netz verständlich Teil 1: one map line for the gaps of the network; „Depot setzen ›“ pins the ghost depot. */
  function gapLine() {
    const state = deps.state();
    const gaps = netGaps(state);
    const a = gapAlert(gaps, gaps.length > 0 && gapCostsStar(state));
    // Eisgang-Entscheidungskarte: a cut-off bank opens the card with both ways (Brücken-Weg or Ufer aufgeben).
    return a ? { kind: 'warn', id: 'gap', focus: a.ashore ? 'shore:' : 'gap:', text: a.text, act: a.act } : null;
  }

  /**
   * The button under the panel head: a building without a route places the ghost depot (fixGap); a factory, the lab
   * or the hall that waits goes to the place of its step (feedcause.js): the build tool of the missing maker, the
   * busy node's panel, or the ghost depot of a maker outside the network.
   */
  function fixCause(id) {
    const state = deps.state();
    const b = id != null ? state.buildings.find((x) => x.id === id) : null;
    const target = b && getNetwork(state).online(b) ? feedCause(state, b)?.target : null;
    if (!target) { fixGap(id); return; }
    if (target.gap != null) { fixGap(target.gap); return; }
    if (target.jammer) { showJammer(); return; }
    if (target.tool) {
      if (!isAvailable(state, target.tool)) return;
      // Not researched yet: research opens at its node (the step names the maker, the tree says what it costs).
      if (!isUnlocked(state, target.tool)) { deps.ui().openResearch(def(target.tool).tech); return; }
      deps.pick({ selectedId: null, ghost: null, tool: target.tool });
      return;
    }
    const node = state.buildings.find((x) => x.id === target.id);
    if (!node) return;
    deps.pick({ selectedId: node.id });
    const c = centerOf(node);
    glide(c.x, c.y);
  }

  // Netz verständlich Teil 1: „Depot setzen ›“ – the depot tool with the preview pinned on the ghost of the building's gap
  // (or the first gap). The player still confirms with ✓ (SL-030).
  function fixGap(id) {
    const state = deps.state();
    const gaps = netGaps(state).filter((g) => g.spot);
    const b = id != null ? state.buildings.find((x) => x.id === id) : null;
    pinGap((b && gapFor(state, b)) || gaps[0], b?.id ?? null);
  }

  /** Depot tool on, preview pinned on the gap's next depot, the camera glides there. */
  function pinGap(gap, id) {
    const state = deps.state();
    if (!gap?.spot) return;
    if (!isAvailable(state, 'depot') || !isUnlocked(state, 'depot')) return;
    deps.pick({ selectedId: null, tool: 'depot' });
    deps.pinGhost(gap.spot.col, gap.spot.row);
    gapFix = { id, ashore: !!gap.ashore, col: gap.spot.col, row: gap.spot.row };
    glide(gap.spot.col + 0.5, gap.spot.row + 0.5);
  }

  /** POLISH 4 (QA 06.12., Eisgang W7): does a depot on (col, row) answer the way back fixGap pinned? Ask before the build. */
  const gapAt = (tool, col, row) => tool === 'depot' && gapFix?.col === col && gapFix?.row === row;

  /**
   * POLISH 4: a way back needs several depots, but only the first one stood as a preview. After that depot the next mark
   * of the same gap is pinned (while the depot tool is still on, i.e. the gold reaches). Any other build ends the way back.
   */
  function afterBuild(chained) {
    const was = gapFix;
    gapFix = null;
    if (!chained || deps.tool() !== 'depot') return;
    const state = deps.state();
    const b = was.id != null ? state.buildings.find((x) => x.id === was.id) : null;
    pinGap(b ? gapFor(state, b) : netGaps(state).find((g) => g.spot && g.ashore === was.ashore), b?.id ?? null);
  }

  /** Art 2026-11-30: tap on the warning line – the camera shows the tower, its panel gives the advice. */
  // Also the wave report: „Zeigen ›“ at the bottleneck goes to the tower that stood empty longest.
  function onAlert(id) {
    if (typeof id === 'string' && id.startsWith('link:')) { showLink(id.slice(5)); return; }
    if (id === 'gap:') { fixGap(null); return; }
    if (id === 'shore:') { deps.openThaw(); return; }
    if (id === 'convoy:') { showConvoy(); return; }
    if (id === 'jammer:') { showJammer(); return; }
    if (id === 'jamzone:') { showJamZone(); return; }
    const b = deps.state().buildings.find((x) => x.id === id);
    if (!b) return;
    deps.pick({ tool: null, ghost: null, selectedId: b.id });
    const c = centerOf(b);
    glide(c.x, c.y);
  }

  /** The button of the wave preview's supply line („Armbrust ›“, „Flak ›“, „Mine ›“, „Depot ›“, „Zeigen ›“). */
  function onSupply(pole) {
    const state = deps.state();
    // QA-Spaß 15.12. (Gletscher W20): „Flak ›“ – the flak on the tile with the most open air route, pinned when its chain stands.
    // QA-SOFORT 17.12. (Nordlager W4): the chain is planned for that tile – with two HQs in the flak's camp.
    if (pole?.air) { const at = airSpot(state, pole.tower); pole = { ...pole, ...at, pin: !chainPlan(state, pole.tower, at) }; }
    // Kohlental (QA-Spaß 16.12.): no tile in the network reaches the air route – the depot comes first, at the line.
    const near = pole?.air && pole.col == null ? airNear(state) : null;
    // QA-SOFORT 17.12.: the depot stands pinned on the tile the air need counts with (src/airneed.js).
    if (near) {
      deps.pick({ tool: 'depot', ghost: null, selectedId: null });
      glide(near.x, near.y);
      const spot = airDepotSpot(state);
      if (spot) deps.pinGhost(spot.col, spot.row);
      return;
    }
    if (!pole || pole.col == null) { deps.showDryTowers(); return; }
    // QA-SOFORT 17.12. (W1): „Kette + Armbrust ›“ builds the bolt chain as „Kette bauen“ does, then pins the crossbow on the
    // best free tile again (the chain may stand on the tile picked before).
    // QA-SOFORT 17.12. (Nordlager): the pinned crossbow puts the chain into its camp (main.js shownPlan).
    if (pole.chain) { deps.pick({ tool: pole.tower }); deps.pinGhost(pole.col, pole.row); deps.buildChainPlan(); pole = { ...pole, ...trialSpot(state, pole.tower, pole.route) }; }
    // QA-Spaß 15.12. (Gletscher W17, „Erz fehlt“): „Zeigen ›“ does what a tap on the pole does – glide there, wave its
    // pennant once (ART AG2) and choose the tower whose Kettenplan runs over the poles.
    deps.pick({ tool: pole.tower, ghost: null, selectedId: null });
    glideFree(pole.col + 0.5, pole.row + 0.5); // the preview stays open after its button
    if (!pole.field) deps.wavePole(pole.col, pole.row); // field: a free tile (sim/airstarve.js)
    if (pole.pin) deps.pinGhost(pole.col, pole.row);
  }

  return { onAlert, onSupply, fixCause, fixGap, showJammer, gapLine, gapAt, afterBuild, glideFree, peeking: () => performance.now() < peekUntil };
}
