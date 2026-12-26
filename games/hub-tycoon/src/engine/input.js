// One finger: tap or drag. Further fingers (a resting palm) are ignored.
//
// Handlers, coordinates in CSS pixels of the page:
//   onDown(x, y)                 – at touch-down, for feedback under the finger
//   onTap(x, y)                  – released without moving
//   onDragStart(x, y)            – the finger left the slop; (x, y) is where it touched down
//   onDragMove(x, y), onDragEnd(x, y)
//   onCancel()                   – the system took the touch away: undo the gesture

const TAP_SLOP = 10; // px a finger may move and still count as a tap

export function attachInput(el, h) {
  let finger = null;
  let start = null;
  let dragging = false;

  el.addEventListener('pointerdown', (e) => {
    if (finger !== null) return;
    if (h.accepts && !h.accepts(e)) return;
    finger = e.pointerId;
    start = { x: e.clientX, y: e.clientY };
    dragging = false;
    try { el.setPointerCapture(finger); } catch { /* a pointer the browser does not know (tests): the events still arrive */ }
    h.onDown?.(start.x, start.y, e);
  });

  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger) return;
    if (!dragging) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) <= TAP_SLOP) return;
      dragging = true;
      h.onDragStart?.(start.x, start.y);
    }
    h.onDragMove?.(e.clientX, e.clientY);
  });

  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (dragging) h.onDragEnd?.(e.clientX, e.clientY); else h.onTap?.(e.clientX, e.clientY);
  });

  el.addEventListener('pointercancel', (e) => {
    if (e.pointerId !== finger) return;
    finger = null;
    h.onCancel?.();
  });

  // Block iOS gesture zoom / double-tap zoom on the game surface.
  el.addEventListener('gesturestart', (e) => e.preventDefault());
  el.addEventListener('dblclick', (e) => e.preventDefault());
}
