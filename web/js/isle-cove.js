// Moonlit Cove, the first island: a warm beach under a wide violet sky, a lighthouse on the point, a lantern on a driftwood log.
(() => {
  const MT = window.MT, SHELL = '.##.|####|#.##'.split('|'), FISH = '..#..|#####|.###.|##.##'.split('|');
  const BOAT = '.....l......|.....m......|....wm......|....wms.....|...wwmss....|...wwmss....|..wwwmsss...|..wwwmsss...|.wwwwmssss..|.....m......|bbbbbbbbbbbb|.cccccccccc.|..cccccccc..'.split('|');
  const BPS = { l: '#ffd9a0', m: '#4b3c86', w: '#eef3ff', s: '#a9b4ea', b: '#7d63b8', c: '#4a3a86' };

  MT.env = MT.env || {};
  MT.env.cove = {
    name: 'Moonlit sea', about: 'Sand, a lighthouse and a wide violet sky',
    pal: {
      sky: ['#0b0d30', '#0f1340', '#141a52', '#1a2264', '#222c78', '#2e388d', '#4147a0', '#5a59b3', '#7a70c4', '#9f8ad2'], neb: ['#2a2068', '#3d2c86', '#573ea2', '#7a59bd', '#a47fd6'],
      sea: ['#6f74c6', '#5561b8', '#4351a8', '#354396', '#2a3784', '#222e74', '#1d2867', '#1c2c6c', '#223a7c', '#2c4c8f'], cloud: ['#d3c4f7', '#9184d2', '#6963bb', '#4f54a6'], halo: '#9db4ff', crest: '#8fb0ea', crest2: '#6385d2', trough: '#1a2460',
    },
    skies: { '': { name: 'Violet', dot: '#7a70c4' }, rose: { name: 'Rose dusk', dot: '#e29ac0', tint: ['#241048', .35, '#f2a0b4', .5] }, teal: { name: 'Deep teal', dot: '#4fa3b0', tint: ['#06263c', .45, '#5fc0bd', .5] }, ink: { name: 'Midnight', dot: '#2a3784', tint: ['#04061c', .55, '#2c3c86', .55] } },
    air: [['', 'Clear'], ['fireflies', 'Fireflies'], ['rain', 'Soft rain']], extras: [['shells', 'Shells and starfish'], ['flowers', 'Beach flowers'], ['lanterns', 'More lanterns']],
    mix: { sea: 1, wind: 0, fire: 0 }, starts: ['shells'], gifts: ['flower', 'shell'],
    make(G) {
      const { P, B, D, hex, C, line, noise, h2, bay, mix, glow, tide } = G, BP = Object.fromEntries(Object.entries(BPS).map(([k, v]) => [k, hex(v)])); let W, H, hz, shore, spots = {}, bugs = [];
      const landH = x => { const u = W - x; return u > 92 ? 0 : Math.max(0, Math.round(11 * Math.pow(Math.max(0, 1 - u / 92), .7) + 3 * Math.sin(u * .13 + 1) * (1 - u / 92) + noise(x * .35, 2) * 2)); };
      function land(t) {
        const LX = W - 40, base = hz - landH(LX);
        const lit = G.news > 0, ang = t * (lit ? .8 : .55), bx = Math.cos(ang), L = 120 * Math.abs(bx), dir = Math.sign(bx), lamp = base - 17, facing = Math.max(0, Math.sin(ang));
        for (let i = 3; i < L; i++) { const w = 1 + i * .075; for (let j = -Math.ceil(w); j <= w; j++) if (lamp + j < hz) D(LX + dir * i, lamp + j, C.warm, (lit ? .62 : .3) * (1 - i / L) * (1 - Math.abs(j) / (w + 1)), 6); }
        for (let x = Math.max(0, W - 92); x < W; x++) { const h = landH(x); for (let j = 0; j < h; j++) P(x, hz - 1 - j, j === h - 1 ? C.landRim : (x + j) % 7 === 0 && j < h - 2 ? C.land2 : C.land); }
        for (let j = 0; j < 14; j++) { const w = j < 5 ? 1 : 2; for (let i = -w; i <= w; i++) P(LX + i, base - 14 + j, Math.floor(j / 3) % 2 ? hex('#8f7fd0') : i === -w ? C.foam : i === w ? hex('#a9b4ea') : G.MOON[1]); }
        for (let i = -2; i <= 2; i++) P(LX + i, base - 15, C.land2); for (let i = -1; i <= 1; i++) { P(LX + i, base - 16, C.warm); P(LX + i, base - 17, i ? C.warm2 : C.white); P(LX + i, base - 18, C.landRim); } P(LX, base - 19, C.landRim);
        const g = lit ? 13 + Math.round(3 * Math.sin(t * 2.2)) : 5 + facing * 5; for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const d = Math.hypot(i, j); if (d < g && d > 1) D(LX + i, lamp + j, C.warm, (lit ? .8 : .2 + .4 * facing) * (1 - d / g), 5); }
        // a little house with its light on
        const hx = W - 18, hb = hz - landH(hx); for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) P(hx + i, hb - 5 + j, C.land2); for (let j = 0; j < 3; j++) for (let i = j; i < 10 - j; i++) P(hx - 1 + i, hb - 6 - j, C.landRim); P(hx + 2, hb - 3, C.warm); P(hx + 3, hb - 3, C.warm); P(hx + 2, hb - 2, C.warm2); P(hx + 3, hb - 2, C.warm2);
      }
      function water(t) {
        const x = Math.round(G.open.left + (W - G.open.left) * .3 + Math.sin(t * .05) * 16), y = hz + 6 + Math.round(Math.sin(t * .9) * .8 + tide.swell);
        G.spr(BOAT, x - 6, y - 12, k => BP[k]);
        for (let j = 1; j < 9; j++) for (let i = -5; i <= 5; i++) if ((i + j + Math.floor(t * 2)) % 3 && Math.abs(i) < 7 - j * .55) B(x + i + Math.round(Math.sin(j * 1.4 + t * 2)), y + j, j < 3 ? BP.c : BP.w, .4 - j * .035);
        for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d < 5) D(x - 1 + i, y - 12 + j, C.warm, .5 * (1 - d / 5), 4); }
      }
      function ground(t, dt, mx) {
        const buf = G.buf, wet = G.wet, R = G.R, [ox, oy] = G.off, lx = W - 58, by = H - 5, fl = .8 + .12 * Math.sin(t * 7) * Math.sin(t * 3.1) + .08 * Math.sin(t * 1.3), RG = 34;
        for (let y = Math.max(hz, shore - 8 + oy); y < H; y++) for (let x = 0; x < W; x++) {
          const l = line[x]; if (y < l + 1) continue; const a = y - l; if (a < 1.6) wet[x] = Math.max(wet[x], y + 1);
          const wx = x - ox, wy = y - oy; let c, r = h2(wx, wy);
          if (y < wet[x]) { c = (y + bay(x, y) * 2 | 0) % 5 === 0 ? C.wet2 : C.wet; const o = Math.abs(x - mx) / (R * 1.5); if (o < 1) c = mix(c, C.halo, .5 * (1 - o) * tide.light * (bay(x, y) > .4 ? 1 : .5)); }
          else { const v = (wy - shore) / (H - shore) + (bay(x, y) - .5) * .5; c = v < .45 ? C.sand : v < .85 ? C.sand2 : C.sand3; if (r > .975) c = C.speck; else if (r < .02) c = C.sand3; }
          if (a < 2) c = C.foam; else if (a < 3 && r > .3) c = C.foam2; else if (a < 4 && a >= 3) c = mix(c, C.trough, .4);
          const dx = wx - lx, dy = (wy - by + 3) * 1.8, d = Math.hypot(dx, dy); if (d < RG && a > 2) { const k = Math.floor((1 - d / RG) * fl * 5 + bay(x, y) * .9) / 5; if (k > 0) c = mix(c, C.warm2, k * .5); }
          buf[y * W + x] = c;
        }
        for (let x = 0; x < W; x++) wet[x] -= wet[x] > line[x] + 2 ? .035 : 0;
        const dry = (x, y) => y + oy > line[Math.max(0, Math.min(W - 1, x + ox | 0))] + 4;
        [[.44, 5, SHELL, '#cbbcf2'], [.6, 9, FISH, '#e79ac0'], [.8, 6, SHELL, '#a9c4f5']].forEach(([u, b, s, c]) => { const x = Math.round(W * u), y = H - b - 3; if (dry(x, y)) G.spr(s, x, y, () => hex(c)); });
        G.dock(spots.dock); G.sign(spots.sign[0], spots.sign[1] + 17);
        // driftwood log and lantern
        const L0 = W - 52, L1 = W - 12; for (let x = L0; x < L1; x++) for (let j = 0; j < 6; j++) { if ((x === L0 || x === L1 - 1) && (j === 0 || j === 5)) continue; P(x, H - 9 + j, j === 0 ? C.log2 : j > 3 ? C.log3 : (x * 3 + j * 7) % 13 === 0 ? C.log3 : C.log); }
        for (let j = 1; j < 5; j++) for (let i = 0; i < 3; i++) P(L0 + i, H - 9 + j, (i + j) % 2 ? C.log2 : hex('#7560a8'));
        const lt = by - 9; for (let j = 0; j < 9; j++) for (let i = -2; i <= 2; i++) P(lx + i, lt + j, j === 0 || j === 8 || Math.abs(i) === 2 ? C.land2 : j < 2 ? C.log2 : i === 0 && j > 3 ? C.white : C.warm); P(lx - 1, lt - 1, C.log2); P(lx, lt - 2, C.log2); P(lx + 1, lt - 1, C.log2);
        for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) { const d = Math.hypot(i, j); if (d < 11 && d > 3) D(lx + i, lt + 4 + j, C.warm, .42 * fl * (1 - d / 11), 5); }
      }
      const has = k => (me.look?.extras || ['shells']).includes(k);
      // What the seasons and the person add: flowers by the dock, a few more lights, soft rain.
      function over(t) {
        const f = hex('#f2a8dc'), g = hex('#5f8f8a'); if (has('flowers')) for (let i = 0; i < 9; i++) { const x = Math.round(W * .3 + h2(i, 71) * W * .62), y = H - 3 - Math.round(h2(i, 72) * 9), s = Math.round(Math.sin(t * .8 + i) * .7); if (y < line[Math.max(0, Math.min(W - 1, x))] + 6) continue; P(x, y, g); P(x, y - 1, g); P(x + s, y - 2, g); const c = [f, C.white, hex('#c3a2ff')][i % 3]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(x + s + a, y - 4 + b, c); P(x + s, y - 4, C.warm); }
        if (has('lanterns')) for (const [u, y] of [[.36, 7], [.5, 4], [.57, 10]]) { const x = Math.round(W * u), Y = H - y; for (let j = 0; j < 5; j++) for (let i = -1; i <= 1; i++) P(x + i, Y - j, j === 0 || j === 4 ? C.land2 : C.warm); glow(x, Y - 2, 9, C.warm, .4 + .05 * Math.sin(t * 5 + u * 20)); }
      }
      function air(t, dt, a) {
        const k = me.look?.air; if (k === 'rain') for (let i = 0; i < 90 * a; i++) { const v = 90 + h2(i, 5) * 50, y = (h2(i, 6) * H + t * v) % H, x = (h2(i, 7) * W + 900 - t * v * .12) % W; for (let j = 0; j < 4; j++) B(x - j * .12, y - j, C.foam2, .3 - j * .06); if (y > hz && h2(i, Math.floor(t * 3)) > .92) { B(x - 1, y, C.foam2, .5); B(x + 1, y, C.foam2, .5); } }
        if (k === 'fireflies' && !G.still) { while (bugs.length < 11) bugs.push({ x: h2(bugs.length, 3) * W, y: hz + 40 + h2(bugs.length, 4) * (H - hz - 52), o: h2(bugs.length, 5) * 9 }); for (const b of bugs) { const x = b.x + Math.sin(t * .23 + b.o) * 26 + Math.sin(t * .61 + b.o * 2) * 7, y = b.y + Math.cos(t * .31 + b.o) * 8, on = Math.max(0, Math.sin(t * .9 + b.o * 3)) * a; if (on > .1) { glow(x, y, 4, C.warm, on * .5, 4); B(x, y, hex('#fff6c8'), on); } } }
      }
      const SPOT = () => [W - 36, H - 9];
      const me = {
        surf: 1, glass: 0, snow: false, beaconName: 'The lighthouse', get spots() { return spots; },
        size() { W = G.W; H = G.H; hz = G.hz; shore = G.shore; const dx = Math.max(38, W - 150); spots = { dock: { x: dx, y: shore - 20, y0: H - 8, y1: shore - 14 }, sign: [dx + 15, H - 24, 18, 17], cat: [W - 30, H - 9], hop: true, lamp: W - 58, beacon: [W - 48, hz - 36, 16, 34], bottles: [Math.max(90, W * .24), Math.max(120, dx - 42)], basket: W - 96, chest: W - 96, chest2: W - 118, scope: Math.max(70, W * .19) | 0 }; },
        shoreAt: x => 3 * Math.sin(x / W * 4 + .4), land, water, ground, over, air,
        cat(t, dt, m) { const [x, y] = SPOT(); G.cat.idle(x, y, t, m, { gift: me.gift }); }, catBox: () => [W - 42, H - 26, 24, 26],
        // The island from out at sea.
        isle: () => G.paint(176, 92, () => {
          const base = 88, hill = x => { const u = (x - 96) / 78; return Math.abs(u) > 1 ? 0 : Math.round(26 * Math.pow(1 - u * u, .8) + 5 * Math.sin(x * .13) * (1 - Math.abs(u)) + noise(x * .3, 4) * 4); };
          for (let x = 4; x < 174; x++) { const s = Math.round(4 * Math.pow(Math.max(0, 1 - ((x - 88) / 86) ** 2), .5)) + 1; for (let j = 0; j < s; j++) P(x, base - j, j === s - 1 ? hex('#8f86c8') : C.sand); }
          for (let x = 18; x < 176; x++) { const q = hill(x); for (let j = 0; j < q; j++) P(x, base - 4 - j, j === q - 1 ? C.landRim : j > q - 4 && (x + j) % 3 ? hex('#3a3f8c') : (x * 3 + j * 5) % 11 === 0 ? C.land2 : C.land); }
          for (const [x, r] of [[52, 7], [61, 5], [128, 6], [138, 8]]) { const y = base - 4 - hill(x) - r + 2; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j * 1.1) + noise(i * .7 + x, j * .7) * 2 < r) P(x + i, y + j, i + j < -r * .6 ? hex('#6d6cc0') : i + j < r * .3 ? hex('#3c4190') : C.land2); }
          const lx = 96, ly = base - 4 - hill(96); for (let j = 0; j < 38; j++) { const w = 3 + Math.floor(j / 14); for (let i = -w; i <= w; i++) P(lx + i, ly - 38 + j + 3, Math.floor(j / 7) % 2 ? hex('#8f7fd0') : i < -w + 1 ? C.foam : i > w - 1 ? hex('#a9b4ea') : hex('#dfe8fb')); }
          for (let i = -5; i <= 5; i++) P(lx + i, ly - 36, C.land2); for (let j = 0; j < 6; j++) for (let i = -3; i <= 3; i++) P(lx + i, ly - 42 + j, Math.abs(i) === 3 ? C.landRim : j < 3 ? C.white : C.warm); for (let j = 0; j < 4; j++) for (let i = -3 + j; i <= 3 - j; i++) P(lx + i, ly - 43 - j, C.landRim);
          const hx = 70, hy = base - 3 - hill(74); for (let j = 0; j < 11; j++) for (let i = 0; i < 17; i++) P(hx + i, hy - j, i === 0 ? hex('#4a4fa0') : C.land2); for (let j = 0; j < 8; j++) for (let i = j - 2; i < 19 - j; i++) P(hx + i, hy - 11 - j, j === 7 || i === j - 2 ? hex('#8f88d6') : C.landRim); for (const w of [3, 10]) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) P(hx + w + i, hy - 4 - j, j > 1 ? C.warm : C.warm2);
          for (let i = 0; i < 20; i++) { P(20 + i, base - 3, C.log2); P(20 + i, base - 2, C.log3); if (i % 6 === 1) { P(20 + i, base - 4, C.log2); P(20 + i, base - 1, C.log3); } }
        }), lights: [[96, 45, 16, '#ffd9a0'], [75, 60, 7, '#ffb978'], [82, 60, 7, '#ffb978'], [44, 82, 6, '#ffd9a0']], center: 96,
      };
      return me;
    },
  };
})();
// The same island on the map, seen from a gull's height.
window.MT.env.cove.mini = G => {
  const { P, hex, noise, h2, bay } = G, X = {}, c = k => X[k] || (X[k] = hex(k)), W = 88, H = 66, cx = 43, cy = 47;
  const ring = (x, y, rx, ry, w = .16) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5) - .5) * w * 2; };
  const s = G.paint(W, H, () => {
    for (let y = 26; y < H; y++) for (let x = 0; x < W; x++) { const d = ring(x, y, 36, 14); if (d < 1) P(x, y, d > .9 ? c('#d9c9f2') : c(h2(x, y) > .93 ? '#e6daf8' : bay(x, y) > .55 + (y - cy) * .04 ? '#b9a5e0' : '#a792d4')); else if (d < 1.07 && y > cy) P(x, y, c('#6f5fae')); }
    for (let y = 18; y < 52; y++) for (let x = 14; x < 78; x++) { const u = (x - 48) / 27, top = 40 - 11 * Math.sqrt(Math.max(0, 1 - u * u)) - 2 * noise(x * .2, 3), low = 46 + 3 * noise(x * .16, 9) - Math.abs(u) * 3; if (Math.abs(u) < 1 && y > top && y < low) { const v = (y - top) / (low - top); P(x, y, c(v < .12 ? '#8f9be8' : v < .4 ? (h2(x, y) > .8 ? '#7483d8' : '#6272c8') : v < .75 ? (bay(x, y) > .6 ? '#5563b8' : '#4a57aa') : '#3e4896')); } }
    const tree = (x, y, r) => { for (let j = 0; j < 4; j++) P(x, y - j, c('#4a3560')); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j * 1.1) < r + .3) P(x + i, y - 3 - r + j, c(i + j < -r * .7 ? '#a7c6f0' : i + j < r * .2 ? '#6f95d8' : '#4b6cb8')); };
    tree(27, 39, 3); tree(33, 36, 4); tree(39, 40, 3); tree(70, 41, 3);
    for (let j = 0; j < 22; j++) { const w = 2 + (j > 9) + (j > 17); for (let i = -w; i <= w; i++) P(56 + i, 13 + j, c(j % 7 > 3 ? (i < 0 ? '#b88ad8' : '#8f63b8') : i < 0 ? '#ffffff' : i < w ? '#dbe4fb' : '#a9b8ec')); } for (let i = -4; i <= 4; i++) P(56 + i, 13, c('#3b356f')); for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) P(56 + i, 9 + j, c(Math.abs(i) === 2 ? '#5d55a3' : '#ffe9b8')); for (let j = 0; j < 3; j++) for (let i = -3 + j; i <= 3 - j; i++) P(56 + i, 8 - j, c(j ? '#8f6fd0' : '#6d53ab'));
    for (let j = 0; j < 6; j++) for (let i = 0; i < 10; i++) P(42 + i, 45 - j, c(i < 1 ? '#8f7fc8' : '#6a5aa8')); for (let j = 0; j < 4; j++) for (let i = j - 1; i < 11 - j; i++) P(42 + i, 39 - j, c(j === 3 || i === j - 1 ? '#c9b2f5' : '#a07fd8')); P(45, 43, c('#ffd9a0')); P(46, 43, c('#ffd9a0')); P(45, 42, c('#ffe9b8')); P(46, 42, c('#ffe9b8')); P(49, 43, c('#3b356f')); P(49, 44, c('#3b356f')); P(49, 45, c('#3b356f'));
    for (let j = 0; j < 9; j++) for (let i = -2; i <= 2; i++) P(27 - j * .7 + i, 55 + j, c(j % 3 === 2 ? '#5b4386' : Math.abs(i) === 2 ? '#7f5fa8' : '#b591d8')); for (const [x, y] of [[62, 54], [51, 57]]) { P(x, y, c('#ffb3c6')); P(x + 1, y, c('#ffd3dc')); } for (let i = 0; i < 6; i++) P(60 + i, 50, c('#8a68b8')); P(58, 50, c('#ffd9a0')); P(58, 49, c('#ffe9b8'));
  });
  return { s, cx, cy, rx: 36, ry: 14, lights: [[56, 11, 7], [45, 43, 5], [58, 50, 4]], beam: [56, 11], dock: [18, 64], shoal: ['#7f8fe0', '#5a6cc8', '#4353ae'], foam: '#cfd8fb' };
};
