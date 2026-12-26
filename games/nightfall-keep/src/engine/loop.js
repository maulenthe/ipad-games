// Fixed-timestep game loop with speed control.
// update(dt) is called with a constant dt; render(alpha) once per frame.

export function createLoop({ tickRate, update, render, getSpeed }) {
  const dt = 1 / tickRate;
  const maxStepsPerFrame = 12; // avoid spiral of death after tab switches
  let acc = 0;
  let last = 0;
  let running = false;
  let rafId = 0;

  function frame(now) {
    if (!running) return;
    // Schedule first: an error in update/render must not stop the loop (STANDARDS §2).
    rafId = requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed * getSpeed();
    let steps = 0;
    try {
      while (acc >= dt && steps < maxStepsPerFrame) {
        update(dt);
        acc -= dt;
        steps++;
      }
      if (steps === maxStepsPerFrame) acc = 0;
      render(acc / dt);
    } catch (e) {
      acc = 0; // do not replay the failing step every frame
      throw e; // reaches the global error handler
    }
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    },
    /** Back from the background: the clock starts now, the time away is not played. */
    resume() {
      last = performance.now();
      acc = 0;
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
  };
}
