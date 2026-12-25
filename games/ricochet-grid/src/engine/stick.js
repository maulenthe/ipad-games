// A floating stick under the finger: it appears where the finger lands, on any spot. One finger steers; others are
// ignored, but when the steering finger lifts, a finger that still lies there takes over from its own spot.
// `get(x, y)` = pull as a vector of length 0–1. Coordinates in screen px. No DOM in here (main.js feeds the pointers).
export function createStick({ dead, full, max }) {
  const fingers = new Map(); // id -> { x, y }
  const stick = { on: false, id: null, bx: 0, by: 0, x: 0, y: 0, vx: 0, vy: 0 };

  function hold(id, p) { stick.on = true; stick.id = id; stick.bx = stick.x = p.x; stick.by = stick.y = p.y; stick.vx = stick.vy = 0; }

  stick.down = (id, x, y) => {
    fingers.set(id, { x, y });
    if (!stick.on) hold(id, fingers.get(id));
  };
  stick.move = (id, x, y) => {
    const f = fingers.get(id);
    if (!f) return;
    f.x = x; f.y = y;
    if (id !== stick.id) return;
    stick.x = x; stick.y = y;
    let dx = x - stick.bx, dy = y - stick.by;
    const d = Math.hypot(dx, dy);
    if (d < dead) { stick.vx = stick.vy = 0; return; }
    if (d > max) { // the finger is far out: the base comes along, so a turn answers within a few px
      const k = 1 - max / d;
      stick.bx += dx * k; stick.by += dy * k; dx -= dx * k; dy -= dy * k;
    }
    const pull = Math.min(1, (Math.min(d, max) - dead) / (full - dead)), n = Math.hypot(dx, dy);
    stick.vx = (dx / n) * pull; stick.vy = (dy / n) * pull;
  };
  stick.up = (id) => {
    fingers.delete(id);
    if (id !== stick.id) return;
    stick.on = false; stick.id = null; stick.vx = stick.vy = 0;
    const next = fingers.entries().next();
    if (!next.done) hold(next.value[0], next.value[1]);
  };
  stick.clear = () => { fingers.clear(); stick.on = false; stick.id = null; stick.vx = stick.vy = 0; };
  return stick;
}
