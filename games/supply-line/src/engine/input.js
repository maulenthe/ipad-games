// Touch-first input: tap, long-press, one-finger drag, two-finger pinch/pan.
// Mouse + wheel work too (for desktop testing).
//
// Handlers (all optional), coordinates in CSS pixels relative to the element:
//   onPress(x, y)        – a single finger touches down (e.g. show a placement preview)
//   onTap(x, y)          – short touch without movement
//   onLongPress(x, y)    – finger held still; return true to turn the press into a claimed drag
//   onCancel()           – a press or claimed drag ends without tap or drag end (second finger, cancel)
//   onDragStart(x, y)    – return true to "claim" the drag (e.g. drawing a route);
//                          otherwise the drag pans the camera via onPan
//   onDragMove(x, y), onDragEnd(x, y) – only for claimed drags
//   onPan(dx, dy)        – camera pan
//   onZoom(x, y, factor) – pinch or wheel zoom around (x, y)

const TAP_SLOP = 10;       // px a finger may move and still count as a tap
const LONG_PRESS_MS = 450;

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

  function clearLong() { clearTimeout(longTimer); longTimer = 0; }

  function pinchState() {
    const [a, b] = [...pointers.values()];
    return {
      dist: Math.hypot(a.x - b.x, a.y - b.y),
      mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
    };
  }

  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture?.(e.pointerId);
    const p = pos(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      mode = 'pending';
      start = p;
      clearLong();
      h.onPress?.(p.x, p.y);
      longTimer = setTimeout(() => {
        if (mode !== 'pending') return;
        mode = h.onLongPress?.(start.x, start.y) ? 'drag' : 'idle';
      }, LONG_PRESS_MS);
    } else if (pointers.size === 2) {
      clearLong();
      // A second finger means pinch: a press or claimed drag is abandoned, never finished.
      if (mode === 'drag' || mode === 'pending') h.onCancel?.();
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
      if (mode === 'pan') { h.onCancel?.(); h.onPan?.(p.x - start.x, p.y - start.y); }
      else h.onDragMove?.(p.x, p.y);
      return;
    }
    if (mode === 'drag') h.onDragMove?.(p.x, p.y);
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
    if (mode === 'pending' && e.type === 'pointerup') h.onTap?.(p.x, p.y);
    else if (mode === 'drag' && e.type === 'pointerup') h.onDragEnd?.(p.x, p.y);
    else if (mode === 'drag' || mode === 'pending') h.onCancel?.();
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

  // Block iOS gesture zoom / double-tap zoom on the game surface.
  el.addEventListener('gesturestart', (e) => e.preventDefault());
  el.addEventListener('dblclick', (e) => e.preventDefault());
  // ART Z5: a finger works on the map (pan, pinch, dragged preview) – the renderer dims the tip signs
  return { working: () => mode === 'pan' || mode === 'drag' || mode === 'pinch' };
}
