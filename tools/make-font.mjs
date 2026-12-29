// Draws the "Moontide" pixel typeface from bitmaps and writes a TrueType file. No dependencies.
import { writeFileSync } from 'node:fs';

// Each glyph: rows joined by "|". 7 rows sit on the baseline from cap height; 5 rows start at x-height.
// A leading "v" means x-height start with descender (7 rows); 9 rows run from cap height to descender.
const G = {
a:'.##.|...#|.###|#..#|.###', b:'#...|#...|###.|#..#|#..#|#..#|###.', c:'.##.|#..#|#...|#..#|.##.',
d:'...#|...#|.###|#..#|#..#|#..#|.###', e:'.##.|#..#|####|#...|.###', f:'.##|.#.|###|.#.|.#.|.#.|.#.',
g:'v.###|#..#|#..#|#..#|.###|...#|.##.', h:'#...|#...|###.|#..#|#..#|#..#|#..#', i:'#|.|#|#|#|#|#',
j:'.#|..|.#|.#|.#|.#|.#|.#|#.', k:'#...|#...|#..#|#.#.|##..|#.#.|#..#', l:'#.|#.|#.|#.|#.|#.|.#',
m:'####.|#.#.#|#.#.#|#.#.#|#.#.#', n:'###.|#..#|#..#|#..#|#..#', o:'.##.|#..#|#..#|#..#|.##.',
p:'v###.|#..#|#..#|#..#|###.|#...|#...', q:'v.###|#..#|#..#|#..#|.###|...#|...#', r:'#.#|##.|#..|#..|#..',
s:'.###|#...|.##.|...#|###.', t:'.#.|.#.|###|.#.|.#.|.#.|..#', u:'#..#|#..#|#..#|#..#|.###',
v:'#...#|#...#|#...#|.#.#.|..#..', w:'#...#|#.#.#|#.#.#|#.#.#|.#.#.', x:'#..#|#..#|.##.|#..#|#..#',
y:'v#..#|#..#|#..#|#..#|.###|...#|.##.', z:'####|...#|.##.|#...|####',
A:'.##.|#..#|#..#|####|#..#|#..#|#..#', B:'###.|#..#|#..#|###.|#..#|#..#|###.', C:'.##.|#..#|#...|#...|#...|#..#|.##.',
D:'###.|#..#|#..#|#..#|#..#|#..#|###.', E:'####|#...|#...|###.|#...|#...|####', F:'####|#...|#...|###.|#...|#...|#...',
G:'.##.|#..#|#...|#.##|#..#|#..#|.###', H:'#..#|#..#|#..#|####|#..#|#..#|#..#', I:'###|.#.|.#.|.#.|.#.|.#.|###',
J:'..##|...#|...#|...#|...#|#..#|.##.', K:'#..#|#..#|#.#.|##..|#.#.|#..#|#..#', L:'#...|#...|#...|#...|#...|#...|####',
M:'#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', N:'#...#|##..#|##..#|#.#.#|#..##|#..##|#...#',
O:'.###.|#...#|#...#|#...#|#...#|#...#|.###.', P:'###.|#..#|#..#|###.|#...|#...|#...', Q:'.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#',
R:'###.|#..#|#..#|###.|#.#.|#..#|#..#', S:'.###|#...|#...|.##.|...#|...#|###.', T:'#####|..#..|..#..|..#..|..#..|..#..|..#..',
U:'#..#|#..#|#..#|#..#|#..#|#..#|.##.', V:'#...#|#...#|#...#|#...#|.#.#.|.#.#.|..#..', W:'#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
X:'#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#', Y:'#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', Z:'#####|....#|...#.|..#..|.#...|#....|#####',
0:'.##.|#..#|#.##|##.#|#..#|#..#|.##.', 1:'.#.|##.|.#.|.#.|.#.|.#.|###', 2:'.##.|#..#|...#|..#.|.#..|#...|####',
3:'###.|...#|...#|.##.|...#|...#|###.', 4:'#..#|#..#|#..#|####|...#|...#|...#', 5:'####|#...|###.|...#|...#|#..#|.##.',
6:'.##.|#...|#...|###.|#..#|#..#|.##.', 7:'####|...#|...#|..#.|..#.|.#..|.#..', 8:'.##.|#..#|#..#|.##.|#..#|#..#|.##.',
9:'.##.|#..#|#..#|.###|...#|...#|.##.',
'.':'.|.|.|.|.|.|#', ',':'..|..|..|..|..|..|.#|.#|#.', ':':'.|.|#|.|.|.|#', ';':'..|..|.#|..|..|..|.#|.#|#.',
'!':'#|#|#|#|#|.|#', '?':'.##.|#..#|...#|..#.|..#.|....|..#.', "'":'#|#|.|.|.|.|.', '"':'#.#|#.#|...|...|...|...|...',
'(':'.#|#.|#.|#.|#.|#.|#.|.#|..', ')':'#.|.#|.#|.#|.#|.#|.#|#.|..', '[':'##|#.|#.|#.|#.|#.|#.|##|..', ']':'##|.#|.#|.#|.#|.#|.#|##|..',
'{':'.##|.#.|.#.|#..|.#.|.#.|.#.|.##|...', '}':'##.|.#.|.#.|..#|.#.|.#.|.#.|##.|...',
'<':'...|..#|.#.|#..|.#.|..#|...', '>':'...|#..|.#.|..#|.#.|#..|...', '/':'..#|..#|.#.|.#.|.#.|#..|#..', '\\':'#..|#..|.#.|.#.|.#.|..#|..#',
'|':'#|#|#|#|#|#|#|#|#', '_':'....|....|....|....|....|....|....|####|....', '-':'...|...|...|###|...|...|...', '+':'...|...|.#.|###|.#.|...|...',
'=':'...|...|###|...|###|...|...', '*':'...|#.#|.#.|#.#|...|...|...', '#':'.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.',
'%':'##..#|##..#|...#.|..#..|.#...|#..##|#..##', '&':'.##..|#..#.|#..#.|.##..|#..##|#..#.|.##.#', '@':'.###.|#...#|#.###|#.#.#|#.###|#....|.###.',
'$':'..#..|.####|#.#..|.###.|..#.#|####.|..#..', '^':'.#.|#.#|...|...|...|...|...', '~':'.....|.....|.#..#|#.##.|.....|.....|.....', '`':'#.|.#|..|..|..|..|..',
'–':'....|....|....|####|....|....|....', '—':'......|......|......|######|......|......|......', '…':'.....|.....|.....|.....|.....|.....|#.#.#',
'•':'..|..|##|##|..|..|..', '·':'.|.|.|#|.|.|.', '‘':'.#|#.|#.|..|..|..|..', '’':'.#|.#|#.|..|..|..|..', '“':'.#.#|#.#.|#.#.|....|....|....|....', '”':'.#.#|.#.#|#.#.|....|....|....|....',
'„':'....|....|....|....|....|....|.#.#|.#.#|#.#.', '→':'.....|..#..|...#.|#####|...#.|..#..|.....', '←':'.....|..#..|.#...|#####|.#...|..#..|.....',
'↑':'.....|..#..|.###.|#.#.#|..#..|..#..|.....', '↓':'.....|..#..|..#..|#.#.#|.###.|..#..|.....', '×':'...|...|#.#|.#.|#.#|...|...', '°':'.#.|#.#|.#.|...|...|...|...',
'€':'..##|.#..|###.|.#..|###.|.#..|..##', '£':'.##.|#..#|#...|###.|#...|#...|####', '«':'.....|.#.#.|#.#..|.#.#.|.....|.....|.....', '»':'.....|#.#..|.#.#.|#.#..|.....|.....|.....',
'¿':'..#.|....|..#.|.#..|#...|#..#|.##.', '¡':'#|.|#|#|#|#|#', '✓':'.....|....#|....#|...#.|#.#..|.#...|.....', '©':'.####.|#....#|#.##.#|#.#..#|#.##.#|#....#|.####.',
'ß':'.##.|#..#|#..#|#.#.|#..#|#..#|#.#.', 'æ':'.#.#.|..#.#|.####|#.#..|.#.##', 'Æ':'.####|#.#..|#.#..|####.|#.#..|#.#..|#.###', 'ø':'.###|#.##|#..#|##.#|###.', 'Ø':'.####|#..##|#.#.#|#.#.#|#.#.#|##..#|####.',
'ı':'#|#|#|#|#', 'ł':'.#.|.#.|.##|.#.|##.|.#.|..#', 'Ł':'.#..|.#..|.##.|.#..|##..|.#..|.###', 'đ':'..#.|.###|..#.|.##.|#.#.|#.#.|.##.',
'♪':'..##.|..#.#|..#..|..#..|.##..|###..|.#...', '♥':'.....|.#.#.|#####|#####|.###.|..#..|.....', '±':'...|.#.|###|.#.|...|###|...', '§':'.##|#..|.#.|#.#|.#.|..#|##.',
};
const ACC = { // combining mark: rows bottom-aligned above the letter
'\u0300':'#.|.#', '\u0301':'.#|#.', '\u0302':'.#.|#.#', '\u0303':'.#.#|#.#.', '\u0308':'#.#', '\u0306':'#..#|.##.', '\u030c':'#.#|.#.', '\u030a':'.#.|#.#|.#.', '\u0304':'###', '\u0307':'#', '\u030b':'.#.#|#.#.',
};
const BELOW = { '\u0327':'.#|##', '\u0326':'.#|#.', '\u0328':'#.|##', '\u0323':'#' };

