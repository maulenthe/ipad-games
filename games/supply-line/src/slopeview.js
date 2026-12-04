import { THEME } from './theme.js';
import { CONFIG } from './config.js';

export function drawSlopes(g, slopes, T) {
  // Mark steep fields before drawing the grid and paths.
  g.save();
  g.strokeStyle = THEME.steam;
  g.globalAlpha = 0.28;
  g.lineWidth = 1.5;
  g.beginPath();
  for (const [col, row, width, height] of slopes) {
    for (let r = row; r < row + height; r++) {
      for (let x = col; x < col + width; x++) {
        for (const y of [0.3, 0.5, 0.7]) {
          g.moveTo((x + 0.18) * T, (r + y) * T);
          g.lineTo((x + 0.82) * T, (r + y - 0.12) * T);
        }
        if ((x + r) % 2 === 0) {
          g.moveTo((x + 0.28) * T, (r + 0.82) * T);
          g.lineTo((x + 0.43) * T, (r + 0.68) * T);
          g.lineTo((x + 0.6) * T, (r + 0.8) * T);
        }
      }
    }
  }
  g.stroke();
  g.restore();
}

/** Fade for the transient lesson highlight; no saved state. */
export function slopeFlashStrength(elapsed, duration = CONFIG.anim.slopeFlash.seconds) {
  return elapsed >= 0 && elapsed < duration ? 1 - elapsed / duration : 0;
}

export function drawSlopeFlash(g, slopes, T, strength) {
  if (!(strength > 0) || !slopes.length) return;
  g.save();
  g.globalAlpha = CONFIG.anim.slopeFlash.alpha * strength;
  g.fillStyle = THEME.steam;
  for (const [col, row, width, height] of slopes) g.fillRect(col * T, row * T, width * T, height * T);
  g.restore();
}
