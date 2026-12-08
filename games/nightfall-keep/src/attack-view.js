import { worldToScreen } from './engine/camera.js';
import { attackEntrance } from './sim/map.js';
import { THEME } from './theme.js';

const arrows = [['↖', '↑', '↗'], ['←', '', '→'], ['↙', '↓', '↘']];

/** An attack outside the clear playfield still needs a readable label, on the edge where its road comes in.
 * left/top: screen point of the label; alignX/alignY: which corner of the label sits there (0 start, 0.5 middle, 1 end). */
export function offscreenAttacks(state, camera, top, sheetWidth) {
  const { sidePadding, bottomPadding, margin, stack } = THEME.attackEdge;
  const right = camera.viewW - sheetWidth - sidePadding;
  const bottom = camera.viewH - bottomPadding;
  const edges = [];
  for (const { pathId, counts } of state.wave.attacks) {
    const path = state.paths[pathId];
    const entrance = attackEntrance(path);
    const { x, y } = worldToScreen(camera, entrance.x, entrance.y);
    const column = x < sidePadding ? 0 : x > right ? 2 : 1;
    const row = y < top ? 0 : y > bottom ? 2 : 1;
    if (row !== 1 || column !== 1) {
      const left = Math.max(margin, Math.min(camera.viewW - sheetWidth - margin, x));
      let labelTop = Math.max(top + margin, Math.min(bottom, y));
      // Two roads on the same edge: the second label steps away from the edge.
      while (edges.some(edge => Math.abs(edge.left - left) < stack * 4 && Math.abs(edge.top - labelTop) < stack)) {
        labelTop += row === 2 ? -stack : stack;
      }
      edges.push({
        pathId,
        arrow: arrows[row][column],
        name: path.name,
        count: Object.values(counts).reduce((sum, count) => sum + count, 0),
        left, top: labelTop, alignX: column / 2, alignY: row === 1 ? 0.5 : row / 2,
      });
    }
  }
  return edges;
}