function parse(ch) {
  let s = G[ch], top = 0;
  if (s[0] === 'v') { s = s.slice(1); top = 2; }
  const rows = s.split('|');
  if (top === 0 && rows.length === 5) top = 2;
  const w = Math.max(...rows.map(r => r.length)), px = new Set();
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') px.add(`${x},${7 - (top + y) - 1}`); }));
  return { w, px, xh: top === 2 };
}
const glyphs = [{ cp: null, w: 4, px: new Set(['0,0','1,0','2,0','3,0','0,6','1,6','2,6','3,6',...[1,2,3,4,5].flatMap(y=>[`0,${y}`,`3,${y}`])]) }, { cp: 32, w: 2, px: new Set() }];
for (const ch of Object.keys(G)) glyphs.push({ cp: ch.codePointAt(0), ...parse(ch) });
const composites = [];
for (let c = 0xC0; c <= 0x17F; c++) composites.push(c);
for (let c = 0x218; c <= 0x21B; c++) composites.push(c);
for (const c of composites) {
  const ch = String.fromCodePoint(c); if (G[ch]) continue;
  const [base, mark, extra] = [...ch.normalize('NFD')];
  if (!mark || extra || !G[base]) continue;
  const above = ACC[mark], below = BELOW[mark]; if (!above && !below) continue;
  const b = parse(base === 'i' && above ? 'ı' : base), px = new Set(b.px); let w = b.w;
  const rows = (above || below).split('|'), mw = Math.max(...rows.map(r => r.length));
  const shift = Math.max(0, Math.ceil((mw - w) / 2));
  if (shift) { const o = [...px]; px.clear(); o.forEach(p => { const [x, y] = p.split(',').map(Number); px.add(`${x + shift},${y}`); }); w = mw; }
  const ox = Math.floor((w - mw) / 2), h = /[A-Zbdfhklt]/.test(base) ? 7 : 5;
  rows.forEach((r, y) => [...r].forEach((k, x) => { if (k === '#') px.add(`${x + ox},${above ? h + rows.length - y : -1 - y}`); }));
  glyphs.push({ cp: c, w, px });
}
glyphs.push({ cp: 0xA0, w: 2, px: new Set() });
glyphs.sort((a, b) => (a.cp ?? -1) - (b.cp ?? -1));

