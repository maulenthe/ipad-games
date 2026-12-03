// Fixed-timestep game loop with speed control.
// update(dt) is called with a constant dt; render(alpha) once per frame.

/**
 * QA 2026-12-02 (Kohlental W6, Tempo 3×): the speed speeds up the waves, not the build time. In the build phase the
 * simulation runs at most at buildMax (1×), so the countdown shows real seconds. Pause (0) stays pause.
 */
export function simSpeed(speed, phase, buildMax) {
  return phase === 'build' && speed > buildMax ? buildMax : speed;
}

/**
 * QA 2026-12-03 (Eisenkessel W8): speed after the main menu closes. During a wave the player first sees the
 * situation (pause); in the build phase the match runs at 1×.
 */
export function resumeSpeed(phase, pausedPhases) {
  return pausedPhases.includes(phase) ? 0 : 1;
}

// An exception in update/render never kills the loop: it is passed to onError and the frame is skipped.
export function createLoop({ tickRate, update, render, getSpeed, onError }) {
  const dt = 1 / tickRate;
  const maxStepsPerFrame = 12; // avoid spiral of death after tab switches
  let acc = 0;
  let last = 0;
  let running = false;
  let rafId = 0;

  function frame(now) {
    if (!running) return;
    rafId = requestAnimationFrame(frame);
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    try {
      acc += elapsed * getSpeed();
      let steps = 0;
      while (acc >= dt && steps < maxStepsPerFrame) {
        update(dt);
        acc -= dt;
        steps++;
      }
      if (steps === maxStepsPerFrame) acc = 0;
      render(acc / dt);
    } catch (e) {
      acc = 0;
      if (onError) onError(e); else throw e;
    }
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
