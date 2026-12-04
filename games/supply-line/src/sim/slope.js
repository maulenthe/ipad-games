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
