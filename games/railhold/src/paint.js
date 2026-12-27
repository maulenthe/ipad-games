// The painter: valley, buildings and small icons as quiet gouache, drawn once into canvases.
import { CONFIG } from './config.js';
import { ROADS, hillOpen, woodOpen } from './sim/ground.js';

export const INK = '#1D1B26', PAPER = '#F6F1E4', TEXTINK = '#2A2B2E';
const SAGE = [169, 183, 155], HAY = [216, 203, 160], MIST = [233, 228, 212], SHADE = [110, 127, 120];

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;

// Rounded boxes for devices whose canvas does not know them yet (iPadOS 15).
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r = 0) {
    const q = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + q, y); this.arcTo(x + w, y, x + w, y + h, q); this.arcTo(x + w, y + h, x, y + h, q); this.arcTo(x, y + h, x, y, q); this.arcTo(x, y, x + w, y, q); this.closePath();
  };
}

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

/** Soft, slow noise for colour fields (three sines are enough for a calm valley). */
const field = (x, y) => (Math.sin(x * 0.0052 + y * 0.0031 + 1.3) + Math.sin(y * 0.0085 - x * 0.0024 + 0.4) + Math.sin((x + y) * 0.0041 + 4)) / 3;
const flow = (x, y) => Math.sin(x * 0.003 + 0.8) * 0.5 + Math.cos(y * 0.005) * 0.4 - 0.15;

function valleyColor(x, y) {
  const v = field(x, y);
  let c = v > 0.18 ? mix(SAGE, HAY, Math.min(1, (v - 0.18) * 5)) : v < -0.25 ? mix(SAGE, SHADE, Math.min(0.42, (-0.25 - v) * 1.6)) : SAGE;
  return mix(c, MIST, Math.max(0, 0.42 - (x * 0.25 + y) / 900)); // morning haze from the upper left
}

function stroke(g, x, y, a, len, w, c) {
  g.strokeStyle = c; g.lineWidth = w; g.beginPath();
  const cx = Math.cos(a) * len / 2, cy = Math.sin(a) * len / 2, b = (rnd() - 0.5) * len * 0.25;
  g.moveTo(x - cx, y - cy); g.quadraticCurveTo(x - Math.sin(a) * b, y + Math.cos(a) * b, x + cx, y + cy); g.stroke();
}

function tree(g, x, y, r) {
  g.fillStyle = 'rgba(60,78,76,.22)'; g.beginPath(); g.ellipse(x + r * 0.6, y + r * 0.55, r * 1.15, r * 0.5, 0.2, 0, 7); g.fill();
  const base = mix([98, 118, 102], [132, 146, 112], rnd());
  for (const [dx, dy, k, m] of [[0.1, 0, 1, -0.16], [-0.12, -0.28, 0.82, 0.06], [-0.3, -0.52, 0.48, 0.3]]) {
    g.fillStyle = css(m > 0 ? mix(base, HAY, m) : mix(base, [58, 76, 74], -m)); g.beginPath();
    for (let i = 0; i <= 9; i++) { const a = i / 9 * Math.PI * 2, q = r * k * (0.88 + rnd() * 0.22); g[i ? 'lineTo' : 'moveTo'](x + dx * r + Math.cos(a) * q, y + dy * r + Math.sin(a) * q * 0.92); }
    g.fill();
  }
}

/** A road as a worn, painted track. */
function road(g, r) {
  const line = (dx, dy, w, c) => {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    g.moveTo(r.xs[0] + (r.xs[0] - r.xs[1]) * 40 + dx, r.ys[0] + (r.ys[0] - r.ys[1]) * 40 + dy); // on beyond the world: a square screen shows more land
    for (let i = 0; i < r.xs.length; i++) g.lineTo(r.xs[i] + dx, r.ys[i] + dy);
    g.stroke();
  };
  line(2, 4, 40, 'rgba(90,104,96,.20)');
  line(0, 0, 36, css(mix(HAY, MIST, 0.35)));
  for (let i = 1; i < r.xs.length; i++) for (let k = 0; k < 5; k++) { // ragged brush along both edges
    const a = Math.atan2(r.ys[i] - r.ys[i - 1], r.xs[i] - r.xs[i - 1]), side = (rnd() < 0.5 ? -1 : 1) * (12 + rnd() * 9);
    stroke(g, r.xs[i] - Math.sin(a) * side + (rnd() - 0.5) * 14, r.ys[i] + Math.cos(a) * side + (rnd() - 0.5) * 14, a + (rnd() - 0.5) * 0.3, 16 + rnd() * 20, 3 + rnd() * 4,
      css(rnd() < 0.5 ? mix(HAY, MIST, rnd() * 0.7) : mix(HAY, [170, 156, 120], rnd() * 0.6), 0.5));
  }
  line(0, -6, 2.5, 'rgba(160,146,112,.35)'); line(0, 7, 2.5, 'rgba(160,146,112,.35)');
}

