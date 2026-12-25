// City symbols: the shape names the city. A waiting traveller has the shape of the goal and the colour of the route.
function poly(ctx, x, y, r, n, rot = -Math.PI / 2, inner = 0) {
  const pts = inner ? n * 2 : n;
  for (let i = 0; i < pts; i++) {
    const a = rot + (i * Math.PI * 2) / pts;
    const rr = inner && i % 2 ? r * inner : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Build the path of a shape with "radius" r centred at (x, y). */
export function shapePath(ctx, shape, x, y, r) {
  ctx.beginPath();
  switch (shape) {
    case 'circle': ctx.arc(x, y, r, 0, Math.PI * 2); break;
    case 'square': ctx.rect(x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72); break;
    case 'triangle': poly(ctx, x, y + r * 0.15, r * 1.12, 3); break;
    case 'diamond': poly(ctx, x, y, r * 1.18, 4); break;
    case 'star': poly(ctx, x, y, r * 1.25, 5, -Math.PI / 2, 0.48); break;
    case 'pentagon': poly(ctx, x, y, r * 1.05, 5); break;
    case 'cross': {
      const a = r * 0.38;
      const b = r * 1.05;
      ctx.moveTo(x - a, y - b); ctx.lineTo(x + a, y - b); ctx.lineTo(x + a, y - a); ctx.lineTo(x + b, y - a);
      ctx.lineTo(x + b, y + a); ctx.lineTo(x + a, y + a); ctx.lineTo(x + a, y + b); ctx.lineTo(x - a, y + b);
      ctx.lineTo(x - a, y + a); ctx.lineTo(x - b, y + a); ctx.lineTo(x - b, y - a); ctx.lineTo(x - a, y - a);
      ctx.closePath();
      break;
    }
    case 'semicircle': ctx.arc(x, y + r * 0.35, r * 1.1, Math.PI, 0); ctx.closePath(); break;
    default: ctx.arc(x, y, r, 0, Math.PI * 2);
  }
}
