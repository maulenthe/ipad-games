import { worldToScreen } from './engine/camera.js';
import { attackEntrance } from './sim/map.js';
import { THEME } from './theme.js';

const arrows = [['↖', '↑', '↗'], ['←', '', '→'], ['↙', '↓', '↘']];

/** An attack outside the clear playfield still needs a readable label. */
export function offscreenAttacks(state, camera, top, sheetWidth) {
  const { sidePadding, bottomPadding } = THEME.attackEdge;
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
      edges.push({
        pathId,
        arrow: arrows[row][column],
        name: state.regions[path.sourceId].name,
        count: Object.values(counts).reduce((sum, count) => sum + count, 0),
      });
    }
  }
  return edges;
}