/** The valley picture lies fixed on the world, so painted trees and blocked ground always match. */
const PIC = { x: 590, y: 330, k: 0.87 };

const clump = (g, w) => { // a wood drawn by hand, until the picture is there
  const list = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt(i / 26); list.push([w.x + Math.cos(a) * q * w.rx, w.y + Math.sin(a) * q * w.ry, 13 + rnd() * 7]); }
  for (const t of list.sort((a, b) => a[1] - b[1])) tree(g, ...t);
};
/** One pond: also used for the flooded road. */
export function pond(g, w, pic) {
  if (pic) { const pw = w.rx * 2.28, ph = w.ry * 2.42; g.drawImage(pic, w.x - pw / 2, w.y - ph / 2 - 2, pw, ph); return; }
  for (const [k, c] of [[1.1, '#CDBE93'], [1, '#7C9AA3'], [0.7, '#8FAAB0']]) { g.fillStyle = c; g.beginPath(); g.ellipse(w.x, w.y, w.rx * k, w.ry * k, 0, 0, 7); g.fill(); }
}
function hill(g, h, pic) {
  if (pic) { const w = h.rx * 2.45, q = w * pic.height / pic.width; g.drawImage(pic, h.x - w * 0.47, h.y - q * 0.39, w, q); return; }
  for (const [dy, k, c] of [[15, 1.14, 'rgba(60,78,70,.35)'], [9, 1.06, '#B8AC8C'], [0, 1, '#AFC091']]) { g.fillStyle = c; g.beginPath(); g.ellipse(h.x, h.y + dy, h.rx * k, h.ry * k, 0, 0, 7); g.fill(); }
}

/** The whole valley. `view` = { w, h, k, ox, oy, dpr }; `img` = painted ground, `land` = cut pictures of hill, wood, pond. */
export function paintValley(c, view, img, land, s) {
  c.width = view.w * view.dpr; c.height = view.h * view.dpr;
  const g = c.getContext('2d');
  seed = 7;
  const x0 = -view.ox / view.k, y0 = -view.oy / view.k, x1 = x0 + view.w / view.k, y1 = y0 + view.h / view.k;
  g.setTransform(view.k * view.dpr, 0, 0, view.k * view.dpr, view.ox * view.dpr, view.oy * view.dpr);
  g.lineCap = 'round'; g.lineJoin = 'round'; g.imageSmoothingQuality = 'high';
  if (img) {
    const k = Math.max(PIC.k, (x1 - x0) / img.width, (y1 - y0) / img.height); // only a very wide screen needs more
    g.drawImage(img, PIC.x - img.width * k / 2, PIC.y - img.height * k / 2, img.width * k, img.height * k);
  } else {
    g.fillStyle = css(SAGE); g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (const [step, len, w, a] of [[34, 95, 46, 0.9], [26, 60, 20, 0.42], [22, 44, 7, 0.3]]) { // broad strokes first, then smaller and lighter ones
      for (let y = y0 - 20; y < y1 + 30; y += step) for (let x = x0 - 20; x < x1 + 30; x += step) {
        const px = x + (rnd() - 0.5) * step * 1.4, py = y + (rnd() - 0.5) * step * 1.4;
        const c0 = valleyColor(px, py), j = (rnd() - 0.5) * (w > 30 ? 0.05 : 0.2);
        stroke(g, px, py, flow(px, py) + (rnd() - 0.5) * 0.35, len * (0.6 + rnd() * 0.7), w * (0.6 + rnd() * 0.6), css(j > 0 ? mix(c0, MIST, j) : mix(c0, SHADE, -j), a));
      }
    }
  }
  for (const r of Object.values(ROADS)) road(g, r);
  for (const w of CONFIG.water) pond(g, w, land?.[2]);
  if (s.valley.marsh) { g.globalAlpha = 0.86; pond(g, CONFIG.marsh, land?.[2]); g.globalAlpha = 1; }
  for (const h of CONFIG.hills) if (hillOpen(s, h)) hill(g, h, land?.[0]);
  for (const w of CONFIG.woods) {
    if ((!w.art && img) || !woodOpen(s, w)) continue;
    const pic = land?.[1];
    if (pic) { const pw = w.rx * 2.1, ph = pw * pic.height / pic.width * 0.92; g.drawImage(pic, w.x - pw / 2, w.y - ph * 0.54, pw, ph); } else clump(g, w);
  }
}

