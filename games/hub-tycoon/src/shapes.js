// City symbols (Mini-Metro-style shapes). Used by the canvas renderer and small DOM icons.
import { THEME } from './theme.js';
import { CITIES, CITY } from './sim/geo.js';

const destinationColors = Object.fromEntries(CITIES.map((city, index) => [city.id, THEME.routes[index % THEME.routes.length]]));

export function destinationColor(id) {
  return destinationColors[id];
}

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
    case 'triangleDown': poly(ctx, x, y - r * 0.15, r * 1.12, 3, Math.PI / 2); break;
    case 'diamond': poly(ctx, x, y, r * 1.18, 4); break;
    case 'star': poly(ctx, x, y, r * 1.25, 5, -Math.PI / 2, 0.48); break;
    case 'pentagon': poly(ctx, x, y, r * 1.05, 5); break;
    case 'hexagon': poly(ctx, x, y, r * 1.02, 6, 0); break;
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

/** Draw the symbol of a city (filled or hollow) in the given colour. */
export function drawCitySymbol(ctx, cityId, x, y, r, color = THEME.color.ink, lineScale = 1) {
  const c = CITY[cityId];
  shapePath(ctx, c.shape, x, y, c.hollow ? r * 0.92 : r);
  if (c.hollow) {
    ctx.lineWidth = Math.max(r * 0.42, 1) * lineScale;
    ctx.strokeStyle = color;
    ctx.lineJoin = 'miter';
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** Small DOM icon (canvas) of a city symbol, e.g. for panels. */
export function symbolIcon(cityId, size = 16) {
  const cv = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = cv.height = Math.round(size * dpr);
  cv.className = 'sym';
  cv.style.width = cv.style.height = `${size}px`;
  const ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  drawCitySymbol(ctx, cityId, size / 2, size / 2, size * 0.34, destinationColor(cityId));
  return cv;
}
