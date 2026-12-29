// Snowfall Bay: a small cabin on a snowy bank, a lake half asleep under ice, and northern lights over the mountains.
(() => {
  const MT = window.MT; MT.env = MT.env || {};
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  MT.env.snow = {
    name: 'Snowy bay', about: 'A cabin, a frozen lake and northern lights',
    pal: {
      sky: ['#050a22', '#08112f', '#0b1a42', '#0f2555', '#15326a', '#1e4280', '#2b5596', '#406da9', '#5e8abd', '#86add2'], neb: ['#122a5c', '#1b3b75', '#28508c', '#3b6aa3', '#5788b9'], nebula: .5, stars: .95,
      sea: ['#6f9cc6', '#4f7fb2', '#38659c', '#285187', '#1d4175', '#163564', '#122c58', '#123057', '#1b4069', '#2b587f'], cloud: ['#a9c4e8', '#6d8fc4', '#4a6ba6', '#36548c'], halo: '#a9cdfb', crest: '#9cc6ec', crest2: '#6597cb', trough: '#0f2750',
    },
    skies: { '': { name: 'Winter blue', dot: '#2b5596' }, violet: { name: 'Violet night', dot: '#6b5fc0', tint: ['#1c0f4a', .4, '#a88be0', .5] }, dawn: { name: 'First light', dot: '#f0b9b0', tint: ['#1c1c52', .35, '#f7bfae', .62] }, deep: { name: 'Polar night', dot: '#0b1a42', tint: ['#01030f', .6, '#1c3f6e', .5] } },
    air: [['', 'Gentle snow'], ['heavy', 'Thick snow'], ['still', 'No snow']], extras: [['snowman', 'Snowman'], ['lights', 'Lights on the roof'], ['tea', 'Tea and a book']],
    mix: { sea: .32, wind: .5, fire: .35 }, starts: ['snowman', 'tea'], gifts: ['cone'],
    make(G) {
      const { P, B, D, hex, C, line, noise, fbm, h2, bay, mix, glow, clamp, stamp, small } = G, m = {}, X = c => m[c] || (m[c] = hex(c)); let W, H, hz, shore, spots = {}, peaks, bank, flakes = [], prints = [], puffs = [], cap = 0, act = null, rest = 24, seen = 0;
      const SN = ['#f3f8ff', '#dfebfb', '#c3d8f3', '#a2bfe6', '#83a4d6', '#6888c2', '#5273ae'].map(hex), WARM = X('#ffc987');

      // ---------- northern lights ----------
      // Each curtain is a folded ribbon seen from below. Where it folds over itself the light gathers into tall rays,
      // so the ripples come from the shape of the ribbon and not from a pattern laid on top.
      const RIB = [{ y: .60, h: .52, a: 1, k: .0105, s: .050, o: 0 }, { y: .44, h: .40, a: .72, k: .0142, s: -.037, o: 40 }, { y: .74, h: .34, a: .5, k: .0088, s: .029, o: 90 }];
      const AUR = [[116, 255, 196], [92, 232, 222], [126, 178, 255], [186, 152, 255], [255, 176, 222]].map(c => c.map(v => v / 255)); let glowR, glowG, glowB, tick = -1, own = null;
      const colour = (v, out) => { const f = clamp(v, 0, .999) * 4, i = f | 0, k = f - i, a = AUR[i], b = AUR[i + 1]; out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; };
      // Colour and brightness along a curtain, worked out once.
      const HUE = new Float32Array(3 * 256), FADE = new Float32Array(257); for (let i = 0; i < 256; i++) { const c = [0, 0, 0]; colour(i / 255, c); HUE.set(c, i * 3); } for (let i = 0; i <= 256; i++) { const v = i / 256; FADE[i] = v < .1 ? .4 + v * 5.2 : Math.pow(1 - v, 1.35); }
      function weave(t) {
        glowR.fill(0); glowG.fill(0); glowB.fill(0); const k0 = 420 / W;
        for (const r of RIB) {
          const breath = .72 + .28 * Math.sin(t * .11 + r.o), n = Math.ceil(W * 2);
          for (let i = 0; i < n; i++) {
            const u = (i / n * 1.5 - .25) * 420 + r.o * 3, q = t * r.s * 6, x = (u - r.o * 3 + 25 * Math.sin(u * r.k * 1.9 + q * .9) + 7.5 * Math.sin(u * r.k * 5.1 - q * 1.7) + 2.4 * Math.sin(u * r.k * 12 + q * 2.6)) / k0, xi = x | 0; if (x < 0 || xi >= W) continue;
            // How fast the curtain runs sideways here. Light eases in and out where it folds, so no fold ends in a hard wall.
            const run = 1 + 47.5 * r.k * Math.cos(u * r.k * 1.9 + q * .9) + 38 * r.k * Math.cos(u * r.k * 5.1 - q * 1.7) + 29 * r.k * Math.cos(u * r.k * 12 + q * 2.6), fold = run > 0 ? Math.min(1, run * 1.5) : .45 * Math.min(1, -run * 1.1);
            const lum = (.18 + .95 * Math.pow(noise(u * .011 + t * .021, r.o + t * .012), 1.6)) * (.55 + .75 * noise(u * .16 - t * .32, r.o)) * breath * r.a * fold - .06; if (lum <= 0) continue;
            const foot = hz * (r.y + .085 * Math.sin(u * r.k * 1.3 + q * .6 + 1) + .035 * Math.sin(u * r.k * 4.2 - q) + .012 * Math.sin(u * r.k * 11 + q * 1.8)), tall = hz * r.h * (.62 + .6 * noise(u * .05 + t * .06, r.o + 7)), y1 = Math.min(hz - 1, Math.round(foot) + 3);
            const shade = .02 + .12 * Math.sin(u * .012 + t * .05 + r.o), iv = 1 / tall, lit = lum * .5;
            for (let y = Math.max(0, Math.round(foot - tall)); y <= y1; y++) { const v = (foot - y) * iv, g = lit * (v < 0 ? .4 + v * tall * .12 : v >= 1 ? 0 : FADE[v * 256 | 0]); if (g <= 0) continue; const h = shade + v * 1.2, c = (h <= 0 ? 0 : h >= 1 ? 255 : h * 255 | 0) * 3, at = y * W + xi; glowR[at] += HUE[c] * g; glowG[at] += HUE[c + 1] * g; glowB[at] += HUE[c + 2] * g; }
          }
        }
        // Settle the light into a few clean steps so it stays pixel art, and keep it for the water.
        const A = own; for (let y = 0; y < hz; y++) for (let x = 0; x < W; x++) { const i = y * W + x, r = glowR[i] + (x ? glowR[i - 1] : 0) * .5 + (x < W - 1 ? glowR[i + 1] : 0) * .5, g = glowG[i] + (x ? glowG[i - 1] : 0) * .5 + (x < W - 1 ? glowG[i + 1] : 0) * .5, b = glowB[i] + (x ? glowB[i - 1] : 0) * .5 + (x < W - 1 ? glowB[i + 1] : 0) * .5, p = Math.max(r, g, b); if (p < .03) { A.i[i] = 0; continue; } const v = Math.min(1, p / (p + .55) * 1.45), st = Math.floor(v * 9 + bay(x, y)) / 9; A.i[i] = Math.min(255, st * 255); A.c[i] = (0xff000000 | Math.min(255, b / p * 255) << 16 | Math.min(255, g / p * 255) << 8 | Math.min(255, r / p * 255)) >>> 0; }
      }
      function back(t, a) {
        if (a <= .02) return; if (!own || own.c.length !== W * hz) { own = { c: new Uint32Array(W * hz), i: new Uint8Array(W * hz) }; glowR = new Float32Array(W * hz); glowG = new Float32Array(W * hz); glowB = new Float32Array(W * hz); tick = -1; }
        const now = Math.floor(t * 9); if (now !== tick) { tick = now; weave(t); } const shown = a >= 1 ? 1 : Math.max(0, a * 2 - 1); if (shown > G.aur.a) { G.aur.c = own.c; G.aur.i = own.i; G.aur.a = shown; } const buf = G.buf, dim = me.look?.air === 'heavy' ? .6 : 1;
        for (let i = 0, n = W * hz; i < n; i++) { const q = own.i[i]; if (q) { const k = q / 255 * .8 * a * dim, c = buf[i], o = own.c[i], r = (c & 255) + (o & 255) * k * .86, g = (c >> 8 & 255) + (o >> 8 & 255) * k * .8, b = (c >> 16 & 255) + (o >> 16 & 255) * k * .72; buf[i] = (0xff000000 | (b > 255 ? 255 : b) << 16 | (g > 255 ? 255 : g) << 8 | (r > 255 ? 255 : r)) >>> 0; } }
      }

      // ---------- far away ----------
      function range(w, h, seed, tall, step, col) { // peaks lit from the moon's side, with snow lying where it would
        const ps = []; for (let x = -20, i = 0; x < w + 30; i++) { ps.push([x, tall * (.5 + .5 * h2(i, seed)), .62 + h2(i, seed + 1) * .5]); x += step * (.55 + .8 * h2(i, seed + 2)); }
        return G.paint(w, h, () => { for (const own of ps.sort((a, b) => b[1] - a[1])) for (let x = Math.max(0, Math.floor(own[0] - own[1] / own[2] - 6)); x < w && x < own[0] + own[1] / own[2] + 6; x++) { const n = Math.round(own[1] - Math.abs(x - own[0]) * own[2] * (.82 + .3 * noise(x * .07, own[0])) - noise(x * .22, own[0]) * 4 + noise(x * .6, own[0] + 9) * 2); if (n < 1) continue;
          for (let j = 0; j < n; j++) { const down = n - j, ridge = own[0] + (noise(j * .16, own[0]) - .5) * 14 * (1 - j / own[1]), lit = x < ridge, rough = noise(x * .3 + 5, j * .24) * 9 + noise(x * .9, j * .7) * 3, cap = own[1] * .42 + rough - 5; let c = down < cap ? (lit ? col[0] : col[1]) : lit ? col[2] : col[3]; if (down >= cap && noise(x * .5 + j * .5, j * .22) > .72) c = lit ? col[1] : col[2]; if (j < h * .2) c = mix(c, col[4], (1 - j / (h * .2)) * .75 > bay(x, j) ? .6 : .25); P(x, h - 1 - j, c); } } });
      }
      function pine(x, y, h, seed, t = 0, deep = 0) { // boughs in tiers, bowed under the snow
        x = Math.round(x); y = Math.round(y); const dark = X(deep ? '#122c4e' : '#17375c'), mid = X(deep ? '#1b3d62' : '#24507a'), lit = X(deep ? '#2a5580' : '#3a6f98'), sway = Math.sin(t * .7 + seed) * h * .009; for (let j = 0; j < h * .1; j++) for (let i = -1; i <= (h > 40 ? 1 : 0); i++) P(x + i, y - j, X('#3d2f4c'));
        const tiers = Math.max(3, Math.round(h / 11)), base = y - Math.round(h * .08); for (let k = 0; k < tiers; k++) { const f = k / tiers, by = base - Math.round(h * .9 * f), th = Math.round(h * .9 / tiers * 1.75), bw = h * .25 * (1 - f * .86) * (.9 + .2 * h2(seed, k)), ty = by - th; for (let j = 0; j <= th; j++) { const v = j / th, w = bw * Math.pow(v, .82) + .4, cy = ty + j; if (cy < y - h) continue; const s = Math.round(sway * ((y - cy) / h) * 6) / 2 | 0; for (let i = -Math.round(w); i <= Math.round(w); i++) { const edge = Math.abs(i) / (w + .01), hang = j + Math.round(edge * edge * 2.4); if (hang > th + 2) continue; const n = h2(i + seed * 7, k * 31 + j), snow = v < .42 + .28 * noise(i * .35 + seed, k * 3) && (i < w * .35 || n > .45), rim = Math.abs(i) >= Math.round(w) - 1 && i < 0; P(x + i + s, ty + hang, snow ? (i < -w * .1 ? SN[1] : SN[3]) : rim ? lit : n > .8 ? lit : i < 0 ? mid : dark); } } } P(x, y - h, SN[0]); P(x, y - h + 1, SN[1]);
      }

      // ---------- the cabin ----------
      const CW = 76; // front with the door, then the long side with two windows
      function cabin(x, y, t, live = true) {
        const L = ['#a6766d', '#8c5c5c', '#6f4650', '#4d3044'].map(X), fl = live ? .86 + .1 * Math.sin(t * 5.3) * Math.sin(t * 2.1) + .04 * Math.sin(t * 11) : 1, eave = 25, peak = 47, fw = 32;
        const log = (i, j, k) => j % 5 === 4 ? L[3] : j % 5 === 0 ? L[0] : (i * 7 + (j / 5 | 0) * 13) % 23 === 0 ? L[2] : L[k];
        for (let j = 0; j < eave; j++) for (let i = 0; i < CW; i++) P(x + i, y - j, i < fw ? log(i, j, 1) : i === fw ? L[3] : log(i, j, 2)); for (const cx of [0, fw - 2, CW - 3]) for (let j = 0; j < eave; j++) for (let i = 0; i < 3; i++) P(x + cx + i, y - j, j % 5 === 4 ? L[3] : i === 1 ? L[0] : L[1]);
        for (let j = eave; j < peak - 1; j++) { const k = (j - eave) / (peak - eave) * fw / 2; for (let i = Math.ceil(k); i <= fw - k; i++) P(x + i, y - j, log(i, j, 1)); }
        // stone chimney behind the roof
        for (let j = 0; j < 23; j++) for (let i = 0; i < 9; i++) P(x + 53 + i, y - 41 - j, (i + (j >> 2) * 3) % 5 === 0 || j % 4 === 3 ? X('#4f5479') : i < 3 ? X('#9aa0c4') : X('#7278a0')); for (let i = -1; i < 10; i++) { P(x + 53 + i, y - 64, X('#5b608a')); P(x + 53 + i, y - 65, SN[1]); if (i > 0 && i < 9) P(x + 53 + i, y - 66, SN[0]); }
        // the long roof under its blanket of snow
        for (let j = eave - 3; j <= peak + 1; j++) { const v = (j - eave) / (peak - eave), a = fw - (v * fw / 2), b = CW + 4 - v * 7; for (let i = Math.floor(a); i <= b; i++) { const n = noise(i * .13, j * .2), edge = i > b - 1; P(x + i, y - j, j < eave - 1 ? L[3] : edge ? SN[3] : j > peak - 1 ? SN[0] : v > .7 ? SN[1] : n > .58 ? SN[1] : n < .3 ? SN[3] : SN[2]); } }
        for (let i = fw; i < CW + 5; i++) { const d = Math.round(1.4 + noise(i * .32, 3) * 3.4); for (let k = 0; k < d; k++) P(x + i, y - eave + 2 + k, k === d - 1 ? SN[3] : SN[0]); if (i % 7 === 3) for (let k = 0; k < 2 + h2(i, 9) * 5; k++) P(x + i, y - eave + 2 + d + k, k > 2 ? SN[2] : SN[1]); }
        for (let s = -1; s <= 1; s += 2) for (let k = 0; k <= fw / 2 + 4; k++) { const px = x + fw / 2 + s * k, py = y - peak - 2 + Math.round(k * (peak - eave) / (fw / 2)); for (let q = 0; q < 5; q++) P(px, py + q, q < 1 ? SN[0] : q < 3 ? (s < 0 ? SN[1] : SN[2]) : q === 3 ? SN[4] : L[3]); if (k > fw / 2 + 2) P(px, py + 5, SN[2]); }
        // light inside
        const pane = (wx, wy, w, h) => { for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) { const e = i < 0 || j < 0 || i >= w || j >= h; let c = e ? (j === h + 1 || j === h ? SN[j === h ? 0 : 2] : L[3]) : mix(X('#ffb765'), X('#ffe9b0'), clamp((1 - j / h) * .7 + .3 * fl + ((i + j) % 5 === 0 ? .1 : 0), 0, 1)); if (!e && (i === w >> 1 || j === (h >> 1))) c = L[2]; P(x + wx + i, y - wy + j, c); } };
        pane(39, 17, 11, 10); pane(58, 17, 11, 10); for (const [i, c] of [[0, '#b3574a'], [1, '#5f6fae'], [2, '#7a4f7f'], [4, '#4f8a86']]) for (let j = 0; j < 3; j++) P(x + 45 + i, y - 10 + j, X(c)); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) P(x + 60 + i, y - 11 + j, X(j ? '#c9705a' : '#8fc7a0')); // books on one sill, a plant on the other
        for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d < 4.4) P(x + 16 + i, y - 34 + j, d > 3.3 ? L[3] : !i || !j ? L[2] : mix(X('#ffb765'), X('#ffe9b0'), fl * .7)); }
        for (let j = 0; j < 19; j++) for (let i = 0; i < 12; i++) P(x + 10 + i, y - j, i === 0 || i === 11 || j === 18 ? L[3] : i % 4 === 3 ? X('#5f3d58') : X('#7d5271')); for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) P(x + 14 + i, y - 15 + j, j === 4 ? L[2] : WARM); P(x + 19, y - 8, X('#ffe0a0')); for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d < 3.4 && d > 1.6) P(x + 16 + i, y - 23 + j, (i * 3 + j * 5) % 4 === 0 ? X('#ee7d92') : X('#4f8a76')); }
        for (let i = -3; i < 22; i++) for (let j = 0; j < 3; j++) P(x + 5 + i, y + 1 + j, j === 0 ? (h2(i, 4) > .35 ? SN[0] : L[0]) : L[2]); // the step
        for (let k = 0; k < 9; k++) for (let j = 0; j < 3 - (k > 5 ? 1 : 0); j++) { const lx = x + CW + 3 + (k % 3) * 5 + (k / 3 | 0) * 1, ly = y - 1 - (k / 3 | 0) * 4 - j; if (k < 8) for (let i = 0; i < 4; i++) P(lx + i, ly, j === 1 ? X('#d9a679') : L[1]); } for (let i = 0; i < 15; i++) { P(x + CW + 3 + i, y - 12, SN[0]); P(x + CW + 3 + i, y - 11, i % 4 ? SN[1] : SN[3]); }
        if (has('lights')) for (let i = fw; i < CW + 4; i += 5) { const c = ['#ffd9a0', '#f2a8dc', '#9fe8d0', '#a9c8ff'][(i / 5 | 0) % 4], on = .6 + .4 * Math.sin(t * 1.3 + i); P(x + i, y - eave + 6, X(c)); glow(x + i, y - eave + 6, 4, X(c), .5 * on); }
        if (live) { glow(x + 44, y - 12, 19, WARM, .34 * fl); glow(x + 63, y - 12, 19, WARM, .34 * fl); glow(x + 16, y - 12, 13, WARM, .24 * fl); }
      }
      const has = k => (me.look?.extras || ['snowman', 'tea']).includes(k);
      function smoke(x, y, t, dt) { if (!G.still && Math.random() < dt * 3.4) puffs.push({ x, y, t: 0, o: Math.random() * 6 }); puffs = puffs.filter(p => { p.t += dt; const q = p.t / 6.5, r = 1.4 + q * 5.4, px = p.x + q * 17 + Math.sin(p.t * .8 + p.o) * 2.6, py = p.y - p.t * 5.6; for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (Math.hypot(i, j) < r) B(px + i, py + j, i + j < -r * .4 ? X('#dbe7fa') : X('#93aede'), Math.floor((1 - q) * (1 - q) * .8 * 5 + bay(px + i | 0, py + j | 0)) / 5 * .85); return q < 1; }); }

      function snowman(x, y, t) {
        for (const [dy, r] of [[-6, 7], [-16, 5], [-23, 4]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < r + .3 && dy + j < 1) P(x + i, y + dy + j, d > r - .8 && i + j > -r * .5 ? SN[i + j > r * .4 ? 6 : 5] : i + j < -r * .4 ? SN[0] : i + j > r * .75 ? SN[4] : i + j > r * .25 ? SN[2] : SN[1]); }
        P(x - 2, y - 24, C.land2); P(x + 1, y - 24, C.land2); for (let i = 0; i < 4; i++) P(x - 1 - i, y - 22, X(i ? '#ffa45c' : '#e98a4f')); for (const j of [-17, -14]) P(x - 1, y + j, C.land2); for (let i = -4; i <= 4; i++) { P(x + i, y - 20, X(i % 3 ? '#7fd0c4' : '#c9f5ec')); P(x + i, y - 19, X('#4f9fa0')); } P(x + 3, y - 18, X('#7fd0c4')); P(x + 3, y - 17, X('#7fd0c4')); P(x + 4, y - 16, X('#c9f5ec'));
        for (let i = -5; i <= 5; i++) P(x + i, y - 27, X('#4a3f78')); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) P(x + i, y - 28 - j, X(j === 0 ? '#ee7d92' : '#5b4f8f')); for (let i = -3; i <= 3; i++) P(x + i, y - 33, SN[0]); for (let i = 0; i < 7; i++) { P(x - 5 - i, y - 17 - (i >> 1), X('#6f4650')); P(x + 5 + i, y - 16 - (i >> 1), X('#6f4650')); } P(x - 11, y - 21, X('#6f4650')); P(x + 11, y - 21, X('#6f4650'));
      }
      function lampPost(x, y, t) {
        const lit = G.news > 0, a = lit ? 1.15 + .25 * Math.sin(t * 2.2) : .82 + .06 * Math.sin(t * 6) * Math.sin(t * 2.3); for (let j = 0; j < 33; j++) { P(x, y - j, X('#3c3a68')); P(x + 1, y - j, X('#27264c')); } for (let i = -2; i <= 3; i++) P(x + i, y, X('#27264c')); for (let i = 0; i < 9; i++) P(x - i, y - 33, X('#3c3a68')); P(x - 3, y - 31, X('#3c3a68')); P(x - 2, y - 32, X('#3c3a68')); for (let i = -9; i < 3; i++) { P(x + i, y - 34, SN[0]); if (i % 4) P(x + i, y - 35, SN[1]); }
        const lx = x - 8, sw = Math.round(Math.sin(t * .9) * .8); P(lx + sw, y - 32, X('#27264c')); for (let j = 0; j < 9; j++) for (let i = -3; i <= 3; i++) { if ((j === 0 || j === 8) && Math.abs(i) > 2) continue; P(lx + sw + i, y - 31 + j, j === 0 || j === 8 || Math.abs(i) === 3 ? X('#27264c') : Math.abs(i) < 2 && j > 2 && j < 7 ? C.white : WARM); } for (let i = -2; i <= 2; i++) P(lx + sw + i, y - 32, SN[0]);
        glow(lx + sw, y - 27, lit ? 34 : 27, WARM, .55 * a, 6);
      }
      function tea(x, y, t) { for (let j = 0; j < 8; j++) for (let i = -7; i <= 7; i++) if (j > 0 || Math.abs(i) < 7) P(x + i, y - j, j > 5 ? SN[j === 7 ? 0 : 1] : (i + 20) % 5 === 0 ? X('#4d3044') : X('#7d5563')); for (let i = -5; i <= 1; i++) { P(x + i, y - 9, X('#fff3d6')); P(x + i, y - 8, X(i === -2 ? '#c9a583' : '#e9d3b0')); } P(x - 5, y - 10, X('#fff3d6')); P(x + 1, y - 10, X('#fff3d6')); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) P(x + 3 + i, y - 8 - j, X(j === 3 ? '#8a5a4f' : i === 0 ? '#ffb3c6' : '#ee7d92')); P(x + 7, y - 9, X('#ee7d92')); P(x + 7, y - 10, X('#ee7d92')); for (let k = 0; k < 7; k++) B(x + 4 + Math.sin(t * 1.5 + k * .7) * 1.4, y - 13 - k, SN[0], .5 - k * .07); }

      // ---------- the lake ----------
      function water(t, mx) {
        const buf = G.buf, [ox, oy] = G.off, D0 = shore - hz; let w0 = null;
        // Plates of ice drift on the open part and rock a little as the swell passes under them.
        for (let i = 0; i < 11; i++) { const d = .16 + .72 * h2(i, 31), y = Math.round(hz + D0 * d + Math.sin(t * .8 + i * 2) * d * 1.1), w = Math.round(5 + d * 26 * (.6 + h2(i, 32))), hh = 1 + d * 4.2, x = (h2(i, 33) * (W + 80) + t * (.25 + d * .5)) % (W + 80) - 40; if (d > .6 && Math.abs(x - spots.dock.x) < 46 + w) continue; for (let j = Math.floor(-hh); j <= hh + 1; j++) for (let k = -w; k <= w; k++) { const e = (k / w) ** 2 + (j / hh) ** 2 + noise(k * .24 + i * 9, j * .5) * .5; if (e < 1) P(x + k, y + j, j < -hh * .3 ? SN[1] : noise(k * .3 + i, j + 3) > .6 ? SN[1] : SN[2]); else if (e < 1.35 && j > 0) P(x + k, y + j, X('#5f8fbe')); } }
        // Near the bank it is frozen solid, clear enough to hold a little of the sky.
        for (let y = Math.max(hz, shore - 48 + oy); y < H; y++) for (let x = 0; x < W; x++) { const back = line[x] - y; if (back < 0) continue; const wx = x - ox, wy = y - oy, reach = shelf[clamp(wx, 0, W - 1)]; if (back > reach) { if (back < reach + 1.5) buf[y * W + x] = mix(buf[y * W + x], X('#0f2750'), .28); continue; } const i = y * W + x, crack = Math.abs(noise(wx * .07, wy * .19) - .5) < .012 || Math.abs(noise(wx * .045 + 9, wy * .12 + 4) - .47) < .009, dust = fbm(wx * .05 + 3, wy * .16); let c = mix(buf[i], back > reach - 1.5 ? SN[0] : X('#8fb8de'), back > reach - 1.5 ? (noise(wx * .19, 2) > .36 ? .8 : .45) : .5); if (dust > .56) c = mix(c, SN[1], dust > .62 ? .75 : .42); if (crack) c = mix(c, SN[0], .55); const o = Math.abs(x - mx) / (G.R * 1.2); if (o < 1 && bay(x, y) > .35 + o * .5) c = mix(c, C.white, .35 * (1 - o)); buf[i] = c; }
      }
      let shelf = null;

      // ---------- the bank ----------
      // The lie of the snow never changes, so each spot is shaded once: its colour, the lamplight on it, and whether it glitters.
      let snowC, snowK, snowG, edge = null; const spare = { c: 0, k: 0 };
      function drift(wx, wy, n) {
        const lx = spots.lamp - 8, ly = H - 14, cx = W - 106, cy = spots.cabin, top = shore + me.shoreAt(wx), v = (wy - top) / (H - top), roll = fbm(wx * .016 + 2, wy * .05) - .5, crest = Math.sin((wy + 10 * Math.sin(wx * .021 + 1) + roll * 26) * .34), s = .2 + v * .42 + roll * .75 + (crest > .82 ? -.2 : crest < -.7 ? .12 : 0) + ss(W * .62, W * .2, wx) * .08;
        let k = 0; const d = Math.hypot(wx - lx, (wy - ly) * 2.1); if (d < 58) k = (1 - d / 58) * .82; const w1 = wy - cy, sp = w1 * .7 + 7; if (w1 > 0 && w1 < 34) for (const px of [44, 63]) { const q = Math.abs(wx - (cx + px + w1 * .18)); if (q < sp) k = Math.max(k, (1 - w1 / 34) * .85 * (q > sp - 2 ? .5 : 1)); }
        const c = SN[clamp(Math.floor(s * 6 + bay(wx, wy)), 0, 6)], g = h2(wx, wy); if (n < 0) { spare.c = c; spare.k = k; } else { snowC[n] = c; snowK[n] = k; snowG[n] = g > .9965 ? g * 9e3 : 0; }
      }
      function ground(t, dt, mx) {
        const buf = G.buf, wet = G.wet, [ox, oy] = G.off, cx = W - 106, cy = spots.cabin, fl = .9 + .08 * Math.sin(t * 5.3) * Math.sin(t * 2.1);
        for (let y = Math.max(hz, shore - 44 + oy); y < H; y++) for (let x = 0; x < W; x++) {
          const a = y - line[x]; if (a < 1) continue; const wx = Math.round(x - ox), wy = Math.round(y - oy), n = wx >= 0 && wx < W && wy >= hz && wy < H ? (wy - hz) * W + wx : -1; if (n < 0 || !snowC[n]) drift(wx, wy, n);
          let c = n < 0 ? spare.c : snowC[n], k = n < 0 ? spare.k : snowK[n]; const g = n < 0 ? 0 : snowG[n];
          if (a < 2.2) c = SN[0]; else if (a < 4 && noise(wx * .3, 5) > .45) c = SN[3]; if (g) c = Math.sin(t * 1.6 + g) > .5 ? C.white : SN[1];
          if (k > 0) { k = Math.floor(k * fl * 6 + bay(wx, wy) * .95) / 6; if (k > 0) c = mix(c, X('#ffc48c'), k * .62); }
          buf[y * W + x] = c;
        }
        // Little footprints between the dock, the door and the lamp, softened by new snow.
        for (const [a, b, bow] of paths) for (let i = 0; i < 1; i += 1 / Math.max(4, Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)) { const n = Math.round(i * 99), x = a[0] + (b[0] - a[0]) * i + Math.sin(i * Math.PI) * bow, y = a[1] + (b[1] - a[1]) * i, s = n % 2 ? 1.4 : -1.4; P(x + s, y + s * .6, SN[5]); P(x + s + 1, y + s * .6, SN[5]); P(x + s, y + s * .6 + 1, SN[4]); P(x + s + 1, y + s * .6 - 1, SN[1]); }
        for (const [x, y, h, s] of behind) pine(x, y, h, s, t, 1); smoke(cx + 57, cy - 67, t, dt); cabin(cx, cy, t); for (const [x, y, h, s] of beside) pine(x, y, h, s, t);
        prints = prints.filter(p => { p.t += dt; const q = 1 - p.t / 24; if (q <= 0) return false; B(p.x, p.y, SN[6], .95 * q); B(p.x + 1, p.y, SN[5], .9 * q); B(p.x, p.y - 1, SN[5], .6 * q); if (p.s) B(p.x + 2, p.y - 1, SN[5], .6 * q); return true; });
        G.dock(spots.dock, { snow: true, wood: ['#a98a9c', '#86677f', '#6b4f6b', '#47344f'] }); G.sign(spots.sign[0], spots.sign[1] + 17, { snow: true, wood: ['#a98a9c', '#86677f', '#6b4f6b', '#47344f'] }); if (has('tea')) tea(spots.lamp + 13, H - 13, t); if (has('snowman')) snowman(W - 22, H - 5, t); lampPost(spots.lamp, H - 15, t);
      }
      let paths = [], behind = [], beside = [];

      // ---------- weather ----------
      // Three depths of snow. The first flakes to appear are always the same few, so on a journey it begins quietly.
      function air(t, dt, a) {
        const kind = me.look?.air, n = Math.round((kind === 'heavy' ? 330 : kind === 'still' ? 0 : 170) * W / 480 * Math.pow(a, 2.2) + (a > .06 && kind !== 'still' ? 2 : 0)), gust = Math.sin(t * .13) * .6 + Math.sin(t * .31 + 2) * .4; if (!G.still || !flakes.length) while (flakes.length < 340 * W / 480) { const i = flakes.length; flakes.push({ x: h2(i, 51) * W, y: h2(i, 52) * H, z: h2(i, 53) < .55 ? 0 : h2(i, 53) < .88 ? 1 : 2, o: h2(i, 54) * 6.28, v: .75 + h2(i, 55) * .5 }); }
        for (let i = 0; i < n && i < flakes.length; i++) { const f = flakes[i], z = f.z; f.y += dt * f.v * [7, 12, 19][z]; f.x += dt * ([2.5, 5, 9][z] * gust + Math.sin(t * .9 + f.o) * [2, 4, 6][z]) - G.scrollStep * [.12, .4, .9][z]; if (f.y > H) { f.y = -3; f.x = Math.random() * W; } f.x = (f.x % W + W) % W; if (z === 0) B(f.x, f.y, SN[2], .62); else if (z === 1) { B(f.x, f.y, SN[0], .95); B(f.x + 1, f.y, SN[1], .4); } else { B(f.x, f.y, C.white, 1); B(f.x + 1, f.y, SN[0], .9); B(f.x, f.y + 1, SN[0], .9); B(f.x + 1, f.y + 1, SN[1], .7); if (i % 3 === 0) { B(f.x - 1, f.y, SN[1], .4); B(f.x, f.y - 1, SN[1], .4); } } }
      }

      // ---------- the cat in its scarf ----------
      const seat = () => [spots.cat[0] - 6, spots.cat[1]], leave = (x, y, s) => prints.push({ x: Math.round(x), y: Math.round(y), t: 0, s });
      function stride(o, x1, v, dt, t) { const d = x1 - o.x; if (Math.abs(d) < 1) return true; o.flip = d > 0; const step = Math.sign(d) * Math.min(Math.abs(d), v * dt); o.x += step; o.y = o.y0 + Math.sin(o.x * .05) * 1.6; o.gait = (o.gait || 0) + Math.abs(step) * .32; o.last = (o.last || 0) + Math.abs(step); if (o.last > 4.5) { o.last = 0; o.side = !o.side; leave(o.x - Math.sign(d) * 4, o.y + (o.side ? 0 : 1), o.side); } G.cat.walk(o.x, o.y, o.gait, o.flip, { scarf: true, cap }); return false; }
      function cat(t, dt, m) {
        const [x, y] = seat(), falling = me.look?.air !== 'still'; if (falling && !m.still) cap = Math.min(3, cap + dt / 16); const wear = { scarf: true, cap, gift: me.gift };
        if (act) { act.t += dt; const o = act; if (o.k === 'shake') { const q = o.t; G.cat.draw('side', x, y - 11, { ...wear, cap: q < .5 ? cap : 0, dx: q > .35 && q < 1.25 ? (Math.floor(q * 15) % 2 ? 1 : -1) : 0 }); G.cat.tail(x + 6, y, t, false); if (q > .4 && !o.off) { o.off = true; for (let i = 0; i < 12; i++) G.fx.push({ k: 'drop', x: x + 3, y: y - 11, vx: (Math.random() - .5) * 40, vy: -14 - Math.random() * 16, t: .1 }); cap = 0; } if (q > 2) { act = null; rest = 30 + Math.random() * 40; } return; }
          if (o.k === 'stroll') { if (o.leg === 0) { if (stride(o, o.to, 15, dt, t)) { o.leg = 1; o.wait = 3.5; } } else if (o.leg === 1) { o.wait -= dt; G.cat.draw(o.wait > 1.7 ? 'up' : 'side', Math.round(o.x) - 6, Math.round(o.y) - 11, { ...wear }); G.cat.tail(o.x, o.y, t, false); if (o.wait < 0) o.leg = 2; } else if (stride(o, x + 6, 15, dt, t)) { act = null; rest = 45 + Math.random() * 60; } return; } }
        if (!m.still && !m.nap && !m.meteor && m.purr <= 0) { rest -= dt; if (rest < 0) act = cap > 1.4 && seen++ % 3 !== 2 ? { k: 'shake', t: 0 } : { k: 'stroll', t: 0, leg: 0, x: x + 6, y, y0: y, to: x - 34 - Math.random() * 26 }; }
        G.cat.idle(x, y, t, m, wear);
      }

      const me = {
        surf: .22, glass: .75, snow: true, beaconName: 'The lantern', get spots() { return spots; },
        size() {
          W = G.W; H = G.H; hz = G.hz; shore = G.shore; const dx = Math.max(40, W - 216), cy = shore - 12; prints = []; puffs = []; act = null; flakes = []; tick = -1; own = null; edge = null; edge = Float32Array.from({ length: W }, (_, x) => me.shoreAt(x)); snowC = new Uint32Array(W * (H - hz)); snowK = new Float32Array(snowC.length); snowG = new Float32Array(snowC.length);
          spots = { dock: { x: dx, y: shore - 19, y0: H - 7, y1: shore - 13 }, sign: [dx + 14, H - 25, 18, 17], cat: [W - 146, H - 12], hop: false, lamp: W - 118, cabin: cy, beacon: [W - 134, H - 52, 19, 34], bottles: [Math.max(80, W * .2), Math.max(110, dx - 34)], basket: W - 74, chest: W - 74, chest2: W - 95, scope: Math.max(62, W * .16) | 0 };
          peaks = [range(W + 60, Math.round(hz * .42), 3, hz * .4, 58, ['#9dbde6', '#5c81ba', '#486ca6', '#31528b', '#5e8abd'].map(hex)), range(W + 60, Math.round(hz * .2), 17, hz * .17, 34, ['#7fa3d3', '#46699f', '#33568d', '#234375', '#4a78ad'].map(hex))];
          const n = W; bank = G.paint(n, 14, () => { for (let x = 0; x < n; x++) { const q = Math.round(2 + noise(x * .05, 8) * 3.4); for (let j = 0; j < q; j++) P(x, 13 - j, j === q - 1 ? SN[2] : X('#4f78ad')); const tr = h2(x, 88) > .72 ? 2 + Math.round(h2(x, 89) * 6 * noise(x * .07, 2)) : 0; for (let j = 0; j < tr; j++) for (let i = -(tr - j >> 2); i <= tr - j >> 2; i++) P(x + i, 13 - q - j, j === tr - 1 ? SN[3] : X('#1c4068')); } });
          paths = [[[dx + 6, H - 14], [W - 88, cy + 8], 8], [[dx + 16, H - 9], [W - 128, H - 8], 5]]; behind = [[W - 119, cy + 1, 62, 3], [W - 99, cy - 4, 80, 5], [W - 12, cy - 2, 88, 8], [W - 34, cy - 6, 70, 12], [W + 8, cy + 2, 76, 21]]; beside = [[W - 1, cy + 14, 66, 15], [12, H - 10, 92, 31], [36, H - 18, 64, 34], [-6, H - 2, 78, 37]].filter(p => p[0] > W * .5 || W > 330);
          shelf = Float32Array.from({ length: W }, (_, x) => 4 + 9 * noise(x * .045, 6) + 5 * noise(x * .17, 12) + 2 * Math.round(noise(x * .34, 3) * 2) + 9 * ss(dx + 10, W - 120, x) + 8 * ss(90, 10, x) - 6 * Math.exp(-(((x - dx) / 34) ** 2)));
        },
        shoreAt: x => edge && x >= 0 && x < W && x === (x | 0) ? edge[x] : 2 * Math.sin(x / W * 5 + 1) - 26 * ss(W - 232, W - 96, x) - 9 * ss(96, 0, x) + 2.4 * (noise(x * .06, 21) - .5) + 1.5 * (noise(x * .19, 22) - .5),
        back, land(t) { const [ox] = G.off; stamp(peaks[0], -30, hz - peaks[0].h + 1); stamp(peaks[1], -30, hz - peaks[1].h + 1); stamp(bank, 0, hz - 13); }, water, ground, air, cat,
        print: leave, catBox: () => act?.k === 'stroll' ? [act.x - 9, act.y - 14, 18, 17] : [spots.cat[0] - 8, spots.cat[1] - 17, 20, 20], enter() { cap = 0; rest = 14; act = null; },
        isle: () => G.paint(190, 118, () => {
          const base = 114, hill = x => { const u = (x - 95) / 94; return Math.abs(u) > 1 ? 0 : 3 + 17 * Math.pow(1 - u * u, .9) + noise(x * .12, 3) * 3; }; for (const [x, h, s] of [[40, 62, 3], [58, 78, 6], [152, 70, 9], [168, 54, 11], [28, 44, 14]]) pine(x, base - hill(x) + 4, h, s, 0, 1);
          for (let x = 2; x < 188; x++) { const q = Math.round(hill(x)); for (let j = 0; j < q; j++) P(x, base - j, j === q - 1 ? SN[0] : SN[clamp(Math.floor(1.4 + (1 - j / q) * 3.2 + noise(x * .08, j * .3) * 1.6 + bay(x, j) * .8), 1, 6)]); if (x % 3) P(x, base + 1, X('#8fb8de')); } cabin(66, Math.round(base - hill(100) + 7), 0, false); pine(150, base - 8, 46, 22); pine(52, base - 6, 38, 25);
          for (let i = 0; i < 20; i++) { P(16 + i, base - 3, SN[1]); P(16 + i, base - 2, X('#6b4f6b')); if (i % 6 === 1) P(16 + i, base - 1, X('#47344f')); }
        }), lights: [[110, 87, 11, '#ffc987'], [129, 87, 11, '#ffc987'], [82, 87, 8, '#ffc987'], [82, 66, 7, '#ffc987']], center: 104, chimney: [123, 36],
      };
      return me;
    },
  };
})();
// The same island on the map, seen from a gull's height.
window.MT.env.snow.mini = G => {
  const { P, hex, noise, h2, bay } = G, X = {}, c = k => X[k] || (X[k] = hex(k)), W = 90, H = 68, cx = 45, cy = 48;
  const ring = (x, y, rx, ry, w = .16) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(Math.cos(a) * 2.4 + 9, Math.sin(a) * 2.4 + 9) - .5) * w * 2; };
  const pine = (x, y, h) => { for (let j = 0; j < 2; j++) P(x, y - j, c('#4a3548')); for (let j = 0; j < h; j++) { const w = Math.max(0, (h - j) * .3 + ((h - j) % 4 < 2 ? .9 : -.3)); for (let i = -Math.round(w); i <= Math.round(w); i++) P(x + i, y - 2 - j, c((h - j) % 4 === 3 || (i < 0 && (h - j) % 4 === 2) ? '#eef5ff' : i < 0 ? '#3d7396' : '#275173')); } P(x, y - 2 - h, c('#ffffff')); };
  const s = G.paint(W, H, () => {
    for (let y = 24; y < H; y++) for (let x = 0; x < W; x++) { const d = ring(x, y, 38, 15); if (d < 1) { const l = noise(x * .12, y * .3) + (y - cy) * .02; P(x, y, c(d > .92 ? '#ffffff' : l > .62 ? '#b9d1f0' : l > .42 ? '#d3e3f8' : '#ecf4ff')); } else if (d < 1.09 && y > cy) P(x, y, c('#7fa3d3')); }
    for (let y = 47; y < 58; y++) for (let x = 14; x < 42; x++) { const d = Math.hypot((x - 28) / 13, (y - 52) / 4.4) + (noise(x * .3, y * .6) - .5) * .3; if (d < 1) P(x, y, c(d > .84 ? '#f6faff' : (x + y * 2) % 9 === 0 ? '#c9e4f8' : noise(x * .3, y) > .6 ? '#8fc0e0' : '#6fa3cf')); }
    pine(20, 43, 13); pine(27, 39, 17); pine(35, 41, 12); pine(74, 44, 16); pine(80, 49, 11);
    for (let j = 0; j < 9; j++) for (let i = 0; i < 24; i++) P(44 + i, 48 - j, c(i < 9 ? (j % 3 === 2 ? '#6f4650' : '#a6766d') : j % 3 === 2 ? '#5d3a48' : '#8c5c5c')); for (let j = 0; j < 6; j++) for (let i = j; i < 9 - j + .5; i++) P(44 + i, 39 - j, c('#a6766d')); for (let j = 0; j < 7; j++) for (let i = 0; i < 17 - j * .4; i++) P(53 - j * .62 + i, 40 - j, c(j === 6 ? '#ffffff' : h2(i, j) > .8 ? '#c3d8f3' : '#e6f0ff')); for (let k = 0; k <= 6; k++) { P(48 - k, 33 + k, c('#ffffff')); P(49 + k, 33 + k, c('#ffffff')); P(48 - k, 34 + k, c('#c3d8f3')); P(49 + k, 34 + k, c('#c3d8f3')); } for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) P(61 + i, 34 - j, c(j === 6 ? '#ffffff' : i < 2 ? '#9aa0c4' : '#7278a0'));
    for (const x of [55, 61]) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) P(x + i, 45 - j, c(j ? '#ffe0a0' : '#ffb765')); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) P(47 + i, 48 - j, c(j === 3 && i < 2 ? '#ffd28c' : '#5f3d58')); P(48, 38, c('#ffe0a0')); P(48, 37, c('#ffe0a0')); for (let j = 1; j < 5; j++) for (let i = 0; i < 14 + j; i++) if (bay(i, j) > .2 + j * .17) P(54 + i, 48 + j, c('#ffe2bd'));
    for (let j = 0; j < 7; j++) P(41, 56 - j, c('#3c3a68')); P(41, 48, c('#ffe0a0')); P(41, 49, c('#ffc987')); P(41, 47, c('#ffffff')); for (const [y, r] of [[56, 2], [52, 1]]) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) P(70 + i, y + j, c(i + j < 0 ? '#ffffff' : '#a9c4ea')); P(69, 50, c('#5b4f8f')); P(70, 50, c('#5b4f8f')); P(71, 50, c('#5b4f8f')); P(70, 49, c('#5b4f8f'));
    for (let j = 0; j < 8; j++) for (let i = -2; i <= 2; i++) P(47 - j * .5 + i, 59 + j, c(Math.abs(i) === 2 ? '#f1f7ff' : j % 3 === 2 ? '#47344f' : '#a98a9c'));
  });
  return { s, cx, cy, rx: 38, ry: 15, lights: [[56, 44, 6], [62, 44, 6], [41, 48, 5]], beam: [41, 48], dock: [38, 70], chimney: [62, 27], shoal: ['#b5dcf2', '#7db0dc', '#5585c0'], foam: '#ffffff', snow: true };
};
