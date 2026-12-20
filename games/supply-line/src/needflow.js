// Bedarf sichtbar (Gesellschafter 20.12.): the flow around the red signs – the held list of needs for the map
// (needview.js), the HUD row „Fehlt gerade“ (at most 3 goods) and the tip of one sign: one sentence, one button.
// DOM and view memory only; the rule is sim/need.js, the words are needtip.js.
// deps: state(), cam, glideTo({ x, y, zoom }), pick({ tool, ghost, selectedId }), fixCause(id).
import { CONFIG } from './config.js';
import { t } from './i18n.js';
import { el } from './dom.js';
import { centerOf } from './sim/network.js';
import { needs, needGoods } from './sim/need.js';
import { worldToScreen } from './engine/camera.js';
import { needTip, lackText } from './needtip.js';
import { needSpot } from './needview.js';
import { goodIcon } from './uiparts.js';

export function createNeedFlow(root, deps) {
  const N = CONFIG.need;
  const T = CONFIG.world.tile;
  const bar = el('div', { class: 'lack-bar hidden' });
  const tipText = el('span', { class: 'lack-t' });
  const tipBtn = el('button', { class: 'btn primary', onclick: () => act() });
  const tipEl = el('div', { class: 'lack-tip hidden', role: 'status' }, tipText, tipBtn);
  root.append(bar, tipEl);

  const first = new Map(); // building id -> real time its need was first seen
  let shown = []; // needs that held for N.holdSeconds: [{ id, good, tower, b, since }]
  let of = null;
  let rev = -1;
  let nextAt = 0;
  let barKey = '';
  let open = null; // { id, tip, key }

  /** Reads the needs every N.checkSeconds (and after every change of the network). */
  function refresh(now) {
    const state = deps.state();
    if (state === of && state.netRev === rev && now < nextAt) return;
    if (state !== of) { first.clear(); close(); }
    of = state; rev = state.netRev; nextAt = now + N.checkSeconds;
    const list = needs(state);
    const live = new Set();
    shown = [];
    for (const x of list) {
      live.add(x.id);
      if (!first.has(x.id)) first.set(x.id, now);
      const since = first.get(x.id);
      if (now - since >= N.holdSeconds) shown.push({ ...x, since, b: state.buildings.find((b) => b.id === x.id) });
    }
    for (const id of first.keys()) if (!live.has(id)) first.delete(id);
  }

  function paintBar() {
    const goods = needGoods(shown);
    const key = goods.map((g) => `${g.good}${g.n}`).join('|');
    if (key === barKey) return;
    barKey = key;
    bar.classList.toggle('hidden', !goods.length);
    bar.replaceChildren(el('span', {}, t('Fehlt gerade')), ...goods.map((g) => el('button', { class: 'lack-ico', 'aria-label': lackText(g.good), onclick: () => show(g.id, true) },
      goodIcon(g.good, 24), ...(g.n > 1 ? [el('b', {}, String(g.n))] : []))));
  }

  /** Opens the tip of building id; glide: the camera goes there first (a tap on the HUD row). */
  function show(id, glide = false) {
    const state = deps.state();
    const b = state.buildings.find((x) => x.id === id);
    const tip = b ? needTip(state, b) : null;
    if (!tip) { close(); return; }
    deps.pick({ tool: null, ghost: null, selectedId: null });
    open = { id, tip, key: '' };
    if (glide) { const c = centerOf(b); deps.glideTo({ x: c.x * T, y: c.y * T, zoom: deps.cam.zoom }); }
    paintTip();
  }

  function paintTip() {
    const { tip } = open;
    const key = `${tip.head}|${tip.step}|${tip.act}`;
    if (key !== open.key) {
      open.key = key;
      tipText.replaceChildren(goodIcon(tip.good, 20), el('b', {}, tip.step ? `${tip.head}. ` : tip.head), tip.step ?? '');
      tipBtn.textContent = tip.act ?? '';
      tipBtn.classList.toggle('hidden', !tip.act);
    }
    tipEl.classList.remove('hidden');
    place();
  }

  /** The tip stands at its sign: above it, or below when the HUD bar is in the way; always inside the view. */
  function place() {
    const state = deps.state();
    const b = state.buildings.find((x) => x.id === open.id);
    if (!b) { close(); return; }
    const s = needSpot(b, T, deps.cam.zoom);
    const p = worldToScreen(deps.cam, s.x, s.y);
    const r = s.r * deps.cam.zoom;
    const w = tipEl.offsetWidth;
    const h = tipEl.offsetHeight;
    const above = p.y - r - 10 - h > N.tipTop;
    const x = Math.max(8, Math.min(deps.cam.viewW - w - 8, p.x - w / 2));
    const y = above ? p.y - r - 10 - h : p.y + r + T * deps.cam.zoom;
    tipEl.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.min(deps.cam.viewH - h - 8, y))}px)`;
  }

  function close() {
    open = null;
    tipEl.classList.add('hidden');
  }

  /** The button of the tip: the way out, then the tip closes (the sign stays until the need is gone). */
  function act() {
    const go = open?.tip.go;
    close();
    if (!go) return;
    if (go.fix != null) deps.fixCause(go.fix);
    else if (go.chain) deps.pick({ tool: go.chain, ghost: null, selectedId: null });
    else if (go.tool) deps.pick({ tool: go.tool, ghost: null, selectedId: null });
    else if (go.id != null) {
      const b = deps.state().buildings.find((x) => x.id === go.id);
      if (!b) return;
      deps.pick({ tool: null, ghost: null, selectedId: b.id });
      const c = centerOf(b);
      deps.glideTo({ x: c.x * T, y: c.y * T, zoom: deps.cam.zoom });
    }
  }

  return {
    /** Once per frame, before the map is drawn. */
    update(now) {
      refresh(now);
      paintBar();
      if (!open) return;
      // the need is gone (the player fixed it) or the building: the tip goes with it
      if (!shown.some((x) => x.id === open.id)) { close(); return; }
      place();
    },
    /** A tap on the map at screen x, y: opens the tip of the sign under the finger (true), else closes an open tip. */
    tap(x, y) {
      for (const n of shown) {
        const s = needSpot(n.b, T, deps.cam.zoom);
        const p = worldToScreen(deps.cam, s.x, s.y);
        if (Math.hypot(p.x - x, p.y - y) <= Math.max(N.tap, s.r * deps.cam.zoom)) { show(n.id); return true; }
      }
      close();
      return false;
    },
    close,
    /** For render.js: the held needs and the building whose tip is open. */
    list: () => shown,
    openId: () => open?.id ?? null,
  };
}