const U = 100; // one pixel; the em is 10 pixels
function contours(px) { // trace the outline so neighbouring pixels leave no seams
  const has = (x, y) => px.has(`${x},${y}`), edges = new Map();
  const add = (a, b) => { const k = a.join(); (edges.get(k) || edges.set(k, []).get(k)).push(b); };
  for (const p of px) { const [x, y] = p.split(',').map(Number);
    if (!has(x - 1, y)) add([x, y], [x, y + 1]); if (!has(x, y + 1)) add([x, y + 1], [x + 1, y + 1]);
    if (!has(x + 1, y)) add([x + 1, y + 1], [x + 1, y]); if (!has(x, y - 1)) add([x + 1, y], [x, y]); }
  const out = [];
  while (edges.size) {
    const start = edges.keys().next().value; let cur = start.split(',').map(Number), dir = null; const pts = [];
    do {
      const k = cur.join(), opts = edges.get(k); let i = 0;
      if (opts.length > 1 && dir) i = Math.max(0, opts.findIndex(o => dir[0] * (o[1] - cur[1]) - dir[1] * (o[0] - cur[0]) < 0)); // turn right: keep diagonal pixels apart
      const nx = opts.splice(i, 1)[0]; if (!opts.length) edges.delete(k);
      const nd = [nx[0] - cur[0], nx[1] - cur[1]];
      if (!dir || nd[0] !== dir[0] || nd[1] !== dir[1]) pts.push(cur);
      dir = nd; cur = nx;
    } while (cur.join() !== start);
    out.push(pts.map(([x, y]) => [x * U, y * U]));
  }
  return out;
}
const B = () => { const a = []; return { a, u8: v => a.push(v & 255), u16: v => a.push(v >> 8 & 255, v & 255), u32: v => a.push(v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255), buf: () => Buffer.from(a) }; };
const glyf = [], loca = [0], adv = []; let off = 0, maxP = 0, maxC = 0;
for (const g of glyphs) {
  const cs = contours(g.px), b = B(); adv.push([(g.w + 1) * U, 0]);
  if (cs.length) {
    const all = cs.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    maxP = Math.max(maxP, all.length); maxC = Math.max(maxC, cs.length);
    b.u16(cs.length); [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach(b.u16);
    adv.at(-1)[1] = Math.min(...xs);
    let e = -1; cs.forEach(c => b.u16(e += c.length)); b.u16(0);
    all.forEach(() => b.u8(1)); let q = 0; xs.forEach(x => { b.u16(x - q); q = x; }); q = 0; ys.forEach(y => { b.u16(y - q); q = y; });
    while (b.a.length % 4) b.u8(0);
  }
  glyf.push(b.buf()); loca.push(off += b.a.length);
}
const t = {}; let b;
b = B(); const map = glyphs.map((g, i) => [g.cp, i]).filter(m => m[0] !== null), segs = [];
for (const [c, i] of map) { const s = segs.at(-1); if (s && c === s.e + 1) s.e = c; else segs.push({ s: c, e: c, d: i - c }); }
segs.push({ s: 0xFFFF, e: 0xFFFF, d: 1 }); const n = segs.length, lg = Math.floor(Math.log2(n));
b.u16(0); b.u16(1); b.u16(3); b.u16(1); b.u32(12); b.u16(4); b.u16(16 + 8 * n); b.u16(0); b.u16(n * 2); b.u16(2 ** (lg + 1)); b.u16(lg); b.u16(n * 2 - 2 ** (lg + 1));
segs.forEach(s => b.u16(s.e)); b.u16(0); segs.forEach(s => b.u16(s.s)); segs.forEach(s => b.u16(s.d)); segs.forEach(() => b.u16(0)); t.cmap = b.buf();
t.glyf = Buffer.concat(glyf); b = B(); loca.forEach(b.u32); t.loca = b.buf();
b = B(); adv.forEach(([a, l]) => { b.u16(a); b.u16(l); }); t.hmtx = b.buf();
const ASC = 1000, DESC = -300, N = glyphs.length;
b = B(); b.u32(0x10000); b.u32(0x10000); b.u32(0); b.u32(0x5F0F3CF5); b.u16(3); b.u16(1000); for (let i = 0; i < 4; i++) b.u32(0); b.u16(0); b.u16(DESC); b.u16(800); b.u16(ASC); b.u16(0); b.u16(8); b.u16(2); b.u16(1); b.u16(0); t.head = b.buf();
b = B(); b.u32(0x10000); [ASC, DESC, 0, 800, 0, 0, 800, 1, 0, 0, 0, 0, 0, 0, 0, N].forEach(b.u16); t.hhea = b.buf();
b = B(); b.u32(0x10000); [N, maxP, maxC, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0].forEach(b.u16); t.maxp = b.buf();
b = B(); [4, 500, 400, 5, 0, 600, 600, 0, 0, 600, 600, 0, 300, 100, 300, 0].forEach(b.u16); for (let i = 0; i < 10; i++) b.u8(0); for (let i = 0; i < 4; i++) b.u32(i ? 0 : 3); b.u32(0x4D4F4F4E); [0x40, 32, 0xFFFF, ASC, DESC, 0, ASC, -DESC].forEach(b.u16); b.u32(1); b.u32(0); [500, 700, 0, 32, 1].forEach(b.u16); t['OS/2'] = b.buf();
b = B(); const names = [[1, 'Moontide'], [2, 'Regular'], [3, 'Moontide Regular 1.0'], [4, 'Moontide'], [5, 'Version 1.0'], [6, 'Moontide-Regular']]; b.u16(0); b.u16(names.length); b.u16(6 + 12 * names.length); let no = 0;
names.forEach(([id, s]) => { [3, 1, 0x409, id, s.length * 2, no].forEach(b.u16); no += s.length * 2; }); names.forEach(([, s]) => [...s].forEach(c => b.u16(c.charCodeAt(0)))); t.name = b.buf();
b = B(); b.u32(0x30000); b.u32(0); b.u16(-100); b.u16(100); for (let i = 0; i < 5; i++) b.u32(0); t.post = b.buf();
const sum = buf => { let s = 0; const p = Buffer.concat([buf, Buffer.alloc((4 - buf.length % 4) % 4)]); for (let i = 0; i < p.length; i += 4) s = (s + p.readUInt32BE(i)) >>> 0; return s; };
const tags = Object.keys(t).sort((a, c) => a < c ? -1 : 1), k = tags.length, el = Math.floor(Math.log2(k)); b = B(); b.u32(0x10000); b.u16(k); b.u16(16 * 2 ** el); b.u16(el); b.u16(16 * (k - 2 ** el));
let o = 12 + 16 * k; const body = []; for (const tag of tags) { [...tag].forEach(c => b.u8(c.charCodeAt(0))); b.u32(sum(t[tag])); b.u32(o); b.u32(t[tag].length); const pad = Buffer.concat([t[tag], Buffer.alloc((4 - t[tag].length % 4) % 4)]); body.push(pad); if (tag === 'head') t.headOff = o; o += pad.length; }
const file = Buffer.concat([b.buf(), ...body]); file.writeUInt32BE((0xB1B0AFBA - sum(file)) >>> 0, t.headOff + 8);
writeFileSync(new URL('../web/fonts/moontide.ttf', import.meta.url), file); console.log(`font: ${N} glyphs, ${file.length} bytes`);
