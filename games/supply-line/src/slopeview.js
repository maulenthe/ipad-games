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

/**
 * QA-Spaß 08.12. (Ausgeschöpft 6/10: „Ich sehe keinen Tagebau“): the benches of an open pit. map.terraces are the rows
 * of the path treads; the bench of a tile = treads above it (0 = the rim). The pit falls to the bottom: the enemies walk
 * along the lip of a bench and take the ramp (the path down) to the next one.
 */
export function terraceLevel(map, r) {
  let n = 0;
  for (const row of map.terraces) if (r > row) n++;
  return n;
}

/** Each bench a darker band, a light lip at its upper edge (just under the tread), a shadow band below the lip. */
export function drawTerraces(g, map, T) {
  if (!map.terraces) return;
  const S = THEME.terrace;
  const W = map.cols * T;
  g.save();
  g.fillStyle = S.shade;
  for (let r = 0; r < map.rows; r++) {
    const L = terraceLevel(map, r);
    if (!L) continue;
    g.globalAlpha = Math.min(1, L * S.step);
    g.fillRect(0, r * T, W, T);
  }
  g.globalAlpha = 1;
  for (const row of map.terraces) {
    const y = (row + 1) * T;
    g.fillStyle = S.shadow;
    g.fillRect(0, y, W, S.shadowW * T);
    g.fillStyle = S.lip;
    g.fillRect(0, y - S.lipW / 2, W, S.lipW);
  }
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
