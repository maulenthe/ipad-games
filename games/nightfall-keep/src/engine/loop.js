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
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    acc += elapsed * getSpeed();
    let steps = 0;
    while (acc >= dt && steps < maxStepsPerFrame) {
      update(dt);
      acc -= dt;
      steps++;
    }
    if (steps === maxStepsPerFrame) acc = 0;
    render(acc / dt);
    rafId = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      cancelAnimationFrame(rafId);
    },
  };
}