const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.fill(); };

/** Buildings: origin = middle of the foot, light from the left. */
const BUILD = {
  bolt(g) { // timber watch-tower
    poly(g, '#C9BCA0', [[-13, 0], [-11, -20], [2, -20], [2, 3]]); poly(g, '#8E8576', [[2, 3], [2, -20], [12, -20], [13, 0]]);
    poly(g, '#A97F52', [[-15, -19], [-15, -34], [2, -33], [2, -17]]); poly(g, '#75563A', [[2, -17], [2, -33], [16, -34], [16, -19]]);
    for (const x of [-11, -6, -1]) poly(g, 'rgba(90,64,40,.35)', [[x, -18], [x, -33], [x + 1.2, -33], [x + 1.2, -18]]);
    poly(g, '#F4D88A', [[-9, -23], [-9, -30], [-4, -30], [-4, -23]]); poly(g, '#D9B25C', [[7, -23], [7, -29], [11, -29], [11, -23]]);
    poly(g, '#D8A53A', [[-19, -33], [-1, -53], [3, -31]]); poly(g, '#9C6D1E', [[3, -31], [-1, -53], [19, -33]]);
    poly(g, 'rgba(255,236,180,.5)', [[-15, -34], [-2, -50], [-7, -34]]);
  },
  shell(g) { // squat stone fort with a mortar
    poly(g, '#CFC4AF', [[-20, 0], [-18, -22], [3, -21], [3, 4]]); poly(g, '#8D8479', [[3, 4], [3, -21], [19, -22], [20, 0]]);
    for (const x of [-18, -9, 0, 8, 14]) poly(g, x < 3 ? '#DDD3BF' : '#9C9387', [[x, -21], [x, -28], [x + 5, -28], [x + 5, -21]]);
    poly(g, '#F4D88A', [[-12, -7], [-12, -15], [-6, -15], [-6, -7]]);
    poly(g, '#3E3C46', [[-7, -23], [0, -45], [13, -41], [8, -22]]); poly(g, '#5C5964', [[-7, -23], [0, -45], [4, -44], [-1, -23]]);
    g.fillStyle = '#23212B'; g.beginPath(); g.ellipse(6.5, -43, 7, 3, 0.3, 0, 7); g.fill();
    poly(g, '#C9573E', [[-20, -3], [-20, -7], [3, -4], [3, 0]]); poly(g, '#8F3C2A', [[3, 0], [3, -4], [20, -7], [20, -3]]);
  },
  depot(g, color, dark) { // long barn, the ware colour is its roof
    poly(g, '#D9CDB4', [[-27, 2], [-27, -17], [4, -15], [4, 8]]); poly(g, '#9A9080', [[4, 8], [4, -15], [27, -20], [27, -2]]);
    poly(g, '#6B5540', [[-17, 4], [-17, -11], [-5, -10], [-5, 6]]);
    poly(g, color, [[-31, -15], [-17, -37], [13, -36], [5, -12]]); poly(g, dark, [[5, -12], [13, -36], [31, -19]]);
    poly(g, 'rgba(255,245,215,.35)', [[-28, -16], [-16, -35], [-8, -35], [-17, -15]]);
    poly(g, '#8A7F70', [[-3, -34], [-3, -48], [4, -48], [4, -33]]); poly(g, '#B9AE9C', [[-3, -34], [-3, -48], [0, -48], [0, -34]]);
  },
  mill(g) {
    poly(g, '#DDD0B4', [[-13, 2], [-9, -30], [9, -30], [13, 2]]); poly(g, '#7A5A3C', [[-12, -28], [0, -42], [12, -28]]);
    g.strokeStyle = '#EFE6CF'; g.lineWidth = 5; for (const a of [0.8, 2.37]) { g.beginPath(); g.moveTo(-Math.cos(a) * 24, -30 - Math.sin(a) * 24); g.lineTo(Math.cos(a) * 24, -30 + Math.sin(a) * 24); g.stroke(); }
  },
  saw(g) {
    poly(g, '#8D6B48', [[-24, 0], [-24, -16], [20, -16], [20, 0]]); poly(g, '#6E7F66', [[-28, -15], [-14, -32], [26, -32], [22, -13]]);
    g.fillStyle = '#C9CCCB'; g.beginPath(); g.arc(-12, -6, 9, 0, 7); g.fill();
  },
  mine(g) {
    poly(g, '#8E8C84', [[-28, 4], [-20, -26], [-2, -42], [16, -30], [28, 4]]); poly(g, '#2E2A2A', [[-10, 4], [-10, -18], [8, -18], [8, 4]]);
    poly(g, '#E3B23C', [[-22, 0], [-16, -9], [-8, 0]]);
  },
  gate(g) { // small walled town
    const house = (x, y, w, h, roof, side) => {
      poly(g, '#E4D9C2', [[x, y], [x, y - h], [x + w * 0.6, y - h], [x + w * 0.6, y + 2]]); poly(g, '#A79C8A', [[x + w * 0.6, y + 2], [x + w * 0.6, y - h], [x + w, y - h], [x + w, y]]);
      poly(g, roof, [[x - 3, y - h], [x + w * 0.35, y - h - w * 0.75], [x + w * 0.62, y - h + 1]]); poly(g, side, [[x + w * 0.62, y - h + 1], [x + w * 0.35, y - h - w * 0.75], [x + w + 3, y - h]]);
    };
    house(-14, -20, 24, 20, '#8FA3A0', '#5F7474'); house(-33, -10, 20, 14, '#B4826A', '#80584A'); house(12, -12, 20, 15, '#B4826A', '#80584A');
    poly(g, '#D8CDB8', [[-38, 10], [-38, -10], [0, -6], [0, 16]]); poly(g, '#A1978A', [[0, 16], [0, -6], [38, -10], [38, 10]]);
    for (let i = 0; i < 5; i++) { poly(g, '#D8CDB8', [[-38 + i * 8, -9 + i], [-38 + i * 8, -15 + i], [-33 + i * 8, -14 + i], [-33 + i * 8, -8 + i]]); poly(g, '#A1978A', [[2 + i * 8, -6 - i], [2 + i * 8, -12 - i], [7 + i * 8, -13 - i], [7 + i * 8, -7 - i]]); }
    house(-11, 18, 22, 36, '#6E8C90', '#47636A');
    g.fillStyle = '#4A3A2E'; g.beginPath(); g.moveTo(-8, 19); g.lineTo(-8, 5); g.arc(-3, 5, 5, Math.PI, 0); g.lineTo(2, 20); g.fill();
    poly(g, '#F4D88A', [[-7, -7], [-7, -13], [-3, -13], [-3, -7]]);
  },
};

