// POLISH 1.5 (CEO 03.12.): „Karte ziehen und zoomen wird nie gezeigt“. From map 2 on the map is bigger than the screen
// at zoom 1 (the start view zooms out to ≈ 0.55, the buildings are small), but no card shows the gestures. Once per player a finger shows them over the map: it hides on the first pan or
// zoom (the player found it) or after CONFIG.panHint.seconds. The tutorial map fits the screen and has its own steps.
import { CONFIG } from './config.js';
import { t } from './i18n.js';

/** Pure: does a world of cols × rows tiles (tile px) fit a view of viewW × viewH at zoom? 1 px tolerance. */
export function mapFits(cols, rows, tile, zoom, viewW, viewH) {
  return cols * tile * zoom <= viewW + 1 && rows * tile * zoom <= viewH + 1;
}

/**
 * Pure: is it the moment for the hint? seen: the player saw it or panned/zoomed before; tutorial: the tutorial runs;
 * busy: a menu, card or window is open; calm: the start of the match is over (no glide, no toast);
 * working: the player chose a build tool or a building (QA 07.12.: the hint covered „✓ Bauen“ and the ghost).
 * asked: the tutorial card names the gestures (step.gestures) – then the map and the tutorial do not matter.
 */
export function panHintDue({ seen, tutorial, mapId, phase, busy, calm, fits, working = false, asked = false }) {
  if (asked) return !seen && !busy && !working && !!calm; // QA 16.12.: the last tutorial card names the gestures
  return !seen && !tutorial && mapId !== CONFIG.tutorialMap && phase === 'build' && !busy && !working && !!calm && !fits;
}

/** Pure (QA 07.12.): an open hint gives way at once when the player starts to work – a tool, a ghost or a panel. */
export function panHintYields({ tool = null, ghost = null, selected = null } = {}) {
  return tool != null || ghost != null || selected != null;
}

/**
 * Pure (CEO 07.12.: the hint covered the build tabs): px from the bottom of a view viewH high so that the hint stands
 * `gap` px above barTop – the top of the build bar's tab row (viewport px). No bar: gap above the bottom edge.
 */
export function panHintBottom(viewH, barTop, gap = CONFIG.panHint.gap) {
  const top = barTop > 0 && barTop < viewH ? barTop : viewH;
  return Math.round(viewH - top + gap);
}

/** The DOM of the hint: a hand that drags, two fingers that spread, one line of text. No taps (pointer-events: none). */
export function createPanHint(parent) {
  const root = document.createElement('div');
  root.className = 'panhint hidden';
  root.setAttribute('role', 'status');
  const row = (cls, text) => {
    const r = document.createElement('div');
    r.className = `ph-row ${cls}`;
    const pad = document.createElement('span');
    pad.className = 'ph-pad';
    for (let i = 0; i < (cls === 'pinch' ? 2 : 1); i++) pad.appendChild(document.createElement('i'));
    const label = document.createElement('b');
    label.textContent = text;
    r.append(pad, label);
    return r;
  };
  root.append(row('drag', t('Ein Finger ziehen: Karte verschieben')), row('pinch', t('Zwei Finger spreizen: zoomen')));
  parent.appendChild(root);
  let until = 0;
  return {
    /** Shows the hint for CONFIG.panHint.seconds from now (ms clock), `bottom` px over the bottom edge (panHintBottom). */
    show(now, bottom) {
      if (bottom != null) root.style.bottom = `${bottom}px`;
      root.classList.remove('hidden');
      until = now + CONFIG.panHint.seconds * 1000;
    },
    hide() { root.classList.add('hidden'); until = 0; },
    /** True while shown; hides it when its time is over. */
    tick(now) {
      if (!until) return false;
      if (now < until) return true;
      this.hide();
      return false;
    },
    get open() { return until > 0; },
  };
}
