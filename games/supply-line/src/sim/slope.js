// Distance along a carrier polyline after spending a budget of flat-ground travel.
// Rectangles use tile coordinates [column, row, width, height]. Overlaps do not stack.
export function advanceOnSlopes(points, start, travel, slopes, speedFactor, cableSegments = []) {
  if (!(travel > 0) || !(speedFactor > 0)) return start;
  let offset = 0;
  let remaining = travel;
  for (let i = 2; i < points.length; i += 2) {
    const x = points[i - 2], y = points[i - 1];
    const dx = points[i] - x, dy = points[i + 1] - y;
    const length = Math.hypot(dx, dy);
    if (!length) continue;
    if (offset + length <= start) { offset += length; continue; }
    const from = Math.max(0, (start - offset) / length);
    const cuts = [from, 1];
    for (const [col, row, width, height] of slopes) {
      for (const [origin, delta, low, high] of [[x, dx, col, col + width], [y, dy, row, row + height]]) {
        if (!delta) continue;
        for (const edge of [low, high]) {
          const t = (edge - origin) / delta;
          if (t > from && t < 1) cuts.push(t);
        }
      }
    }
    cuts.sort((a, b) => a - b);
    for (let j = 1; j < cuts.length; j++) {
      const a = cuts[j - 1], b = cuts[j];
      if (b <= a) continue;
      const mid = (a + b) / 2;
      const px = x + dx * mid, py = y + dy * mid;
      const steep = !cableSegments.includes(i / 2 - 1) && slopes.some(([col, row, width, height]) => px >= col && px < col + width && py >= row && py < row + height);
      const factor = steep ? speedFactor : 1;
      const distance = (b - a) * length;
      const cost = distance / factor;
      if (remaining < cost) return offset + a * length + remaining * factor;
      remaining -= cost;
    }
    offset += length;
  }
  return offset;
}

/** Cost in tokens at each depot when a delivery crosses a steep field.
 * A cableway bypasses the slope on its own links. No stored state is changed.
 */
export function slopeRouteCosts(source, depots, destination, slopes, factor, use = 1) {
  const costs = depots.map(() => use);
  if (!slopes.length || !(factor > 0) || factor >= 1 || !depots.length) return costs;
  const points = [source, ...depots, destination];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    if (a.type === 'cableway' || b.type === 'cableway') continue;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (!length) continue;
    const advanced = advanceOnSlopes([a.x, a.y, b.x, b.y], 0, length, slopes, factor);
    if (advanced >= length - 1e-9) continue;
    if (i - 2 >= 0 && i - 2 < costs.length) costs[i - 2] = Math.max(costs[i - 2], use / factor);
    if (i - 1 >= 0 && i - 1 < costs.length) costs[i - 1] = Math.max(costs[i - 1], use / factor);
  }
  return costs;
}