function grey(c) {
  const out = canvas(c.width, c.height), g = out.getContext('2d', { willReadFrequently: true });
  g.drawImage(c, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const l = (p[i] * 0.3 + p[i + 1] * 0.55 + p[i + 2] * 0.15) * 0.62 + 34;
    p[i] = l * 0.98; p[i + 1] = l * 1.02; p[i + 2] = l * 1.03;
  }
  g.putImageData(d, 0, 0);
  return out;
}

/** All building sprites at the current scale. `sheets` = cut picture sheets or null. A sprite is { c, w, h } in world px, foot at 78 % height. */
export function paintSprites(scale, sheets) {
  
  const make = (fn, size, pic, high) => {
    const c = canvas(size * scale, size * scale), g = c.getContext('2d');
    g.scale(scale, scale); g.translate(size / 2, size * 0.78);
    if (pic) { const w = high * pic.width / pic.height; g.imageSmoothingQuality = 'high'; g.drawImage(pic, -w / 2, 6 - high, w, high); } else fn(g);
    return { c, size, sleep: grey(c) };
  };
  const { bolt, shell } = CONFIG.wares, t = sheets?.towers, d = sheets?.depots, y = sheets?.yards;
  return {
    bolt: make(BUILD.bolt, 84, t?.[0], 62), shell: make(BUILD.shell, 84, t?.[1], 48),
    depotbolt: make((g) => BUILD.depot(g, bolt.color, bolt.dark), 96, d?.[0], 46), depotshell: make((g) => BUILD.depot(g, shell.color, shell.dark), 96, d?.[1], 46),
    gate: make(BUILD.gate, 120, d?.[3], 66),
    ymill: make(BUILD.mill, 96, y?.[0], 70), ysaw: make(BUILD.saw, 96, y?.[1], 54), ymine: make(BUILD.mine, 96, y?.[2], 58), ygold: make(BUILD.mine, 104, y?.[2], 70),
  };
}

