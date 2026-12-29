// The sea engine: sky, water, stars, boats and journeys, painted pixel by pixel into a small framebuffer and scaled up
// without smoothing. What makes one island different from another lives in its own file (isle-*.js, with shared brushes in isle-kit.js).
(() => {
  const MT = window.MT, tide = MT.tide;
  const hex = s => { const n = parseInt(s.slice(1), 16); return (0xff000000 | (n & 255) << 16 | (n & 0xff00) | n >> 16) >>> 0; };
  const mix = (a, b, t) => { const u = 1 - t; return (0xff000000 | ((a >> 16 & 255) * u + (b >> 16 & 255) * t) << 16 | ((a >> 8 & 255) * u + (b >> 8 & 255) * t) << 8 | ((a & 255) * u + (b & 255) * t)) >>> 0; };
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
  const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h2(i, j) * (1 - u) + h2(i + 1, j) * u) * (1 - v) + (h2(i, j + 1) * (1 - u) + h2(i + 1, j + 1) * u) * v; };
  const fbm = (x, y) => noise(x, y) * .53 + noise(x * 2.1 + 7, y * 2.1) * .27 + noise(x * 4.3, y * 4.3 + 3) * .2;
  const strHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const MOON = ['#fbfdff', '#e6effe', '#c9d9f8', '#a5bbea', '#7f97d6'].map(hex), DARK = [hex('#343f8c'), hex('#2b357c')];
  const C = Object.fromEntries(Object.entries({ halo: '#9db4ff', foam: '#f2f8ff', foam2: '#bfd6f8', crest: '#8fb0ea', crest2: '#6385d2', trough: '#1a2460', sand: '#4a468f', sand2: '#403c82', sand3: '#363375', speck: '#6a63ad', wet: '#2b3476', wet2: '#323f88', land: '#262b6b', land2: '#1e2259', landRim: '#5a59b3', warm: '#ffd9a0', warm2: '#ffb978', white: '#ffffff', cloudA: '#d3c4f7', cloudB: '#9184d2', cloudC: '#6963bb', cloudD: '#4f54a6', cat: '#15173f', cat2: '#1f2358', rim: '#a9b8f7', log: '#6b4f93', log2: '#a07fc0', log3: '#49366f' }).map(([k, v]) => [k, hex(v)]));
  const BGSTAR = ['#ffffff', '#dfe8ff', '#c7b8f7', '#e8c8f7', '#a9c0ff'].map(hex);
  MT.TINTS = ['#8fc2ff', '#c3a2ff', '#f2a8dc', '#86e0e6', '#aab4ff', '#ffd9a0'];
  const TINT = MT.TINTS.map(hex);
  MT.LAMPS = { '': { name: 'Honey', c: '#ffd9a0' }, rose: { name: 'Rose', c: '#ffb3c6' }, mint: { name: 'Mint', c: '#a6f3d6' }, sky: { name: 'Moonlight', c: '#bcd8ff' }, lilac: { name: 'Lilac', c: '#d9b8ff' } };

  const BP = { l: C.warm, m: hex('#4b3c86'), w: hex('#eef3ff'), s: hex('#a9b4ea'), b: hex('#7d63b8'), c: hex('#4a3a86') };
  const HEART = '.#.#.|#####|#####|.###.|..#..'.split('|'), SKIFF = 'bbbbbbbbbbbbbbbbbbbb|.cccccccccccccccccc.|..cccccccccccccccc..'.split('|');

  let OX = 0, OY = 0, bw = 0, bh = 0, mute = false, painting = false, look = { env: 'cove' }, V = null, pal = null, vis = 1, scroll = 0, fade = null, size = 0;
  let cv, cx, img, buf, W = 0, H = 0, S = 3, hz = 0, shore = 0, stars = [], clouds = [], wet, moonSpr, R = 28, R0 = 28, landed = 0, last = 0, T = 0, fx = [], prompts = [], selected = null, linked = false, fleet = [], news = 0, after = null, bird = null, rest = 1, quietFor = 0, moods = 0, hover = null, nextShoot = 8, purr = 0;

  const moon = { hx: .56, hy: .36, x: 0, y: 0, drag: null, perch: null }, open = { left: 0 };
  const P = (x, y, c) => { x = (x | 0) + OX; y = (y | 0) + OY; if (!mute && x >= 0 && y >= 0 && x < bw && y < bh) buf[y * bw + x] = c; };
  const B = (x, y, c, a) => { x = (x | 0) + OX; y = (y | 0) + OY; if (!mute && a > 0 && x >= 0 && y >= 0 && x < bw && y < bh) { const i = y * bw + x; if (painting && !buf[i]) { if (a > .6) buf[i] = c; return; } buf[i] = mix(buf[i], c, a > 1 ? 1 : a); } };
  const D = (x, y, c, a, lv = 5) => B(x, y, c, Math.floor(a * lv + bay(x | 0, y | 0)) / lv); // dithered glow
  const glow = (x, y, r, c, a, lv = 5) => { x = Math.round(x); y = Math.round(y); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.sqrt(i * i + j * j); if (d < r) D(x + i, y + j, c, a * (1 - d / r), lv); } };
  const spr = (rows, x, y, f) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { const c = f(r[i], i, j); if (c) P(x + i, y + j, c); } });
  const ramp = (r, v, x, y, soft = 2) => { const f = clamp(v, 0, 1) * (r.length - 1), i = Math.floor(f), k = clamp((f - i - .5) * soft + .5, 0, 1); return r[Math.min(r.length - 1, i + (k > bay(x, y) ? 1 : 0))]; };
  // Paints something once onto its own small sheet, so a detailed drawing can be reused, shrunk or slid without drawing it again.
  function paint(w, h, f) { const was = [buf, bw, bh, OX, OY, mute, painting]; buf = new Uint32Array(w * h); bw = w; bh = h; OX = OY = 0; mute = false; painting = true; f(); const px = buf; [buf, bw, bh, OX, OY, mute, painting] = was; return { w, h, px }; }
  // Draws straight onto someone else's sheet, such as the map.
  function into(px, w, h, f) { const was = [buf, bw, bh, OX, OY, mute, painting]; buf = px; bw = w; bh = h; OX = OY = 0; mute = painting = false; try { f(); } finally { [buf, bw, bh, OX, OY, mute, painting] = was; } }
  const stamp = (s, x, y, flip) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) { const c = s.px[j * s.w + (flip ? s.w - 1 - i : i)]; if (c) P(x + i, y + j, c); } };
  // The same sheet seen from far away: every pixel is the average of the ones it covers, so it stays on the grid.
  function small(s, k) {
    k = Math.max(4 / s.w, Math.round(k * 48) / 48); const key = 'k' + k; if (s[key]) return s[key]; if (k >= .999) return s[key] = s; const w = Math.max(3, Math.round(s.w * k)), h = Math.max(2, Math.round(s.h * k)), px = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, g = 0, b = 0, n = 0, all = 0; const x1 = Math.max(Math.ceil((x + 1) / k), Math.floor(x / k) + 1), y1 = Math.max(Math.ceil((y + 1) / k), Math.floor(y / k) + 1); for (let j = Math.floor(y / k); j < y1 && j < s.h; j++) for (let i = Math.floor(x / k); i < x1 && i < s.w; i++) { all++; const c = s.px[j * s.w + i]; if (c) { r += c & 255; g += c >> 8 & 255; b += c >> 16 & 255; n++; } } if (n > all * .42) px[y * w + x] = (0xff000000 | (b / n) << 16 | (g / n) << 8 | r / n) >>> 0; }
    return s[key] = { w, h, px };
  }

  // Tonight's real moon. 0 is new, 0.5 is full.
  const phase = () => { const p = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1; return p < 0 ? p + 1 : p; };
  const phaseName = p => ['new moon', 'waxing crescent', 'first quarter', 'waxing gibbous', 'full moon', 'waning gibbous', 'last quarter', 'waning crescent'][Math.floor(p * 8 + .5) % 8];
  function paintMoon() {
    const p = phase(), n = R * 2 + 1, k = Math.cos(p * Math.PI * 2); moonSpr = new Uint32Array(n * n); tide.light = .35 + .65 * (1 - k) / 2;
    const craters = [[-.42, -.3, .24], [.12, -.5, .15], [.38, -.12, .27], [-.12, .1, .13], [-.5, .3, .15], [.1, .48, .22], [.52, .42, .12], [-.2, -.68, .09], [-.2, .62, .09], [.66, -.42, .09]];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const d2 = i * i + j * j; if (d2 > (R + .3) * (R + .3)) continue;
      const x = i / R, y = j / R, w = Math.sqrt(Math.max(0, 1 - y * y)), edge = p < .5 ? x - w * k : -w * k - x; // how far inside the lit side
      const X = i + R, Y = j + R; if (edge * 5 < bay(X, Y) - .5) { moonSpr[Y * n + X] = DARK[fbm(x * 3 + 9, y * 3 + 4) > .5 ? 0 : 1]; continue; }
      let s = .1 + .75 * Math.max(0, (x + y) * .32 + Math.sqrt(d2) / R * .32 - .12) + (fbm(x * 2.4 + 5, y * 2.4 + 2) > .56 ? .24 : 0);
      for (const [a, b, r] of craters) { const q = Math.hypot(x - a, y - b) / r; if (q < 1) s += q > .72 && (x - a) + (y - b) < 0 ? .34 : .2; else if (q < 1.22 && (x - a) + (y - b) > 0) s -= .16; }
      if (edge < .25) s += (.25 - edge) * 1.2;
      moonSpr[Y * n + X] = ramp(MOON, s, X, Y, 3);
    }
  }
  // ---------- palettes ----------
  // An island's colours, with the sky the person chose for it laid over them.
  const pals = new Map(), tone = (c, t, v) => t ? mix(c, hex(v < .5 ? t[0] : t[2]), v < .5 ? t[1] * (1 - v) : t[3] * v) : c;
  function palOf(o) {
    const E = MT.env[o.env] || MT.env.cove, key = `${o.env}/${o.sky || ''}`; if (pals.has(key)) return pals.get(key); const p = E.pal, t = E.skies?.[o.sky]?.tint, hx = l => l.map(hex);
    const out = { key, sky: hx(p.sky).map((c, i, a) => tone(c, t, i / (a.length - 1))), neb: hx(p.neb).map(c => tone(c, t, .6)), sea: hx(p.sea).map((c, i, a) => tone(c, t, 1 - i / a.length * .8)), cloud: hx(p.cloud), tones: hx([p.halo, p.crest, p.crest2, p.trough]), nebula: p.nebula ?? 1, stars: p.stars ?? 1, haze: p.haze ?? 1, moon: p.moon ?? 1 }; pals.set(key, out); return out;
  }
  const join = (a, b, k) => k <= 0 ? a : k >= 1 ? b : { sky: a.sky.map((c, i) => mix(c, b.sky[i], k)), sea: a.sea.map((c, i) => mix(c, b.sea[i], k)), cloud: a.cloud.map((c, i) => mix(c, b.cloud[i], k)), tones: a.tones.map((c, i) => mix(c, b.tones[i], k)), stars: a.stars + (b.stars - a.stars) * k, haze: a.haze + (b.haze - a.haze) * k, moon: a.moon + (b.moon - a.moon) * k };
  const skies = new Map(); let between = { px: null, key: '' };
  function skyOf(p) {
    if (skies.has(p.key)) return skies.get(p.key); if (skies.size > 3) skies.delete(skies.keys().next().value);
    const sky = new Uint32Array(W * hz), ux = W / 420, band = x => hz * (1.02 - .98 * (x / W)) - 8 * Math.sin(x / W * 5);
    for (let y = 0; y < hz; y++) for (let x = 0; x < W; x++) {
      const v = Math.pow(y / hz, 1.25); let c = ramp(p.sky, v, x, y);
      const q = (y - band(x)) / (hz * .36), n = fbm(x / (44 * ux), y / (26 * ux)) * Math.exp(-q * q) * 1.35, lvl = Math.floor((n - .26) * 7.4 + (bay(x, y) - .5) * .8);
      if (lvl >= 0) c = mix(c, p.neb[Math.min(4, lvl)], (.34 + .07 * lvl) * p.nebula);
      sky[y * W + x] = c;
    }
    skies.set(p.key, sky); return sky;
  }
  // On the way between two islands, one sky turns into the other a little at a time.
  function skyBetween(a, b, k) {
    k = Math.round(k * 40) / 40; if (k <= 0) return skyOf(a); if (k >= 1) return skyOf(b); const key = a.key + b.key + k + size; if (between.key === key) return between.px;
    const A = skyOf(a), Z = skyOf(b), px = between.px?.length === A.length ? between.px : new Uint32Array(A.length); for (let i = 0; i < A.length; i++) px[i] = A[i] === Z[i] ? A[i] : mix(A[i], Z[i], k); between = { px, key }; return px;
  }
  function paintStars() {
    stars = []; const band = x => hz * (1.02 - .98 * (x / W)) - 8 * Math.sin(x / W * 5), total = W * hz / 150;
    for (let i = 0; i < total; i++) {
      const x = Math.floor(h2(i, 1) * W), y = Math.floor(Math.pow(h2(i, 2), 1.15) * hz * .96), q = (y - band(x)) / (hz * .3), near = Math.exp(-q * q);
      if (h2(i, 3) > .25 + near * .75) continue; const r = h2(i, 4);
      stars.push({ x, y, k: r > .994 ? 3 : r > .95 ? 2 : r > .6 ? 1 : 0, c: BGSTAR[Math.floor(h2(i, 5) * 5)], s: .5 + h2(i, 6) * 1.8, o: h2(i, 7) * 6.28 });
    }
    clouds = []; const cn = Math.max(6, Math.round(W / 60));
    for (let i = 0; i < cn; i++) {
      const low = i % 3 !== 0, w = Math.round((low ? 46 : 30) + h2(i, 11) * 58), h = Math.round((low ? 9 : 5) + h2(i, 12) * (low ? 11 : 4)), m = new Uint8Array(w * h), puffs = [];
      for (let k = 0; k < 8; k++) { const px = w * (.1 + .8 * h2(i * 9 + k, 13)), e = 1 - Math.abs(px / w - .5) * 1.7; puffs.push([px, h - 1, Math.max(2, h * (.35 + .62 * e * h2(i * 9 + k, 14)))]); }
      for (let x = 0; x < w; x++) { let top = -1; for (let y = 0; y < h; y++) {
        const inside = y > h - 3 ? Math.abs(x / w - .5) < .5 - .06 * (h - y) * h2(y, i) - (y === h - 1 ? .09 : 0) : puffs.some(([a, b, r]) => (x - a) ** 2 / 2.3 + (y - b) ** 2 < r * r);
        if (!inside) continue; if (top < 0) top = y; const d = (y - top) / h + (bay(x, y) - .5) * .22;
        m[y * w + x] = y === top ? 1 : d < .2 ? 2 : d < .5 ? 3 : 4; } }
      clouds.push({ w, h, m, x: h2(i, 15) * (W + 120), y: Math.round(low ? hz - h - 1 - h2(i, 16) * 7 : hz * (.42 + .32 * h2(i, 16))), v: (low ? .5 : 1) * (.25 + .3 * h2(i, 17)), a: low ? .92 : .55 });
    }
  }
  // ---------- islands ----------
  // Only the island in view (and, on a journey, the one ahead) is ever set up or drawn.
  const made = new Map(); let land = null;
  function islandOf(o) { let e = made.get(o.env); if (!e) { e = (MT.env[o.env] || MT.env.cove).make(G); made.set(o.env, e); e.size_ = -1; } if (e.size_ !== size) { e.size_ = size; e.size(); } e.look = o; return e; }
  function resize() {
    S = Math.max(2, Math.round(Math.max(innerHeight / 275, innerWidth / 640))); W = Math.ceil(innerWidth / S); H = Math.ceil(innerHeight / S); size++;
    cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; img = cx.createImageData(W, H); buf = new Uint32Array(img.data.buffer); bw = W; bh = H; fade = null; skies.clear();
    hz = Math.round(H * .57); shore = Math.round(H * .875); R0 = R = Math.round(clamp(Math.min(H * .105, W * .13), 14, 44)); R = Math.round(R0 * palOf(look).moon); wet = new Float32Array(W);
    paintStars(); paintMoon(); land = islandOf(look); if (!moon.x) Object.assign(moon, home()); draw(0);
  }
  const home = () => ({ x: open.left + (W - open.left) * moon.hx, y: hz * moon.hy });
  const starAt = p => {
    const h = strHash(p.id), a = (h & 0xffff) / 65535, b = (h >>> 16) / 65535, f = strHash('f' + (p.folder || 'sky')), l = Math.min(open.left, W * .72) + 8, w = W - l - 12, k = p.folder && prompts.length < 60 ? .42 : 0;
    let x = l + w * (a * (1 - k) + (f & 0xffff) / 65535 * k), y = hz * (.06 + .74 * (b * (1 - k) + (f >>> 16) / 65535 * k)); const dx = x - moon.x, dy = y - moon.y, d = Math.hypot(dx, dy) || 1;
    if (d < R + 9) { x = moon.x + dx / d * (R + 9); y = moon.y + dy / d * (R + 9); } const roof = land?.skyline?.(x); if (roof < hz) y *= Math.max(.12, (roof - 5) / hz); return { x: clamp(Math.round(x), l - 4, W - 5), y: clamp(Math.round(y), 4, hz - 8) };
  };


  function draw(dt) {
    T += dt; const t = T, e = tide.swell, shine = .28 + .34 * e + .1 * tide.foam;
    // Moon position eases toward its perch or its home, and drives the tide.
    const goal = moon.drag || moon.perch || home(), ease = moon.drag ? .5 : 1 - Math.exp(-dt * 3.2); moon.x += (goal.x - moon.x) * ease; moon.y += (goal.y + (moon.drag ? 0 : Math.sin(t * .35) * 1.2) - moon.y) * ease;
    const src = moon.drag || home(); tide.pull = clamp(1 - (src.y - R * .8) / (hz - R * .8), 0, 1); tide.pan = clamp(src.x / W * 2 - 1, -1, 1);
    const mx = Math.round(moon.x), my = Math.round(moon.y);
    if (V) { V.step(dt); if (V?.over) V = null; }
    const v = V, a = palOf(v ? v.from : look), b = v ? palOf(v.to) : a, k = v ? v.k : 0, A = islandOf(v ? v.from : look), Z = v ? islandOf(v.to) : A, near = v ? islandOf(v.half ? v.to : v.from) : land = A; pal = join(a, b, k); vis = v ? v.vis : 1; const big = Math.round(R0 * pal.moon); if (big !== R) { R = big; paintMoon(); } if (v) scroll = v.scroll; mute = false; OX = OY = 0;
    buf.set(v ? skyBetween(a, b, k) : skyOf(a));
    for (const s of stars) {
      const b = .5 + .5 * Math.sin(t * s.s + s.o), q = pal.stars; if (s.k === 0) { B(s.x, s.y, s.c, (.22 + .2 * b) * q); continue; }
      B(s.x, s.y, s.c, (s.k === 1 ? .45 + .4 * b : .8 + .2 * b) * q);
      if (s.k > 1) { const a = (s.k === 3 ? .62 : .34) * (.35 + .65 * b); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { B(s.x + i, s.y + j, s.c, a); if (s.k === 3 && b > .55) B(s.x + i * 2, s.y + j * 2, s.c, a * .45); } }
    }
    aur.a = 0; if (v && A !== Z) { A.back?.(t, 1 - k); Z.back?.(t, k); } else near.back?.(t, 1);
    // Halo breathes with the swell.
    const hr = Math.round(R * 2.9); for (let j = -hr; j <= hr; j++) { const y = my + j; if (y < 0 || y >= hz) continue; for (let i = -hr; i <= hr; i++) { const d = Math.sqrt(i * i + j * j); if (d > hr || d < R - 1) continue; const k = 1 - (d - R) / (hr - R); D(mx + i, y, pal.tones[0], k * k * shine * (.5 + .5 * tide.light) * 1.25, 7); } }
    const n = R * 2 + 1; for (let j = 0; j < n; j++) { const y = my + j - R; if (y < 0 || y >= hz) continue; for (let i = 0; i < n; i++) { const c = moonSpr[j * n + i]; if (c) P(mx + i - R, y, c); } }
    if (vis > .02) drawPrompts(t);
    for (const c of clouds) { const span = W + 140, x0 = Math.round((((c.x + t * c.v - scroll * (c.a > .8 ? .1 : .05)) % span) + span) % span) - 120; for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) { const m = c.m[j * c.w + i]; if (m) { const lit = m === 1 && Math.abs(x0 + i - mx) < R * 2.4 ? C.foam2 : pal.cloud[m - 1]; B(x0 + i, c.y + j, lit, c.a * pal.haze); } } }
    v?.behind(t, dt); const [ox, oy] = v ? v.off : [0, 0]; if (v) { OX = v.lx; OY = v.ly; } near.land?.(t); OX = OY = 0;
    drawSea(t, mx, near, ox, oy); if (v && A !== Z) { A.ocean?.(t, 1 - k, dt); Z.ocean?.(t, k, dt); } else near.ocean?.(t, 1, dt); v?.far(t, dt);
    OX = ox; OY = oy; near.water?.(t, mx); OX = OY = 0; mute = !!v; drawFleet(t, dt); mute = false;
    const moored = near.spots.dock; if (v) { v.boat(t, dt); if (A !== Z) { A.lap?.(t, v.x, v.y, 1 - k, 1); Z.lap?.(t, v.x, v.y, k, 1); } else near.lap?.(t, v.x, v.y, 1, 1); } else { boat.draw(moored.x, moored.y + Math.round(Math.sin(t * .9) * .9 + tide.swell * 1.2 + (after?.dip || 0)), { t, dir: rest, lamp: .55 + (after ? .3 : 0), sail: 0, tilt: Math.sin(t * .8) * .018, look, snow: near.snow }); near.lap?.(t, moored.x, moored.y, 1, 1); }
    OX = ox; OY = oy; near.ground(t, dt, mx); beach.draw(t, dt, mx); if (!v) { if (after) { after.step(dt, t); if (after.over) after = null; } if (!after) { if (!beach.cat(t, dt, purr)) near.cat(t, dt, mood(dt)); else quietFor += dt; } } else v.walker(t, dt); near.over?.(t, dt); OX = OY = 0;
    v?.front(t, dt); if (v && A !== Z) { A.air?.(t, dt, 1 - k); Z.air?.(t, dt, k); } else near.air?.(t, dt, 1);
    drawFx(dt); drawBird(t, dt);
    if (fade) { fade.t += dt; const p = fade.t / fade.d; if (p >= 1) fade = null; else for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (bay(x, y) > p) buf[i] = fade.px[i]; }
    cx.putImageData(img, 0, 0);
  }
  // What every island's own cat needs to know about the evening.
  const mood = dt => { quietFor += dt; moods += dt; const meteor = fx.find(f => f.k === 'shoot' && !f.star); return { meteor, purr, nap: quietFor > 75 && purr <= 0, stretch: quietFor <= 75 && purr <= 0 && moods % 150 > 142, still }; };

  const SHOWN = 300; // beyond this, older prompts stay out of the sky until a search or folder calls them
  function drawPrompts(t) {
    for (const p of prompts) { if (!p.lit) { p.x = -99; continue; } const at = starAt(p); p.x = at.x; p.y = at.y; }
    if (selected && linked) { // the open folder or agent becomes a constellation
      const s = prompts.filter(p => p.lit && p.on).sort((a, b) => a.x - b.x || a.y - b.y).slice(0, 24);
      for (let i = 1; i < s.length; i++) { const a = s[i - 1], b = s[i], d = Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); for (let k = 5; k < d - 4; k++) if (k % 3) B(Math.round(a.x + (b.x - a.x) * k / d), Math.round(a.y + (b.y - a.y) * k / d), BGSTAR[2], .4 * vis); }
    }
    for (const p of prompts) {
      if (!p.lit || p.hide) continue; const c = p.c, h = hover === p.id, a = .5 + .5 * Math.sin(t * 1.3 + p.seed), on = p.on, lv = h ? 4 : selected ? (on ? Math.max(2, p.level) : 0) : p.level;
      if (!lv) { B(p.x, p.y, c, (selected && !on ? .22 : .38 + .2 * a) * vis); continue; }
      const r = h ? 6 : lv > 2 ? (a > .5 ? 5 : 4) : a > .6 ? 4 : 3, v = (h || lv > 2 ? 1 : .82) * vis;
      for (let k = r; k > 0; k--) { const q = v * (k > 2 ? .3 : k === 2 ? .55 : .95); B(p.x + k, p.y, c, q); B(p.x - k, p.y, c, q); B(p.x, p.y + k, c, q); B(p.x, p.y - k, c, q); }
      for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) B(p.x + i, p.y + j, c, v * .28); B(p.x, p.y, C.white, vis);
      if (h || lv > 2) { const g = h ? 7 : 6; for (let j = -g; j <= g; j++) for (let i = -g; i <= g; i++) { const d = Math.hypot(i, j); if (d < g) D(p.x + i, p.y + j, c, (h ? .4 : .2 + .1 * a) * vis * (1 - d / g), 4); } }
    }
  }
  const line = new Float32Array(8192), f0 = new Float32Array(8192), f1 = new Float32Array(8192);
  // Northern lights and anything else in the sky that should show in the water.
  const aur = { c: null, i: null, a: 0 };
  function drawSea(t, mx, near, ox, oy) {
    const p = tide.phase, k = .55 + .45 * tide.pull, A = H * .06 * k * tide.amp, D0 = shore - hz, q0 = p / 1.45, q1 = (p + 1) / 1.45, fy = q => hz + D0 * (.1 + .93 * Math.pow(q, 1.9)), open_ = V ? V.open : 0, surf = (near.surf ?? 1) * (1 - open_), [, crest, crest2, trough] = pal.tones, SEA = pal.sea, glass = near.glass || 0;
    for (let x = 0; x < W; x++) {
      line[x] = oy + shore + near.shoreAt(x - ox) + tide.reach * A * (near.surf ?? 1) * (.8 + .2 * Math.sin(x * .031 + tide.n * 1.7) + .1 * Math.sin(x * .12 + tide.n)) - 1.2 * Math.sin(t * .5);
      f0[x] = fy(q0) + (1.6 * Math.sin(x * .035 + tide.n + 1) + Math.sin(x * .09 + 2)) * q0 * 1.5; f1[x] = q1 < 1 ? fy(q1) + (1.6 * Math.sin(x * .035 + tide.n) + Math.sin(x * .09 + 2)) * q1 * 1.5 : -99;
    }
    const lim = oy ? H : Math.min(H, Math.ceil(shore + A * 1.2 + 10)), spark = tide.light * (.75 + .5 * tide.swell);
    for (let y = hz; y < lim; y++) {
      const d = (y - hz) / D0, z = 1 / (.05 + d), row = y * W, slide = scroll * (.12 + d * 1.25), sx = .02 + .035 * z * .35, ph = z * 2.1, gw = 5 + d * R * 1.6, yy = y - hz;
      for (let x = 0; x < W; x++) {
        if (y > line[x]) { if (y >= line[x] + 1) continue; }
        const u = x - W / 2 + slide, s = Math.sin(u * sx * 1.3 + ph * 3 + yy * 1.15 + t * .55) + Math.sin(u * sx * .7 - ph * 5.3 + yy * .83 + t * .42 + 1.7) + .8 * Math.sin(u * sx * 3.1 + ph * 9.7 - yy * .6 - t * .8);
        let v = Math.min(d * 6.2 * (1 - .12 * open_) + (d > .82 ? (d - .82) * 15 * (1 - open_) : 0), 9 - 2 * open_), i = Math.floor(v) + ((v % 1 - .5) * 1.7 + .5 > bay(x, y) ? 1 : 0);
        let c = SEA[clamp(i, 0, 9)];
        if (s > 1.5) c = mix(c, crest, (s > 2.05 ? .5 : .24) * (1 - glass * .6)); else if (s < -1.75) c = mix(c, trough, .4 * (1 - glass * .5));
        if (aur.a > 0) { const ay = hz - 2 - Math.round(yy * (1.15 + d * .5)); if (ay > 0) { const ax = clamp(x + Math.round(Math.sin(y * .8 + t * 1.1 + x * .05) * (1 + d * 3)), 0, W - 1), i = ay * W + ax, q = aur.i[i]; if (q > 6) c = mix(c, aur.c[i], Math.min(.62, Math.floor(q / 255 * (.95 + glass * .5) * 6 + bay(x, y)) / 6 * .8) * aur.a); } }
        if (surf > .03) for (let w = 0; w < 2; w++) { const q = w ? q1 : q0, dy = y - Math.round((w ? f1 : f0)[x]); if (q < .12 || dy < -1 || dy > 2 + 4 * q) continue; const was = c, brk = q > .82 && surf > .5 && noise(x * .22 + w * 9, t * 1.6) < (q - .8) * 4.2;
          if (dy === 0) c = brk ? C.foam : q > .4 ? crest : crest2; else if (dy === -1) c = brk ? C.foam2 : mix(c, crest, .3 * q); else c = brk && dy < 3 ? C.foam2 : mix(c, trough, (.5 - dy * .07) * q); if (surf < 1) c = mix(was, c, surf); }
        // moonlight path
        const off = Math.abs(x - mx + Math.sin(y * .9 + t * .7) * 1.6 * (1 + d)) / gw;
        if (off < 1.25) { const g = Math.sin(u * (.16 + .1 * z) + y * 2.4 + t * 1.5) + Math.sin(y * 1.9 - t * 1.9 + u * .07) + (h2(y, Math.floor(x / 4) + Math.floor(t * 3)) - .5) * .9, lim2 = .1 + d * .35 + off * 2.1 - spark * .75; if (g > lim2) c = g > lim2 + 1.15 ? MOON[0] : g > lim2 + .5 ? mix(c, MOON[2], .8) : mix(c, pal.tones[0], .5); }
        // lace left behind by the last wave
        const back = line[x] - y; if (back < 13 && tide.reach > .02 && surf > .6) { const l = noise(x * .3, y * .55 + tide.n * 7) + noise(x * .11 + 4, y * .3) * .6; if (l > 1.02 - tide.foam * .3 + back * .02) c = back < 5 ? C.foam2 : mix(c, C.foam2, .55); }
        buf[row + x] = c;
      }
    }
  }
  // A boat for every running agent. The model itself rides along, out toward the horizon and home again.
  const SAIL = [hex('#25246b'), hex('#302f80')], col = {}, hx1 = c => col[c] || (col[c] = hex(c));
  function drawFleet(t, dt) {
    const l = Math.min(open.left, W * .7), w = W - l;
    fleet = fleet.filter(b => {
      b.t += dt; const goal = b.home ? 1 : b.rest ? .74 : .1, rate = b.home ? .55 : .1; b.d += (goal - b.d) * (1 - Math.exp(-dt * rate)); if (b.home && b.d > .93) { fx.push({ k: 'burst', x: b.x, y: b.y - 12, t: 0 }); landed++; return false; }
      const reach = land.fairway?.() || [0, W], lane0 = clamp(l + w * (.2 + .5 * ((b.lane * .37) % 1)), Math.max(l + 12, reach[0]), Math.max(l + 14, reach[1])), berth = (land.spots?.dock.x ?? W) - 46, lane = lane0 > berth ? lane0 + (Math.max(l + 14, berth - (lane0 - berth) * .5) - lane0) * b.d : lane0, near = shore - 20, y = Math.round(hz + 7 + (near - hz - 7) * b.d * b.d + Math.sin(t * 1.1 + b.lane) * (.5 + b.d)), x = Math.round(lane + Math.sin(t * .13 + b.lane * 2) * 10 + (1 - b.d) * 14); b.x = x; b.y = y;
      const small = b.d < .3, hw = small ? 6 : 10; land.wake?.(b, x, y, small, t, dt); if (!land.dry)
      for (let j = 0; j < (small ? 4 : 8); j++) for (let i = -hw + 1; i < hw; i++) if ((i + j + Math.floor(t * 2)) % 3) B(x + i + Math.round(Math.sin(j * 1.3 + t * 2)), y + 3 + j, BP.c, .36 - j * .04);
      if (small) { for (let j = 0; j < 7; j++) for (let i = 0; i <= j * .8; i++) P(x + i, y - 8 + j, i > j * .5 ? BP.s : b.c); for (let j = 0; j < 8; j++) P(x - 1, y - 8 + j, BP.m); for (let i = -5; i <= 5; i++) { P(x + i, y, BP.b); if (Math.abs(i) < 5) P(x + i, y + 1, BP.c); } P(x - 1, y - 9, C.warm); }
      else { for (let j = -1; j < 17; j++) for (let i = -1; i < 17; i++) { const edge = i < 0 || j < 0 || i > 15 || j > 15; if (edge && (i < 0 || i > 15) && (j < 0 || j > 15)) continue; P(x - 8 + i, y - 18 + j, edge ? BP.s : SAIL[(i * 3 + j) % 11 ? 0 : 1]); } for (const [i, j, c] of MT.pictoPixels(b.agent, Math.floor(t * 8))) P(x - 8 + i, y - 18 + j, hx1(c)); spr(SKIFF, x - 10, y, k => k === 'b' ? (BP.b) : BP.c); for (let j = 0; j < 4; j++) P(x + 9, y - 4 + j, BP.m); P(x + 9, y - 5, C.warm); }
      land.lap?.(t, x, y, 1, small ? .25 : .42); const gx = small ? x - 1 : x + 9, gy = small ? y - 9 : y - 5; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d < 4 && d > .5) D(gx + i, gy + j, C.warm, .55 * (1 - d / 4), 4); }
      if (b.flag) { const wv = Math.floor(t * 5) % 2, fx0 = small ? x : x + 1, fy = small ? y - 12 : y - 25; for (let j = 0; j < 6; j++) P(fx0 - 1, fy + j, BP.m); for (let i = 0; i < 6; i++) for (let j = 0; j < 4 - (i > 3 ? 1 : 0); j++) P(fx0 + i, fy + j + (i > 2 ? wv : 0), hex(j === 1 ? '#fff3d6' : '#ff9ebb')); }
      if (b.rest && !b.home) for (let k = 0; k < 2; k++) { const q = (t * .3 + k * .5) % 1, zx = x + 12 + Math.round(q * 5), zy = y - 12 - Math.round(q * 10); for (const [i, j] of [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]]) B(zx + i, zy + j, C.foam2, .8 * (1 - q)); }
      if (!small && !b.rest && Math.floor(t * 6 + b.lane) % 5 === 0) B(x - 11 - Math.random() * 4, y + 2, C.foam, .7);
      return true;
    });
  }
  function drawFx(dt) {
    purr = Math.max(0, purr - dt); nextShoot -= dt; if (nextShoot < 0 && !still) { nextShoot = 18 + Math.random() * 30; const x = W * (.35 + Math.random() * .5), y = Math.random() * hz * .3; fx.push({ k: 'shoot', x, y, tx: x - 60 - Math.random() * 50, ty: y + 30 + Math.random() * 20, t: 0, d: .9 }); }
    fx = fx.filter(f => {
      f.t += dt;
      if (f.k === 'shoot') { const p = Math.min(1, f.t / f.d), q = 1 - (1 - p) * (1 - p), bend = f.arc ? Math.sin(p * Math.PI) * f.arc : 0, len = 16; for (let i = 0; i < len; i++) { const b = Math.max(0, q - i * .014), a = (1 - i / len) * (f.star ? 1 : 1 - p * .7), bb = f.arc ? Math.sin(b * Math.PI) * f.arc : 0; const X = f.x + (f.tx - f.x) * b, Y = f.y + (f.ty - f.y) * b - bb; B(X, Y, i ? BGSTAR[2] : C.white, a); if (i < 3) { B(X + 1, Y, C.white, a * .7); B(X, Y + 1, C.white, a * .7); } }
        if (p >= 1) { if (f.star) { const s = prompts.find(o => o.id === f.star); if (s) s.hide = false; if (f.boat) { const b = fleet.find(o => o.id === f.boat); if (b) b.wait = false; } fx.push({ k: 'burst', x: f.tx, y: f.ty, t: 0 }); MT.sound.star(); } return false; } }
      else if (f.k === 'burst') { const r = f.t * 16, a = 1 - f.t / .9; for (let i = 0; i < 12; i++) B(f.x + Math.cos(i * .524) * r * (i % 2 ? .6 : 1), f.y + Math.sin(i * .524) * r * (i % 2 ? .6 : 1), i % 2 ? BGSTAR[2] : C.white, a); return f.t < .9; }
      else if (f.k === 'fly') { const x = f.x + Math.sin(f.t * f.a + f.o) * 9 + f.t * f.v, y = f.y - f.t * 5 + Math.cos(f.t * f.a * 1.3 + f.o) * 4, a = Math.sin(Math.min(1, f.t / 3.4) * Math.PI) * (.55 + .45 * Math.sin(f.t * 5 + f.o)); if (a > 0) { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const d = Math.hypot(i, j); if (d < 3.2 && d > .5) D(x + i, y + j, C.warm, a * .6 * (1 - d / 3.4), 4); } B(x, y, hex('#fff6c8'), a + .2); } return f.t < 3.4; }
      else if (f.k === 'visit') { const q = f.t < .5 ? f.t / .5 : f.t > 2.3 ? 1 - (f.t - 2.3) / .5 : 1, y = Math.round(f.y + (1 - q) * 5 + Math.sin(f.t * 3)); for (let j = -13; j <= 13; j++) for (let i = -13; i <= 13; i++) { const d = Math.hypot(i, j); if (d < 13) D(f.x + i, y + j, C.halo, q * .5 * (1 - d / 13), 5); } for (const [i, j, c] of MT.pictoPixels(f.agent, Math.floor(f.t * 8))) B(f.x - 8 + i, y - 8 + j, hx1(c), q); return f.t < 2.8; }
      else if (f.k === 'heart') { spr(HEART, Math.round(f.x + Math.sin(f.t * 3) * 2), Math.round(f.y - f.t * 9), () => f.t > 1.4 ? hex('#a478c8') : hex('#f2a8dc')); return f.t < 2; }
      else if (f.k === 'ripple') { const r = 2 + f.t * 15, a = 1 - f.t / 1.3; for (let i = 0; i < 44; i++) { const g = i / 44 * 6.283; B(f.x + Math.cos(g) * r, f.y + Math.sin(g) * r * .28, C.foam, a); if (r > 6) B(f.x + Math.cos(g) * (r - 4), f.y + Math.sin(g) * (r - 4) * .28, C.foam2, a * .6); } return f.t < 1.3; }
      else if (f.k === 'drop') { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 70 * dt; B(f.x, f.y, C.foam, 1); return f.t < .7; }
      else if (f.k === 'plane') { const p = f.t / f.d, x = f.x + f.dir * (p * p * W * .9), y = f.y - Math.sin(p * 2.2) * hz * .34 + Math.sin(f.t * 5) * 1.5, k = f.dir; if (p >= 1) return false; for (const [i, j, c] of [[4, -2, 0], [3, -2, 0], [2, -1, 0], [1, -1, 0], [0, 0, 0], [-1, 0, 0], [-2, 1, 0], [3, -1, 1], [2, 0, 1], [1, 1, 1], [0, 1, 1], [1, 2, 1], [-3, 0, 0], [-4, 0, 0]]) P(x + i * k, y + j, c ? hex('#b4c4ee') : C.white); for (let i = 1; i < 9; i++) if (i % 2) B(x - k * (4 + i * 3), y + i * .8, C.foam2, .7 - i * .07); }
      else if (f.k === 'disc') { // skips across the shallows like a stone, then sinks
        const hop = f.hops[f.i], p = f.t / hop.d, x = f.x + hop.dx * p, y = f.y - Math.sin(Math.min(1, p) * Math.PI) * hop.h + (hop.y - f.y) * p;
        if (p >= 1) { f.x += hop.dx; f.y = hop.y; f.t = 0; f.i++; fx.push({ k: 'ripple', x: f.x, y: f.y, t: 0 }); for (let i = 0; i < 6; i++) fx.push({ k: 'drop', x: f.x, y: f.y, vx: (Math.random() - .4) * 26, vy: -16 - Math.random() * 16, t: 0 }); MT.sound.plop(); return f.i < f.hops.length; }
        const spin = Math.floor(f.i * 3 + p * 8) % 4; for (let j = -2; j <= 2; j++) for (let i = -5; i <= 5; i++) { const q = i * i / 26 + j * j / 5; if (q < 1) P(x + i, y + j, !i && !j ? C.white : Math.abs(i) < 3 && Math.abs(j) < 2 ? hex('#f2a8dc') : q > .6 || (i + spin * 2 + 12) % 5 === 0 ? C.foam2 : C.cat2); } }
      return true;
    });
  }

  // A small bird carries word from another island. It only ever flies when something real is waiting.
  const BIRD = [['...ww.........', '...www........', '....www.......', 'w....wwww.ww..', 'wwwwwwwwwwwwo.', '.wwsssssswww..', '...ssssss.....'], ['..............', 'w.........ww..', 'wwwwwwwwwwwwo.', '.wwsssssswww..', '...swwwss.....', '....sww.......', '.....sw.......']], NOTE = ['eeeeeee', 'eppeppe', 'epprppe', 'eeeeeee'];
  function drawBird(t, dt) {
    if (!bird) return; bird.t += dt; const q = bird.t / bird.d; if (q >= 1 || bird.gone) { bird = null; return; }
    const x = Math.round(bird.dir > 0 ? -20 + (W + 40) * q : W + 20 - (W + 40) * q), y = Math.round(hz * .3 + Math.sin(q * 7 + bird.o) * hz * .07 - Math.sin(q * Math.PI) * 8), f = BIRD[Math.floor(t * 5.5) % 2], n = f[0].length, col = { w: hex('#f6f9ff'), s: hex('#b4c4ee'), o: hex('#ffb978'), e: hex('#fff3d6'), p: hex('#f3dcb4'), r: hex('#f07f9f') };
    glow(x, y + 3, 14, C.halo, .3); f.forEach((r, j) => { for (let i = 0; i < n; i++) if (r[i] !== '.') P(x - 7 + (bird.dir > 0 ? i : n - 1 - i), y - 3 + j, col[r[i]]); }); const ex = x + (bird.dir > 0 ? 4 : -10), sw = Math.round(Math.sin(t * 4) * .8); P(x + 6 * bird.dir, y + 3, col.s); NOTE.forEach((r, j) => { for (let i = 0; i < r.length; i++) P(ex + i + sw, y + 4 + j, col[r[i]]); }); bird.x = x; bird.y = y + 2;
  }

  const less = matchMedia('(prefers-reduced-motion: reduce)').matches; let still = less, pace = 62, paused = false;
  function loop(now) { requestAnimationFrame(loop); if (paused || now - last < (V ? 30 : fade || after ? 45 : still ? 200 : pace)) return; const dt = Math.min(.2, (now - last) / 1000); last = now; tide.advance(now); draw(dt); }
  const lp = e => ({ x: e.clientX / S, y: e.clientY / S }), onMoon = q => Math.hypot(q.x - moon.x, q.y - moon.y) < R + 2 && q.y < hz, onCat = q => { const b = beach.catBox(); return b ? q.x > b[0] && q.x < b[0] + b[2] && q.y > b[1] && q.y < b[1] + b[3] : !after && inBox(q, land.catBox?.()); }, inBox = (q, b) => !!b && q.x > b[0] && q.x < b[0] + b[2] && q.y > b[1] && q.y < b[1] + b[3];
  const G = MT.G = { P, B, D, glow, spr, ramp, paint, into, palLamp: o => hex((MT.LAMPS[o?.lamp] || MT.LAMPS['']).c),  stamp, small, mix, bay, h2, noise, fbm, clamp, hash: strHash, hex, C, MOON, line, aur, moon, open, tide, fx: { push: o => fx.push(o) }, get buf() { return buf; }, get wet() { return wet; }, get off() { return [OX, OY]; }, set off(o) { [OX, OY] = o; }, get stars() { return stars; }, get wishes() { return prompts; }, get landed() { return landed; }, get R() { return R; }, get t() { return T; }, get news() { return news; }, get pal() { return pal; }, get scroll() { return scroll; }, scrollStep: 0, get wear() { return land?.snow ? { scarf: true } : {}; }, get still() { return still; }, get W() { return W; }, get H() { return H; }, get hz() { return hz; }, get shore() { return shore; }, get spots() { return land?.spots; }, get here() { return land; }, tone, get look() { return look; }, islandOf, palOf };
  const boat = G.boat = MT.makeBoat(G), beach = MT.makeBeach(G);
  const near = q => { let b = null, bd = 7; for (const p of prompts) { if (!p.lit) continue; const d = Math.hypot(q.x - p.x, q.y - p.y) + (p.level || (selected && p.on) ? 0 : 3.5); if (d < bd) { bd = d; b = p; } } return b; };
  const boatAt = q => fleet.find(b => Math.abs(q.x - b.x) < 11 && q.y > b.y - 20 && q.y < b.y + 5), onLight = q => inBox(q, land.spots.beacon), onDock = q => { const d = land.spots.dock; return inBox(q, [d.x - 26, d.y - 34, 52, 40]) || inBox(q, [d.x - 11, d.y1, 22, d.y0 - d.y1]) || inBox(q, land.spots.sign); }, onBird = q => bird?.x !== undefined && Math.hypot(q.x - bird.x, (q.y - bird.y) * 1.3) < 15;
  MT.scene = {
    start(canvas, hooks) {
      cv = canvas; cx = cv.getContext('2d'); resize(); addEventListener('resize', resize); addEventListener('keydown', () => { quietFor = 0; }); requestAnimationFrame(loop); setInterval(paintMoon, 36e5);
      cv.addEventListener('pointermove', e => { const q = lp(e); if (V) { hooks.hover(null); cv.style.cursor = V.glimAt?.(q) ? 'pointer' : ''; return; } if (moon.drag) { moon.drag = { x: clamp(q.x - moon.ox, open.left + 6, W - 6), y: clamp(q.y - moon.oy, R * .8, hz) }; return; } quietFor = 0; const th = onBird(q) ? null : beach.hit(q); beach.hover(th?.id || null); if (onBird(q)) { cv.style.cursor = 'pointer'; return hooks.hover(null, null, bird.tip, { x: bird.x * S, y: (bird.y + 9) * S }); } const bt = th ? null : boatAt(q), lh = !th && onLight(q), ct = !th && !bt && !lh && onCat(q), dk = !th && !bt && !lh && !ct && onDock(q), p = th || onMoon(q) || bt || lh || ct || dk ? null : near(q); hover = p ? p.id : null; cv.style.cursor = onMoon(q) ? 'grab' : p || th || bt || lh || ct || dk ? 'pointer' : ''; hooks.hover(p, p && { x: p.x * S, y: p.y * S }, th ? th.tip : bt ? `${MT.agents.get(bt.agent).name} is working` : lh ? (news ? `${news} back from sea` : land.beaconName) : dk ? hooks.place() : ct ? hooks.catName() : onMoon(q) ? phaseName(phase()) : null, th ? { x: th.x * S, y: th.y * S, up: true } : bt ? { x: bt.x * S, y: (bt.y + 3) * S } : lh ? { x: (land.spots.beacon[0] + land.spots.beacon[2] / 2) * S, y: (land.spots.beacon[1] + land.spots.beacon[3]) * S } : dk ? { x: land.spots.dock.x * S, y: (land.spots.dock.y - 62) * S, up: true } : ct ? { x: (land.catBox()[0] + 8) * S, y: (land.catBox()[1] - 1) * S, up: true } : { x: moon.x * S, y: (moon.y + R) * S }); });
      cv.addEventListener('pointerleave', () => { hover = null; beach.hover(null); hooks.hover(null); });
      cv.addEventListener('pointerdown', e => { const q = lp(e); if (V) return hooks.skip(V.glimAt?.(q)); if (onBird(q)) { const b = bird; hooks.hover(null); return hooks.bird(b.id, { x: b.x * S, y: (b.y + 8) * S }, () => { if (bird === b) b.gone = true; }); } if (onMoon(q)) { moon.ox = q.x - moon.x; moon.oy = q.y - moon.y; moon.drag = { x: moon.x, y: moon.y }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; hooks.hover(null); return; } const th = beach.hit(q); if (th) { hooks.hover(null); return hooks.shore(th.id); } if (onCat(q)) { const woke = quietFor > 75; quietFor = 0; purr = 2.4; MT.sound.purr(); if (!woke) hooks.cat(); return; } const bt = boatAt(q); if (bt) return hooks.boat(bt.id); if (onLight(q)) return hooks.lighthouse(); if (onDock(q)) { hooks.hover(null); return hooks.dock(); } const p = near(q); if (p) hooks.open(p.id); else if (q.y > hz && q.y < line[clamp(q.x | 0, 0, W - 1)]) { if (land.touch) return land.touch(q); fx.push({ k: 'ripple', ...q, t: 0 }); MT.sound.plop(); } });
      const end = () => { if (!moon.drag) return; moon.hx = clamp((moon.drag.x - open.left) / (W - open.left), .02, .98); moon.hy = moon.drag.y / hz; moon.drag = null; cv.style.cursor = ''; hooks.moved({ hx: moon.hx, hy: moon.hy }); };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    },
    place(o) { if (o) { moon.hx = clamp(+o.hx || .56, .02, .98); moon.hy = clamp(+o.hy || .36, .05, 1); Object.assign(moon, home()); } },
    // ---------- travelling ----------
    // Shows an island at once. With `soft`, the old view dissolves into the new one.
    isle(o, soft) { const same = look.env === o.env && look.sky === o.sky; if (soft && !same && buf) fade = { px: buf.slice(), t: 0, d: soft }; look = o; V = null; after = null; if (cv) { land = islandOf(o); land.enter?.(); if (paused) draw(0); } },
    get look() { return look; }, get travelling() { return !!V; },
    // The whole voyage. `mid` runs out at sea, when nobody can see either shore; `end` when the boat is tied up.
    travel(o) { after = null; fx = fx.filter(f => f.k !== 'visit'); const go = cat => { V = MT.makeVoyage(G, { ...o, from: look, cat, rest, end(v) { rest = v.dir; look = o.to; land = islandOf(look); after = v.after; o.end?.(); } }); }; go(beach.leave?.() || land.where?.() || null); last = performance.now(); },
    finish() { V?.finish(); if (V?.over) V = null; },
    pause(v) { paused = v; if (!v) last = performance.now(); },
    bird(id, tip) { if (still || bird) return false; bird = { id, tip, t: 0, d: 17, o: Math.random() * 6, dir: Math.random() < .5 ? 1 : -1 }; return true; }, birdGone(id) { if (bird?.id === id) bird.gone = true; },
    // Something sent to another island leaves as a little paper plane.
    post(from) { const x = from.x / S, y = from.y / S; fx.push({ k: 'plane', x, y, t: 0, d: 2.6, dir: x < W * .6 ? 1 : -1 }); },
    layout({ left, perch }) { open.left = Math.min(W * .85, (left || 0) / S); moon.perch = perch ? { x: perch.x / S, y: perch.y / S } : null; },
    prompts(list, some, link) {
      const hid = new Set(prompts.filter(p => p.hide).map(p => p.id)); let n = 0; prompts = list.map(p => { const lit = some ? (p.on ? n++ < 80 : p.level > 0) : n++ < SHOWN; return { ...p, lit, hide: hid.has(p.id), c: hex(p.tint), seed: strHash(p.id) % 100, x: -99, y: 0 }; }); selected = some || null; linked = link;
    },
    // Boats follow the list of runs; the ones in "home" sail back in.
    boats(list, home, settled) { for (const r of list) if (!fleet.some(b => b.id === r.id)) fleet.push({ id: r.id, agent: r.agent, c: hex(MT.agents.get(r.agent).provider.color), lane: strHash(r.id) % 1000 / 100, d: settled ? .12 : .95, t: 0, x: -99, y: 0 }); for (const b of fleet) { const r = list.find(r => r.id === b.id); if (!r) b.home = true; else { b.flag = b.flag || r.flag; b.rest = r.rest; b.home = false; } } if (settled) fleet = fleet.filter(b => !b.home); },
    motion(m) { still = less || m === 'still'; pace = m === 'gentle' ? 100 : 62; }, bottleAt: id => { const b = beach.where(id); return b ? b[0] * S : undefined; }, isAshore: id => !!beach.where(id),
    lighthouse(n) { news = n; },
    shore(list, o) { beach.set(list, o); }, openBottle(id, then) { beach.open(id, then); }, closeBottle(id) { beach.close(id); }, sinkBottle(id) { beach.fadeOut(id); },
    // The bottle becomes the prompt's star.
    release(id, then) { const p = prompts.find(o => o.id === id), at = p ? starAt(p) : { x: W * .6, y: hz * .4 }; if (p) p.hide = true; beach.release(id, at, () => { const s = prompts.find(o => o.id === id); if (s) s.hide = false; fx.push({ k: 'burst', x: at.x, y: at.y, t: 0 }); then?.(); }); },

    sail(id, run, agent) { MT.scene.boats([...fleet.filter(b => !b.home).map(b => ({ id: b.id, agent: b.agent })), { id: run, agent }]); const p = prompts.find(o => o.id === id), b = fleet.find(o => o.id === run); if (!p || !b) return; const s = starAt(p), l = Math.min(open.left, W * .7); fx.push({ k: 'shoot', star: id, x: s.x, y: s.y, tx: l + (W - l) * (.2 + .5 * ((b.lane * .37) % 1)), ty: shore - 28, t: 0, d: .9, arc: -8 }); },
    visit(id, agent) { const p = prompts.find(o => o.id === id), l = Math.min(open.left, W * .7), x = Math.round(l + (W - l) * .3), y = Math.round(hz * .55); fx.push({ k: 'visit', agent, x, y, t: 0 }); if (p) { const s = starAt(p); fx.push({ k: 'shoot', star: id, x: s.x, y: s.y, tx: x, ty: y, t: 0, d: .9, arc: 8 }); } },
    fireflies() { const l = Math.min(open.left, W * .7); for (let k = 0; k < 7; k++) fx.push({ k: 'fly', x: l + (W - l) * (.25 + .5 * Math.random()), y: H - 12 - Math.random() * 14, a: 1 + Math.random() * 1.4, o: Math.random() * 6, v: (Math.random() - .5) * 5, t: -k * .12 }); },
    launch(id, from) { const p = prompts.find(o => o.id === id); if (!p) return; const s = starAt(p); p.hide = true; fx.push({ k: 'shoot', star: id, x: from.x / S, y: from.y / S, tx: s.x, ty: s.y, t: 0, d: 1.1, arc: 26 }); },
    throwDisc(from) { const x = from.x / S, y = from.y / S, run = Math.min(W * .62, 300) - x, y1 = shore + 1; fx.push({ k: 'disc', i: 0, t: 0, x, y, hops: [{ dx: run * .42, d: .62, h: 20, y: y1 + 3 }, { dx: run * .33, d: .5, h: 11, y: y1 + 1 }, { dx: run * .25, d: .42, h: 6, y: y1 - 1 }] }); },
    phaseName: () => phaseName(phase()), get radius() { return R * S; }, get scale() { return S; }, get size() { return { W, H, hz, shore }; }, _draw: draw, get _v() { return V; },
  };
})();