import { THEME } from './theme.js';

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
      }
    }
  }
  g.stroke();
  g.restore();
}