/** Outline of a ware shape around 0,0: circle or rounded square of "radius" r. */
export function warePath(g, ware, x, y, r) {
  g.beginPath();
  if (CONFIG.wares[ware].shape === 'circle') g.arc(x, y, r, 0, Math.PI * 2);
  else g.roundRect(x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.24);
}

/** A tied linen sack: the sign for gold, everywhere. Never a round coin, round is the shape of the bolts. */
export function sack(g, x, y, r) {
  g.fillStyle = '#6B5334'; blob(g, x, y, r + 1.1); g.fillStyle = '#F0DDB0'; blob(g, x, y, r);
  g.fillStyle = '#C99A2E'; g.beginPath(); g.arc(x, y + r * 0.22, r * 0.36, 0, 7); g.fill();
}
function blob(g, x, y, r) {
  g.beginPath(); g.moveTo(x - r * 0.45, y - r); g.lineTo(x + r * 0.45, y - r); g.lineTo(x + r * 0.22, y - r * 0.58);
  g.bezierCurveTo(x + r * 1.25, y - r * 0.2, x + r * 1.15, y + r, x + r * 0.5, y + r); g.lineTo(x - r * 0.5, y + r);
  g.bezierCurveTo(x - r * 1.15, y + r, x - r * 1.25, y - r * 0.2, x - r * 0.22, y - r * 0.58); g.fill();
}

const box = (g, x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
/** Small steam engine from above, driving along +x: cab, boiler with bands, chimney. */
export function engine(g, x, y, a, ware, k = 1) {
  const w = CONFIG.wares[ware];
  g.save(); g.translate(x + 1.5 * k, y + 4 * k); g.rotate(a); g.scale(k, k); box(g, -16, -8, 33, 16, 4, 'rgba(42,43,46,.3)'); g.restore();
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
  box(g, -16, -7.5, 32, 15, 2.5, '#2B2A30'); // frame
  box(g, 15, -6.5, 3, 13, 1, '#8F2A17'); // buffer beam
  box(g, -5, -5.6, 20, 11.2, 5, w.dark); box(g, -5, -4.6, 19, 4.2, 2, w.color); // boiler with light on it
  box(g, 0, -5.6, 1.6, 11.2, 0, PAPER); box(g, 6, -5.6, 1.6, 11.2, 0, PAPER);
  box(g, -15.5, -8.5, 12, 17, 2, PAPER); box(g, -13.5, -6.5, 8, 13, 1.5, w.dark); // cab roof
  g.fillStyle = '#2B2A30'; g.beginPath(); g.arc(11, 0, 3.4, 0, 7); g.fill(); g.fillStyle = '#6A6872'; g.beginPath(); g.arc(11, 0, 1.7, 0, 7); g.fill();
  g.restore();
}
/** Open wagon with four places: `crates` of its ware first, then `sacks` of gold. */
export function wagon(g, x, y, a, ware, crates, sacks, k = 1) {
  const w = CONFIG.wares[ware];
  g.save(); g.translate(x + 1.5 * k, y + 4 * k); g.rotate(a); g.scale(k, k); box(g, -12, -8, 24, 16, 2, 'rgba(42,43,46,.3)'); g.restore();
  g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
  box(g, -12, -8, 24, 16, 2, '#4A3524'); box(g, -10, -6, 20, 12, 1, '#A98658');
  for (let i = 0; i < 4; i++) {
    const px = i < 2 ? -5 : 5, py = i % 2 ? 3.2 : -3.2;
    if (i < crates) { g.fillStyle = PAPER; warePath(g, ware, px, py, 4.6); g.fill(); g.fillStyle = w.color; warePath(g, ware, px, py, 3.5); g.fill(); }
    else if (i < crates + sacks) { g.save(); g.translate(px, py); g.rotate(-a); sack(g, 0, 0, 4.4); g.restore(); }
  }
  g.restore();
}
