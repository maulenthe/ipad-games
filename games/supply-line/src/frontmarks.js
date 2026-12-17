// Code-Atlas Scheibe 34 (13.12.): marks that name a front on the map – pier names and the storm pill at a gate.
// Draws only (ART layer 6, camera set); render.js passes its context, the zoom and the pill of the sign layer.
import { CONFIG } from './config.js';
import { THEME } from './theme.js';
import { gateSpot, exitRoute } from './sim/map.js';
import { waveStorms } from './sim/waves.js';
import { pierLabelX, pillY } from './gatesign.js';

export function createFrontMarks(ctx, { zoom, gapPill }) {
  /**
   * Pier names (maps with several routes; the wave preview counts the enemies per pier). QA 2026-12-02 (Eisenkessel):
   * every front has one readable name. A route whose entrance has a sign at the screen edge (signRoutes) shows no
   * name on the map; else the name stands whole inside the view (pierLabelX). POLISH (Art 17.12., Eisenkessel W5: only
   * „lfront“ showed under the build bar): box = the screen band between top bar and build bar – the name stays in it.
   */
  function drawPierNames(map, signRoutes, T, cam, box) {
    if (!map.piers) return;
    const half = cam.viewW / 2 / cam.zoom;
    const margin = CONFIG.gateSign.labelMargin / cam.zoom;
    ctx.fillStyle = THEME.text;
    // POLISH 5 (Art 07.12.): on the overview the name never drops under labelPx screen px (≈ 9 px before).
    ctx.font = `700 ${Math.round(Math.max(T * 0.36, CONFIG.gateSign.labelPx / cam.zoom))}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const h = Math.max(T * 0.36, CONFIG.gateSign.labelPx / cam.zoom) * 0.6;
    // ART Y (13.12.): by day the light name gets a dark halo – it stands on meadow and on water.
    const halo = map.day ? THEME.pierHalo : null;
    if (halo) { ctx.strokeStyle = halo.color; ctx.lineWidth = halo.w / cam.zoom; ctx.lineJoin = 'round'; }
    map.piers.forEach((p, route) => {
      if (signRoutes?.includes(route)) return;
      const halfW = ctx.measureText(p.name).width / 2;
      const x = pierLabelX(p.label[0] * T, halfW, cam.x - half + margin, cam.x + half - margin);
      const y = pillY(p.label[1] * T, h, cam, box);
      if (halo) ctx.strokeText(p.name, x, y);
      ctx.fillText(p.name, x, y);
    });
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * QA-Spaß 08.12. (Probe „Sturm auf ein Tor“: „die Front-Zahlen sieht man nur aufgeklappt“): in the build phase before a
   * storm the stormed gate shows the size of the storm on the map, a red pill „36 ▶“ inside the gate (waveStorms).
   */
  let stormMemo = { of: null, wave: -1, list: [] };
  function drawStormMarks(state, map, T, now) {
    if (state.phase !== 'build') return;
    if (stormMemo.of !== state || stormMemo.wave !== state.wave) stormMemo = { of: state, wave: state.wave, list: waveStorms(state.wave + 1, state) };
    if (!stormMemo.list.length) return;
    const S = CONFIG.stormMark;
    const size = Math.max(T * S.size, S.minPx / zoom());
    const pulse = 0.5 + 0.5 * Math.sin(now * S.pulse);
    ctx.save();
    ctx.font = `800 ${Math.round(size)}px ${THEME.font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const st of stormMemo.list) {
      const g = gateSpot(map, exitRoute(map, st.front));
      const x = (g.x - g.dx * S.inset) * T + (g.dy !== 0 ? T * 0.9 : 0);
      const y = (g.y - g.dy * S.inset) * T - (g.dy === 0 ? T * 1.25 : 0);
      ctx.globalAlpha = 0.8 + 0.2 * pulse;
      gapPill(`${st.count} ▶`, x, y, THEME.danger, size);
    }
    ctx.restore();
  }

  return { drawPierNames, drawStormMarks };
}
