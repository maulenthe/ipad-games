// Chroma key for the image pipeline: some image models reject background=transparent.
// Then gen-assets.mjs asks for a flat magenta background and this module cuts it out.
// Pure Node (zlib), no packages. Handles 8-bit RGB/RGBA PNGs (what the image API returns).
import { inflateSync, deflateSync } from 'node:zlib';

export const KEY_PROMPT = 'Background: one flat, uniform pure magenta (#FF00FF) color filling the whole canvas, '
  + 'no gradient, no floor, no cast shadow on the background, no magenta or pink anywhere on the subject. '
  + 'The magenta background will be removed to make the image transparent.';

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

export function decodePng(buf) {
  let p = 8; let w = 0; let h = 0; let type = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p); const name = buf.toString('latin1', p + 4, p + 8); const data = buf.subarray(p + 8, p + 8 + len);
    if (name === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9];
      if (data[8] !== 8 || ![2, 6].includes(type) || data[12] !== 0) throw new Error('PNG-Format nicht unterstützt');
    } else if (name === 'IDAT') idat.push(data);
    else if (name === 'IEND') break;
    p += 12 + len;
  }
  const bpp = type === 6 ? 4 : 3; const stride = w * bpp; const raw = inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(w * h * 4); const prev = new Uint8Array(stride); const cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)]; const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? cur[i - bpp] : 0; const b = prev[i]; const c = i >= bpp ? prev[i - bpp] : 0;
      let v = row[i];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c); const pb = Math.abs(a - c); const pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[i] = v & 0xff;
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4; const s = x * bpp;
      out[o] = cur[s]; out[o + 1] = cur[s + 1]; out[o + 2] = cur[s + 2]; out[o + 3] = bpp === 4 ? cur[s + 3] : 255;
    }
    prev.set(cur);
  }
  return { w, h, rgba: out };
}

export function encodePng({ w, h, rgba }) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (name, data) => {
    const b = Buffer.alloc(12 + data.length); b.writeUInt32BE(data.length, 0); b.write(name, 4, 'latin1'); data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length); return b;
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// How magenta a pixel is: 0 = not at all, 255 = pure #FF00FF.
const mag = (d, o) => Math.max(0, Math.min(d[o], d[o + 2]) - d[o + 1]);

// Flood-fill the magenta background from the image border and from near-pure magenta pockets
// (so only faintly magenta parts of the subject stay), then soften and despill the one-pixel rim. Returns the number of pixels made transparent.
export function keyMagenta(img, hard = 110, soft = 35, pocket = 180) {
  const { w, h, rgba: d } = img; const seen = new Uint8Array(w * h); const stack = [];
  const push = (i) => { if (!seen[i] && mag(d, i * 4) >= hard) { seen[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  // Near-pure magenta pockets enclosed by the subject (between beams, under roofs) are background too.
  for (let i = 0; i < w * h; i++) if (!seen[i] && mag(d, i * 4) >= pocket) { seen[i] = 1; stack.push(i); }
  let cut = 0;
  while (stack.length) {
    const i = stack.pop(); d[i * 4 + 3] = 0; cut++;
    const x = i % w; const y = (i - x) / w;
    if (x > 0) push(i - 1); if (x < w - 1) push(i + 1); if (y > 0) push(i - w); if (y < h - 1) push(i + w);
  }
  for (let i = 0; i < w * h; i++) {
    if (seen[i]) continue;
    const x = i % w; const y = (i - x) / w;
    const rim = (x > 0 && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (y > 0 && seen[i - w]) || (y < h - 1 && seen[i + w]);
    if (!rim) continue;
    const o = i * 4; const m = mag(d, o);
    if (m > soft) d[o + 3] = Math.round(d[o + 3] * Math.max(0, 1 - (m - soft) / (hard - soft)));
    if (m > 0) { d[o] -= Math.min(d[o], m); d[o + 2] -= Math.min(d[o + 2], m); }
  }
  return cut;
}
