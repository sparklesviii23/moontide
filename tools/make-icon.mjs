// Paints the app icon on a 32x32 pixel grid and writes PNGs. Usage: node make-icon.mjs <iconset-dir>
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
const N = 32, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), px = [];
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const SKY = ['#10143f', '#1a2262', '#2c2f80', '#46409c', '#6d59b8', '#9a7bd0'], SEA = ['#5566bd', '#3b4aa0', '#283783', '#1c2968', '#161f55'];
const pick = (r, v, x, y) => r[Math.max(0, Math.min(r.length - 1, Math.floor(v * (r.length - 1) + BAY[(y & 3) * 4 + (x & 3)])))];
const hz = 21, cx = 16, cy = 12, R = 7.6;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const e = 6, dx = Math.max(e - x - .5, x + .5 - (N - e), 0), dy = Math.max(e - y - .5, y + .5 - (N - e), 0);
  if (Math.hypot(dx, dy) > e) { px.push(null); continue; }
  let c; const d = Math.hypot(x + .5 - cx, y + .5 - cy);
  if (y < hz) {
    c = pick(SKY, y / hz, x, y);
    if (d < R) c = x - cx < -2.4 + (y - cy) * .1 && d > R - 1.6 ? '#fbfdff' : d > R - 1.3 && x > cx ? '#a9bdec' : '#dfeafd';
    for (const [a, b, r] of [[13, 10, 1.7], [19, 14, 2.1], [18, 8, 1.1], [14, 16, 1.1]]) if (d < R && Math.hypot(x + .5 - a, y + .5 - b) < r) c = '#b7c9f1';
  } else {
    c = pick(SEA, (y - hz) / (N - hz), x, y);
    const w = 2 + (y - hz) * .55; if (Math.abs(x + .5 - cx + Math.sin(y * 2.3) * 1.3) < w && (y - hz) % 2 === 0) c = y < 25 ? '#f4f8ff' : '#a9c4f5';
    else if ((x * 5 + y * 11) % 17 < 3) c = '#5d79cf';
  }
  px.push(c);
}
for (const [x, y, c] of [[5, 6, '#fff'], [26, 5, '#e4ccff'], [7, 14, '#c9a9ef'], [25, 15, '#dfeafd'], [9, 3, '#8f9be6'], [22, 3, '#fff'], [4, 11, '#8f9be6'], [28, 11, '#fff']]) px[y * N + x] = c.length === 4 ? '#ffffff' : c;
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = crcT[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
const chunk = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
export function png(S, margin) {
  const raw = Buffer.alloc((S * 4 + 1) * S), m = S * margin, cell = (S - 2 * m) / N;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const gx = Math.floor((x + .5 - m) / cell), gy = Math.floor((y + .5 - m) / cell), c = gx >= 0 && gy >= 0 && gx < N && gy < N && px[gy * N + gx];
    if (c) { const i = y * (S * 4 + 1) + 1 + x * 4; [raw[i], raw[i + 1], raw[i + 2]] = rgb(c); raw[i + 3] = 255; }
  }
  const h = Buffer.alloc(13); h.writeUInt32BE(S); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const web = new URL('../web/', import.meta.url); writeFileSync(new URL('icon-32.png', web), png(32, 0)); writeFileSync(new URL('icon-512.png', web), png(512, 0));
const dir = process.argv[2]; if (dir) { mkdirSync(dir, { recursive: true }); for (const s of [16, 32, 128, 256, 512]) { writeFileSync(`${dir}/icon_${s}x${s}.png`, png(s, .0977)); writeFileSync(`${dir}/icon_${s}x${s}@2x.png`, png(s * 2, .0977)); } }
