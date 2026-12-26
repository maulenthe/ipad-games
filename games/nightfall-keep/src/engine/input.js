// Touch-first input: tap, long-press, one-finger drag, two-finger pinch/pan.
// Mouse + wheel work too (for desktop testing).
//
// Handlers (all optional), coordinates in CSS pixels relative to the element:
//   onTap(x, y)          – short touch without movement
//   onLongPress(x, y)    – finger held still
//   onDragStart(x, y)    – return true to "claim" the drag (e.g. drawing a route);
//                          otherwise the drag pans the camera via onPan
//   onDragMove(x, y), onDragEnd(x, y) – only for claimed drags
//   onDragHold(x, y)     – the finger rests during a claimed drag (once per rest)
//   onPress(x, y), onPressEnd() – a finger is down and may become a long press; ended by lift, move or the long press itself
//   onPan(dx, dy)        – camera pan
//   onPanStart(), onPanEnd() – fingers on / off the map while panning or pinching (the view may settle after the end)
//   onZoom(x, y, factor) – pinch or wheel zoom around (x, y)

const TAP_SLOP = 10;       // px a finger may move and still count as a tap
export const LONG_PRESS_MS = 600; // long enough that a resting finger sees the ring first
const HOLD_MS = 350;       // a rest this long during a claimed drag
const HOLD_SLOP = 8;       // px the finger may tremble while it rests

export function attachInput(el, h) {
  const pointers = new Map();
  let mode = 'idle'; // idle | pending | drag | pan | pinch
  let start = null;
  let longTimer = 0;
  let pinchDist = 0;
  let pinchMid = null;

  const pos = (e) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  let holdTimer = 0;
  let holdAt = null;
  let last = null;

  function clearLong() {
    if (longTimer) h.onPressEnd?.();
    clearTimeout(longTimer); longTimer = 0;
  }
  function clearHold() { clearTimeout(holdTimer); holdTimer = 0; }
  // The rest timer starts again whenever the finger leaves the spot it rested on.
  function watchHold(p) {
    last = p;
    if (holdAt && Math.hypot(p.x - holdAt.x, p.y - holdAt.y) <= HOLD_SLOP) return;
    holdAt = p;
    clearHold();
    holdTimer = setTimeout(() => { if (mode === 'drag') h.onDragHold?.(last.x, last.y); }, HOLD_MS);
  }

  function pinchState() {
    const [a, b] = [...pointers.values()];
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }

  el.addEventListener('pointerdown', (e) => {
    try { el.setPointerCapture?.(e.pointerId); } catch { /* a pointer that is already gone */ }
    const p = pos(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      mode = 'pending';
      start = p;
      clearLong();
      longTimer = setTimeout(() => {
        longTimer = 0;
        h.onPressEnd?.();
        if (mode === 'pending') { mode = 'idle'; h.onLongPress?.(start.x, start.y); }
      }, LONG_PRESS_MS);
      h.onPress?.(p.x, p.y);
    } else if (pointers.size === 2) {
      clearLong();
      clearHold();
      if (mode === 'drag') h.onDragEnd?.(start.x, start.y);
      if (mode !== 'pan') h.onPanStart?.();
      mode = 'pinch';
      const s = pinchState();
      pinchDist = s.dist;
      pinchMid = s.mid;
    }
  });

  el.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    const prev = pointers.get(e.pointerId);
    const p = pos(e);
    pointers.set(e.pointerId, p);

    if (mode === 'pending' && Math.hypot(p.x - start.x, p.y - start.y) > TAP_SLOP) {
      clearLong();
      mode = h.onDragStart?.(start.x, start.y) ? 'drag' : 'pan';
      if (mode === 'pan') { h.onPanStart?.(); h.onPan?.(p.x - start.x, p.y - start.y); }
      else { holdAt = null; watchHold(p); h.onDragMove?.(p.x, p.y); }
      return;
    }
    if (mode === 'drag') { watchHold(p); h.onDragMove?.(p.x, p.y); }
    else if (mode === 'pan') h.onPan?.(p.x - prev.x, p.y - prev.y);
    else if (mode === 'pinch' && pointers.size === 2) {
      const s = pinchState();
      if (pinchDist > 0) h.onZoom?.(s.mid.x, s.mid.y, s.dist / pinchDist);
      h.onPan?.(s.mid.x - pinchMid.x, s.mid.y - pinchMid.y);
      pinchDist = s.dist;
      pinchMid = s.mid;
    }
  });

  function end(e) {
    if (!pointers.has(e.pointerId)) return;
    const p = pos(e);
    pointers.delete(e.pointerId);
    clearLong();
    clearHold();
    if (mode === 'pending' && e.type === 'pointerup') h.onTap?.(p.x, p.y);
    else if (mode === 'drag') h.onDragEnd?.(p.x, p.y);
    if (mode === 'pan' || mode === 'pinch') h.onPanEnd?.();
    if (pointers.size === 0) mode = 'idle';
    else if (mode === 'pinch') mode = 'idle'; // lifting one finger ends the pinch
  }
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  el.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = pos(e);
    h.onZoom?.(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });

  // Canvas taps are handled on pointerup. Cancel the follow-up touch click so
  // it cannot activate a button in the panel that the tap just opened.
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  // Block iOS gesture zoom / double-tap zoom on the game surface.
  el.addEventListener('gesturestart', (e) => e.preventDefault());
  el.addEventListener('dblclick', (e) => e.preventDefault());
}
