// Celestial Observatory: a rock in the stillest part of the sea, with a dome that turns to follow the night.
(() => {
  const MT = window.MT; MT.env = MT.env || {}; const { ss } = MT.isleKit;
  const STONE = ['#161440', '#211e54', '#302c69', '#454083', '#625ca6', '#918bd0'], WALL = ['#2a2658', '#3b3670', '#524b8b', '#7069ab', '#958fcb', '#c3bfee'], DOME = ['#23235c', '#343479', '#4d4c9a', '#6e6cbb', '#9896da', '#d3d2fa'], BRASS = ['#4c2f3c', '#855743', '#c48a55', '#f0c480', '#fff1c8'];
  MT.env.observatory = {
    name: 'Observatory', about: 'A turning dome, old books and more stars than anywhere', starts: ['books', 'flowers', 'scope'], gifts: ['star'],
    pal: {
      sky: ['#03041b', '#050722', '#080b2f', '#0d103d', '#14164c', '#1e1d5d', '#2b266f', '#3b3081', '#4f3b92', '#6848a2'], neb: ['#1d1552', '#2f1e74', '#4a2c94', '#7240ae', '#a45cc4'], nebula: .8, stars: 1.35, haze: .34,
      sea: ['#5a4b9e', '#3f3b8a', '#2c2f76', '#1f2464', '#171c55', '#111648', '#0d113d', '#0b0f37', '#111743', '#1c2658'], cloud: ['#8a82cf', '#5a539f', '#3f3a80', '#2d2a66'], halo: '#b6a8ff', crest: '#7674cc', crest2: '#41458f', trough: '#070a28',
    },
    skies: { '': { name: 'Celestial violet', dot: '#4f3b92' }, rose: { name: 'Rose nebula', dot: '#c65f9d', tint: ['#1a0428', .4, '#b04a86', .34] }, teal: { name: 'Sea of glass', dot: '#2f8f9f', tint: ['#011826', .5, '#2f8c98', .4] }, deep: { name: 'Deep space', dot: '#0b0d2e', tint: ['#010108', .62, '#1c1c52', .6] } },
    air: [['', 'Clear'], ['meteors', 'Falling stars'], ['mist', 'Low mist']], extras: [['books', 'Books and a lantern'], ['flowers', 'Blue flowers'], ['scope', 'Brass telescope']],
    mix: { sea: .12, wind: .13, fire: 0, chime: .5 },
    make(G) {
      const { P, B, D, hex, C, noise, fbm, h2, bay, mix, ramp, glow, clamp, stamp } = G, K = MT.isleKit(G), { X, LX, rock, slab, outings } = K, ST = LX(STONE), WL = LX(WALL), DM = LX(DOME), BR = LX(BRASS);
      let W, H, hz, shore, spots = {}, plate, sky = null, skyKey = '', flowers = [], shower = 20, falls = 0, wisps = [], hill = { x: 0, y: 0 };
      const has = k => (me.look?.extras || MT.env.observatory.starts).includes(k);

      // ---------- the heavens ----------
      // Painted once: the river of stars, a spiral seen at a slant, a thin one seen from the side, and a cloud where stars are born.
      function heavens() {
        const look = me.look?.sky || '', px = new Uint32Array(W * hz), al = new Uint8Array(W * hz), hue = { '': ['#3a2a8c', '#6a42b4', '#a765cf', '#e6a6e0', '#ffe9ee'], rose: ['#5a2272', '#96397f', '#d3638f', '#f5a59f', '#fff0df'], teal: ['#123f63', '#1f6a82', '#3d9ea0', '#8fdcc4', '#f1ffef'], deep: ['#23235e', '#3a3a86', '#6464b2', '#a5a2dc', '#f0efff'] }[look].map(hex), other = { '': '#4fb6d8', rose: '#7a8cf0', teal: '#9a7ae8', deep: '#5f8fd0' }[look];
        const put = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= hz || a <= 0) return; const i = y * W + x; a = Math.min(1, a); if (al[i]) { px[i] = mix(px[i], c, a / (a + al[i] / 255)); al[i] = Math.min(255, Math.max(al[i], a * 255) + 12); } else { px[i] = c; al[i] = a * 255; } };
        const ux = W / 480, uy = hz / 171, band = x => hz * (1.04 - 1.02 * (x / W)) - 9 * Math.sin(x / W * 5.4) * uy;
        for (let y = 0; y < hz; y++) for (let x = 0; x < W; x++) {
          const q = (y - band(x)) / (hz * .25), e = Math.exp(-q * q), f = fbm(x / (30 * ux) + 4, y / (20 * uy)), fine = fbm(x / (11 * ux) + 9, y / (8 * uy) + 2), dust = Math.max(0, 1 - Math.abs(q + .1 + (f - .5) * 1.5) * 3.1) * (fine > .4 ? 1 : .5), v = e * (.34 + f * .9 + fine * .3) - dust * .52 - .22, l = Math.floor(v * 7 + (bay(x, y) - .5) * .9); if (l > 0) put(x, y, hue[Math.min(4, l - 1)], .16 + l * .07);
        }
        const N = Math.round(W * hz / 62); for (let i = 0; i < N; i++) { const x = h2(i, 101) * W, y = h2(i, 102) * hz * .98, q = (y - band(x)) / (hz * .27), near = Math.exp(-q * q); if (h2(i, 103) > .16 + near * .84) continue; const r = h2(i, 104), c = X(['#ffffff', '#dfe6ff', '#c9b8ff', '#ffd9ee', '#a9d4ff', '#ffe6c0'][Math.floor(h2(i, 105) * 6)]); put(x, y, c, r > .93 ? .95 : r > .6 ? .6 : .34); if (r > .985) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x + a, y + b, c, .4); }
        // the spiral
        const spiral = (cx, cy, R, tilt, flat, turn) => { const co = Math.cos(tilt), si = Math.sin(tilt); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = (i * co + j * si) / R, b = (-i * si + j * co) / R / flat, r = Math.hypot(a, b); if (r > 1) continue; const th = Math.atan2(b, a), arm = Math.pow(.5 + .5 * Math.cos(2 * th - Math.log(r + .06) * 4.4 + turn), 1.7), v = 1.5 * Math.exp(-r * 8) + arm * Math.exp(-r * 2.1) * 1.05 + .12 * (1 - r) + (h2(i, j + 7) - .5) * .2 * arm, l = Math.floor(v * 5.4 + (bay(i & 3, j & 3) - .5) * .9); if (l > 0) put(cx + i, cy + j, l > 4 ? X('#fff8ec') : l > 3 ? X('#ffd9e6') : l > 2 ? X('#d6b2f6') : l > 1 ? X('#8f8cee') : X('#5560c4'), [0, .3, .5, .72, .9, 1][Math.min(5, l)]); } };
        spiral(Math.round(W * .23), Math.round(hz * .27), Math.round(25 * uy), -.5, .46, 1.2); spiral(Math.round(W * .94), Math.round(hz * .13), Math.round(12 * uy), .9, .24, 0);
        // the cloud where stars are born
        const nx = W * .8, ny = hz * .33, nr = 46 * uy; for (let y = Math.max(0, Math.floor(ny - nr)); y < Math.min(hz, ny + nr); y++) for (let x = Math.floor(nx - nr * 1.35); x < Math.min(W, nx + nr * 1.35); x++) { const a = (x - nx) / (nr * 1.25), b = (y - ny) / nr, wx = fbm(x * .035, y * .05) - .5, wy = fbm(x * .035 + 8, y * .05 + 3) - .5, r = Math.hypot(a + wx * 1.1, b + wy * 1.1); if (r > 1) continue; const f = fbm(x * .06 + wx * 5, y * .08 + wy * 5), ridge = 1 - Math.abs(f - .5) * 5, v = (1 - r) * 1.05 + ridge * .34 * (1 - r) - .12, l = Math.floor(v * 5.4 + (bay(x, y) - .5) * .9); if (l > 0) put(x, y, wx - wy * .5 > .05 ? mix(X(other), hue[Math.min(4, l)], .35) : hue[Math.min(4, l)], .2 + l * .11); }
        for (const [a, b] of [[0, 0], [7, -5], [-9, 4], [3, 9], [-4, -10]]) { put(nx + a, ny + b, C.white, 1); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(nx + a + i, ny + b + j, C.white, .5); }
        const n = al.reduce((s, v) => s + (v ? 1 : 0), 0), at = new Int32Array(n), co = new Uint32Array(n), am = new Float32Array(n), inn = new Uint8Array(W * hz); let k = 0; for (let i = 0; i < al.length; i++) if (al[i]) { at[k] = i; co[k] = px[i]; am[k++] = al[i] / 255; inn[i] = al[i] * .92; } sky = { at, co, am, px, inn }; skyKey = look;
      }
      function back(t, a) {
        if (a <= .02) return; if (!sky || skyKey !== (me.look?.sky || '')) heavens(); const buf = G.buf, { at, co, am } = sky; for (let i = 0; i < at.length; i++) { const p = at[i]; buf[p] = mix(buf[p], co[i], am[i] * a); }
        const q = a >= 1 ? 1 : Math.max(0, a * 2 - 1); if (q > G.aur.a) { G.aur.c = sky.px; G.aur.i = sky.inn; G.aur.a = q; }
        for (let i = 0; i < 70; i++) { const b = Math.sin(t * (.5 + h2(i, 11) * 1.7) + i * 2.4); if (b < .45) continue; const x = Math.round(h2(i, 12) * W), y = Math.round(h2(i, 13) * hz * .9); B(x, y, C.white, (b - .4) * 1.3 * a); if (b > .93) { B(x + 1, y, C.halo, .5 * a); B(x - 1, y, C.halo, .5 * a); B(x, y + 1, C.halo, .5 * a); B(x, y - 1, C.halo, .5 * a); } }
        // thin clouds, long and slow
        for (const w of wisps) { const x0 = ((w.x + t * w.v) % (W + 220)) - 110; for (let i = 0; i < w.w; i++) { const e = Math.sin(i / w.w * Math.PI), n = noise(i * .07 + w.o, 3), h = e * n * 3.2; for (let j = 0; j < h; j++) D(x0 + i, w.y + j - h / 2 + Math.sin(i * .05 + w.o) * 2, X('#a79be6'), .34 * e * a, 5); } }
      }

      // ---------- out at sea ----------
      function land(t) { // an island like a young moon lying on its back
        const x = Math.round(W * .17), y = hz + 1, R = 25; for (let j = 0; j < 27; j++) for (let i = -R; i <= R; i++) { const Y = 20 - j, a = Math.hypot(i, Y), b = Math.hypot(i + 2, Y + 9.5); if (a > R || b < R - 1.5 || Y > 20 || j < 0) continue; P(x + i, y - j, b < R - .3 ? X('#8a80d2') : a > R - 1.2 && i < 0 ? X('#453f86') : (i * 3 + j * 5) % 11 === 0 ? X('#37327a') : X('#262260')); }
        const f = .7 + .3 * Math.sin(t * .8); glow(x - 7, y - 4, 6, C.warm, .5 * f); P(x - 7, y - 3, C.warm); 
      }
      // The sea is so still that the brightest stars stand in it too, prompts and all.
      function water(t, mx) {
        const D0 = shore - hz, one = (x, y, c, a, big) => { const d = (hz - y) / hz, Y = hz + 3 + d * (D0 - 6), s = Math.sin(t * 1.1 + x * .4) * (1 + d); if (Y > G.line[clamp(x | 0, 0, W - 1)] - 1) return; const q = a * (.55 + .45 * Math.sin(t * 1.7 + x)); for (let j = -1; j < (big ? 5 : 2); j++) if (j < 2 || (j + Math.floor(t * 2)) % 2) B(x + s + (j & 1 ? Math.sin(t * 2 + j) : 0), Y + j, c, q * (1 - Math.abs(j) * .17)); if (big) { B(x + s - 1, Y, c, q * .5); B(x + s + 1, Y, c, q * .5); } };
        for (const s of G.stars) if (s.k) one(s.x, s.y, s.c, s.k > 1 ? .75 : .3, s.k > 1); let n = 0; for (const p of G.wishes) if (p.lit && !p.hide && p.x > 0 && n++ < 90) one(p.x, p.y, p.c, p.level > 0 ? .85 : .45, p.level > 0);
        const x = W * .17, f = .7 + .3 * Math.sin(t * .8); K.streak(x - 6, hz + 3, 13, C.warm, .5 * f, t);
        if (me.look?.air === 'mist') for (let i = 0; i < 6; i++) { const y = hz + 4 + i * i * 2.4, w = W * .5, x0 = ((i * 173 + t * (1.2 + i * .5)) % (W + w)) - w; for (let k = 0; k < w; k += 1) { const e = Math.sin(k / w * Math.PI), h = e * (2 + i * .8) * noise(k * .035 + i * 7, t * .04); for (let j = 0; j < h; j++) D(x0 + k, y - j, X('#a79be0'), .34 * e, 5); } }
      }

      // ---------- the dome ----------
      // Closed most of the time. Every so often it turns, opens, and the telescope looks somewhere new.
      const eye = { lon: -.8, to: -.8, open: 0, want: 0, el: .8, elTo: .8, wait: 7, glint: -9 };
      function turn(t, dt) {
        const e = eye; if (G.still) { e.open = 1; e.lon = e.to = -.75; return; } if (G.news > 0) e.want = 1; e.wait -= dt; e.lon += clamp(e.to - e.lon, -dt * .11, dt * .11); const there = Math.abs(e.to - e.lon) < .01; e.open += clamp((there ? e.want : 0) - e.open, -dt * .3, dt * .22); e.el += clamp(e.elTo - e.el, -dt * .09, dt * .09);
        if (e.open > .97 && Math.abs(e.elTo - e.el) < .01 && t - e.glint > 11) e.glint = t; if (e.wait > 0) return;
        if (e.want && Math.random() < .55) { e.elTo = .45 + Math.random() * .7; e.wait = 12 + Math.random() * 14; } else if (e.want) { e.want = 0; e.wait = 9; e.to = -1.15 + Math.random() * 1.75; } else { e.want = 1; e.elTo = .5 + Math.random() * .65; e.wait = 26 + Math.random() * 22; }
      }
      const TW = 23, TH = 37, DR = 26;
      function dome(cx, cy, t, e) {
        const lamp = G.palLamp(me.look);
        for (let j = 0; j <= DR; j++) { const y = j / DR, r = Math.sqrt(Math.max(0, 1 - y * y)), hw = Math.round(DR * r); for (let i = -hw; i <= hw; i++) {
          const s = clamp(i / (DR * r + .01), -1, 1), lon = Math.asin(s) - e.lon, l = .5 - s * .42 + y * .24 - Math.max(0, Math.abs(s) - .8) * .9, gap = Math.abs(lon) * r, wide = .27 * e.open;
          if (y > .06 && gap < .33 && gap >= .27 && Math.abs(lon) < 1.6) { P(cx + i, cy - j, s < e.lon ? BR[3] : BR[2]); continue; }
          if (gap < .27 && Math.abs(lon) < 1.6 && y > .08) { if (gap < wide) { const w = 1 - gap / .3; P(cx + i, cy - j, mix(X('#130d38'), lamp, clamp(.52 - y * .55 + w * .08, 0, .6))); } else P(cx + i, cy - j, ramp(DM, l - .16, cx + i, cy - j, 3)); continue; }
          const rib = Math.abs(((lon / (Math.PI / 7)) % 1 + 1) % 1 - .5) > .47 && r > .3, course = j % 9 === 8; P(cx + i, cy - j, hw - Math.abs(i) < 1 && s < 0 ? DM[5] : ramp(DM, l - (rib ? .2 : course ? .1 : 0), cx + i, cy - j, 3));
        } }
        P(cx, cy - DR - 1, BR[2]); P(cx, cy - DR - 2, BR[3]); P(cx, cy - DR - 3, BR[4]);
        // the great telescope
        if (e.open > .3) { const dx = Math.sin(e.lon) * Math.cos(e.el), dy = -Math.sin(e.el), out = 13 + 24 * ss(.4, 1, e.open), n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n, len = out * (.55 + .45 * n), ox = cx + ux * 6, oy = cy - 5 + uy * 6; for (let k = 0; k <= len; k += .5) { const th = k > len - 4 ? 3.4 : k > len * .55 ? 2.6 : 2; for (let q = -th; q <= th; q += .5) { const v = .5 - q / th * .42 * (ux < 0 ? 1 : .8), ring = k > len - 1 || (k > len * .55 - 1 && k < len * .55 + .5) || (k > len - 4.5 && k < len - 3.4); P(Math.round(ox + ux * k - uy * q), Math.round(oy + uy * k + ux * q), ring ? BR[4] : ramp(BR, v, k, q + 4, 3)); } }
          const tx = ox + ux * len, ty = oy + uy * len, g = t - e.glint; for (let q = -2; q <= 2; q++) P(Math.round(tx - uy * q), Math.round(ty + ux * q), X('#8fd8ff')); if (g > 0 && g < 1.5) { const a = Math.sin(g / 1.5 * Math.PI), L = Math.round(6 * a); for (let k = 1; k <= L; k++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B(tx + i * k, ty + j * k, C.white, a * (1 - k / 8)); glow(tx, ty, 8, X('#cfe8ff'), .7 * a); P(tx, ty, C.white); } }
      }
      function tower(cx, cy) { // painted once, the dome sits on it live
        for (let j = 0; j < 12; j++) for (let i = 0; i < 34; i++) { const x = cx + 14 + i, roof = j > 11 - 1; P(x, cy - j, i > 32 ? WL[0] : (j % 4 === 3 || (i + (j >> 2) * 4) % 8 === 0) ? WL[0] : ramp(WL, .42 - i * .008, x, cy - j, 3)); } // the reading room
        for (let k = 0; k < 9; k++) for (let i = -1; i < 37 - k * 2.6; i++) P(cx + 14 + i, cy - 12 - k, k === 0 ? WL[0] : (i + k * 2) % 6 === 0 ? X('#2d2c6c') : k % 3 === 2 ? X('#4b4a96') : X('#3b3a80')); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) P(cx + 39 + i, cy - 13 - j, i === 0 ? WL[4] : j % 3 === 2 ? WL[0] : WL[2]); for (let i = -1; i < 5; i++) P(cx + 39 + i, cy - 22, WL[4]);
        for (let j = 0; j < TH; j++) { const w = TW + (j < 3 ? 2 : 0) + (j > TH - 5 ? (j > TH - 3 ? 3 : 1) : 0); for (let i = -w; i <= w; i++) { const s = i / w, a = Math.asin(clamp(s, -1, 1)), row = Math.floor(j / 5), u = a * 4.4 + (row % 2) * .5, joint = j % 5 === 4 || Math.abs(u - Math.round(u)) < .06, l = .64 - Math.abs(s + .42) * .52 + (h2(Math.round(u * 2), row) - .5) * .12; P(cx + i, cy - j, j === TH - 1 || j === 2 ? (s < .2 ? WL[5] : WL[3]) : WL[clamp(Math.round(l * 5 - (joint && j < TH - 5 ? 1.2 : 0)), 0, 5)]); } }
        for (let k = -9; k <= 9; k++) if (k % 3 === 0) { const x = Math.round(cx + Math.sin(k / 9 * 1.35) * (TW + 2)); P(x, cy - TH - 1, BR[2]); P(x, cy - TH, BR[1]); } // small brass bolts under the dome
        for (let j = 0; j < 17; j++) for (let i = -5; i <= 5; i++) { const d = j > 11 ? Math.hypot(i, (j - 11) * 1.05) : Math.abs(i); if (d < 5.4) P(cx + 4 + i, cy - j, d > 4 ? WL[5] : i === 0 ? X('#4a2f4c') : (i & 1) ? X('#6d4660') : X('#855a72')); } P(cx + 7, cy - 6, BR[4]); for (let i = -6; i <= 6; i++) { P(cx + 4 + i, cy + 1, WL[4]); P(cx + 4 + i, cy + 2, WL[1]); }
        for (let j = -1; j < TH + 6; j++) { P(cx + 20 + Math.round(j * -.05), cy - j, X('#a9765c')); P(cx + 25 + Math.round(j * -.05), cy - j, X('#7a4f52')); if (j % 4 === 1) for (let i = 1; i < 5; i++) P(cx + 20 + i + Math.round(j * -.05), cy - j, X('#c99470')); } // the ladder to the roof
      }
      const pane = (x, y, w, h, on) => { const lamp = G.palLamp(me.look), hot = mix(lamp, C.white, .35); for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) { const e = i < 0 || j < 0 || i === w || j === h; P(x + i, y + j, e ? (j === h ? WL[5] : WL[1]) : (i === w >> 1 || j === h >> 1) ? X('#5b3f5c') : mix(X('#3a2f68'), j < h / 2 ? hot : lamp, on)); } };

      // ---------- on the rock ----------
      const steps = []; let path = [];
      const ground = K.soil({ look: () => me.look, lip: 4, shade(x, y) { const [f, s] = slab(x, y, 30, 8), v = .18 + f * .42 + (y - shore) / (H - shore) * -.06 + (noise(x * .05, y * .1) - .5) * .3 - (s < .1 ? .24 : s < .2 ? 0 : .06); return h2(x, y) > .988 ? ST[4] : ramp(ST, clamp(v, 0, .8), x, y, 3); }, light(x, y) { const d = Math.hypot(x - (spots.lamp || 0), (y - (H - 12)) * 1.9); return d < 46 ? (1 - d / 46) * .8 : 0; }, edge(a, x, y, c, t) { return a < 2 ? mix(X('#8f88da'), X('#5a55a8'), noise(x * .2, t * .2) > .5 ? 0 : 1) : a < 3.4 ? ST[0] : c; } });
      function draw(t, dt) {
        const lamp = G.palLamp(me.look), fl = .92 + .06 * Math.sin(t * 4.7) * Math.sin(t * 1.9); ground.draw(t, has('books') ? fl : 0); turn(t, dt); stamp(plate, 0, H - plate.h);
        const { x: cx, y: cy } = hill, busy = K.mood(4, t, 46, .86); dome(cx, cy - TH, t, eye); pane(cx - 14, cy - 22, 7, 8, .55 + .45 * busy); pane(cx + 30, cy - 9, 6, 5, K.mood(9, t, 70, .7)); if (busy > .5) { P(cx - 13, cy - 16, X('#7a4a5c')); P(cx - 12, cy - 16, X('#b86f6a')); P(cx - 12, cy - 17, X('#b86f6a')); }
        glow(cx - 11, cy - 18, 13, lamp, .34 * (.5 + .5 * busy)); glow(cx + 4, cy - 20, 7, lamp, .5 * fl); P(cx + 4, cy - 19, C.white); P(cx + 4, cy - 20, lamp); P(cx + 4, cy - 21, BR[1]);
        if (G.news > 0) { const e = eye, a = (.2 + .08 * Math.sin(t * 1.6)) * ss(.5, 1, e.open), dx = Math.sin(e.lon) * .8, L = hz * .8; for (let k = 26; k < L; k++) { const w = 3 + k * .07; for (let i = -w; i <= w; i++) D(cx + dx * k + i, cy - TH - 5 - k * .9, C.warm, a * (1 - k / L) * (1 - Math.abs(i) / (w + 1)) * 2, 6); } }
        if (has('flowers')) for (const f of flowers) { const s = K.blade(f.x, f.y, f.h, t, X('#2f6a86'), .6), x = f.x + s * .6, y = f.y - f.h, b = .6 + .4 * Math.sin(t * .8 + f.o); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(x + i, y + j, f.c ? X('#6fc4ff') : X('#9aa8ff')); P(x, y, C.white); if (f.g) glow(x, y, 7, X('#5fb4ff'), .42 * b); }
        G.dock(spots.dock, { wood: ['#9a90cf', '#736aa8', '#544c86', '#332e60'] }); G.sign(spots.sign[0], spots.sign[1] + 17, { wood: ['#9a90cf', '#736aa8', '#544c86', '#332e60'] });
        if (has('scope')) little(t); if (has('books')) reading(t, lamp, fl); lampPost(t, lamp, fl);
      }
      function lampPost(t, lamp, fl) { const x = spots.dock.x + 40, y = H - 18; for (let j = 0; j < 17; j++) { P(x, y - j, ST[4]); P(x + 1, y - j, ST[1]); } for (let j = 0; j < 6; j++) for (let i = -2; i <= 3; i++) P(x + i, y - 17 - j, j === 0 || j === 5 || i === -2 || i === 3 ? BR[1] : j < 3 ? C.white : lamp); P(x, y - 23, BR[2]); P(x + 1, y - 23, BR[2]); glow(x, y - 20, 13, lamp, .5 * fl); for (let i = -9; i <= 9; i++) if (Math.abs(i) > 1) B(x + i, y + 1, lamp, .3 * (1 - Math.abs(i) / 10)); }
      // Old books beside a lantern. Someone left a pressed star chart open on top of the nearest rock.
      const STACK = [['#7a4f8f', '#5a3a72', 15], ['#3f6f9f', '#2d5078', 13], ['#a8596a', '#7c3f55', 14], ['#4f8a86', '#386663', 11]];
      function reading(t, lamp, fl) {
        const x = spots.lamp, y = H - 9; let b = y; STACK.forEach(([c, d, w], k) => { const o = [0, 1, -1, 2][k]; for (let j = 0; j < 3; j++) for (let i = 0; i < w; i++) P(x + 9 + o + i, b - j, j === 1 ? (i < 2 ? X(c) : i > w - 2 ? X('#cfc3e8') : X('#f3ead9')) : j === 2 ? X(c) : X(d)); b -= 3; });
        for (let i = -9; i < 0; i++) { const h = Math.abs(i + 5) < 1 ? 0 : 1; P(x - 8 + i, y - 1 - h, X('#efe4d6')); P(x - 8 + i, y - h, X('#c9b9c9')); if (i % 3 && i !== -5) B(x - 8 + i, y - 1 - h, X('#6a5fb4'), .6); } P(x - 17, y - 1, X('#6d4660')); P(x - 9, y - 1, X('#6d4660')); // an open one
        for (let j = 0; j < 10; j++) for (let i = -3; i <= 3; i++) P(x + i, y - j, j === 0 || j === 9 || Math.abs(i) === 3 ? BR[1] : j === 8 ? BR[2] : i === 0 && j < 6 ? C.white : lamp); P(x - 1, y - 10, BR[2]); P(x + 1, y - 10, BR[2]); P(x, y - 11, BR[3]); glow(x, y - 5, 17, lamp, .62 * fl);
        const n = Math.floor(t / 23), q = (t / 23 - n) * 23; if (q < 3) { const mx = x + Math.sin(q * 4 + n) * 9 * (1 - q / 3), my = y - 9 - Math.sin(q * 2.6) * 5; P(mx, my, X('#e9ddff')); B(mx + (Math.floor(t * 9) % 2 ? 1 : -1), my - 1, X('#c3b2f5'), .9); } // a moth
      }
      function little(t) { // the small brass telescope on its three legs
        const x = spots.tele, y = H - 14, look = cats.looking ? 1 : 0, an = -.62 - .1 * Math.sin(t * .1) - look * .08, c = Math.cos(an), s = Math.sin(an); for (const k of [-5, 0, 5]) for (let j = 0; j < 12; j++) P(x + Math.round(k * j / 11), y - 12 + j + (k ? 0 : 1), k > 0 ? X('#5b3f5c') : X('#8a5f6a')); for (let k = -9; k <= 12; k += .5) for (let q = -1.6; q <= 1.6; q += .5) { const th = k > 9 ? 2 : k > 0 ? 1.6 : k > -6 ? 1.1 : .8; if (Math.abs(q) <= th) P(Math.round(x - c * k - s * q), Math.round(y - 13 + s * k - c * q), Math.abs(k - 9) < .5 || Math.abs(k) < .5 || k < -8 ? BR[4] : ramp(BR, .5 + q / 1.6 * .4, k, q + 3, 3)); }
        const g = (t * .07) % 1; if (g < .05) { const a = Math.sin(g / .05 * Math.PI), X0 = x - c * 12, Y0 = y - 13 + s * 12; for (let k = 0; k < 4; k++) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B(X0 + i * k, Y0 + j * k, C.white, a * (1 - k / 4)); }
      }

      const cats = outings({ get gift() { return me.gift; } }, () => [spots.cat[0] - 6, spots.cat[1]], [
        () => has('books') && { path: [[spots.lamp + 2, H - 6], [spots.lamp + 17, H - 21, true]], stay: 24, show(o, t, dt, x, y, w) { const s = o.stay; if (s > 9 && s < 20) { const br = Math.sin(t * 1.1) > .2 ? 0 : 1; G.cat.draw('nap', Math.round(x) - 7, Math.round(y) - 5 + br, { ...w, belly: 3 }); G.cat.zzz(x - 3, y - 9, t); } else { G.cat.draw(s < 1.5 || s > 21 ? 'side' : 'up', Math.round(x) - 6, Math.round(y) - 11, w); G.cat.tail(x, y, t, false); } } },
        () => has('scope') && { path: [[spots.tele - 20, H - 6], [spots.tele + 11, H - 8]], stay: 11, show(o, t, dt, x, y, w) { cats.looking = o.stay > .8 && o.stay < 10; G.cat.draw(cats.looking && Math.floor(t * .5) % 4 ? 'up' : 'side', Math.round(x) - 6, Math.round(y) - 11, w); G.cat.tail(x, y, t, false); if (o.stay > 6 && o.stay < 7.4) G.cat.wonder(x - 6, y - 18); if (o.stay > 10) cats.looking = false; } },
      ], { gap: [28, 70] });

      function air(t, dt, a) {
        if (G.still || a < .9) return; const heavy = me.look?.air === 'meteors'; shower -= dt; if (shower < 0) { shower = heavy ? 9 + Math.random() * 14 : 90 + Math.random() * 120; falls = heavy ? 3 + Math.floor(Math.random() * 4) : 4 + Math.floor(Math.random() * 5); } if (falls > 0 && Math.random() < dt * 1.4) { falls--; const x = W * (.2 + Math.random() * .75), y = Math.random() * hz * .4, l = 34 + Math.random() * 60; G.fx.push({ k: 'shoot', x, y, tx: x - l, ty: y + l * .46, t: 0, d: .7 + Math.random() * .5 }); }
      }

      const me = {
        surf: .1, glass: .95, snow: false, beaconName: 'The observatory', get spots() { return spots; }, skyline: x => Math.abs(x - hill.x) < 36 ? hill.y - TH - DR - 10 : x > W - 160 ? hz - 6 : hz,
        size() {
          W = G.W; H = G.H; hz = G.hz; shore = G.shore; const dx = Math.max(40, W - 238), top = H - 86; hill = { x: W - 74, y: top }; sky = null; cats.reset(); ground.size(52);
          spots = { dock: { x: dx, y: shore - 19, y0: H - 7, y1: shore - 13 }, sign: [dx + 15, H - 25, 18, 17], cat: [Math.max(dx + 98, W - 128), H - 9], hop: false, lamp: Math.max(dx + 62, W - 164), tele: W - 66, beacon: [hill.x - 27, top - TH - DR - 2, 54, TH + DR + 3], bottles: [Math.max(74, W * .19), Math.max(106, dx - 36)], basket: W - 42, chest: W - 42, chest2: W - 26, scope: Math.max(58, W * .13) | 0 };
          plate = G.paint(W, H - hz + 60, () => { const o = H - (H - hz + 60), y = v => v - o; // everything on the rock that never moves
            rock(W - 158, y(H - 21), 58, 26, 31, ST); rock(W - 6, y(H - 17), 96, 58, 12, ST, { n: 44 }); rock(W - 76, y(H - 19), 164, 74, 7, ST, { n: 70, flat: 3.6, rough: .06 }); for (let i = -46; i <= 52; i++) { const q = 3 + Math.round(noise(i * .2, 3) * 3); for (let j = 0; j < q; j++) P(hill.x + i, y(top) + 1 + j, j === 0 ? ST[5] : j === 1 ? ST[4] : ST[3]); }
            tower(hill.x, y(top)); path = []; for (let k = 0; k <= 15; k++) { const u = k / 15, sx = (W - 150) + (hill.x + 4 - W + 150) * u + Math.sin(u * Math.PI) * -26 * (1 - u) + Math.sin(u * 6) * 5, sy = H - 21 + (top + 4 - H + 21) * u, w = 7 - u * 2.4; path.push([sx, sy]); for (let i = -w; i <= w; i++) { P(sx + i, y(sy), WL[Math.abs(i) > w - 1 ? 2 : 4]); P(sx + i, y(sy) + 1, WL[3]); P(sx + i, y(sy) + 2, ST[1]); P(sx + i, y(sy) + 3, ST[0]); } }
            for (const [a, b, w, h, s] of [[W - 190, H - 17, 26, 11, 3], [W - 132, H - 18, 16, 8, 14], [W - 18, H - 11, 34, 17, 5], [12, H - 8, 54, 24, 8], [48, H - 7, 22, 9, 11]]) rock(a, y(b), w, h, s, ST);
            for (let k = 0; k < 9; k++) { const u = k / 8, sx = dx + 22 + (W - 158 - dx - 22) * u, sy = H - 12 - Math.sin(u * 2.4) * 5 - u * 4; for (let j = -1; j <= 1; j++) for (let i = -5 + Math.abs(j); i <= 5 - Math.abs(j); i++) P(sx + i, y(sy) + j, j < 0 ? WL[4] : j ? ST[0] : WL[3]); }
            for (let i = 0; i < 120; i++) { const x = h2(i, 61) * W, yy = H - 20 + h2(i, 62) * 18; if (h2(i, 63) > .5) { P(x, y(yy), X('#3d5f8a')); P(x + 1, y(yy) - 1, X('#4f7ba4')); } }
          });
          flowers = []; const spot = [[W - 176, H - 12, 7], [W - 122, H - 40, 6], [W - 34, H - 50, 5], [W - 20, H - 9, 5], [dx - 30, H - 9, 4], [30, H - 12, 6], [W - 104, H - 62, 4]]; spot.forEach(([x, y, n], k) => { for (let i = 0; i < n; i++) flowers.push({ x: Math.round(x + (h2(i, k + 40) - .5) * 24), y: Math.round(y + (h2(i, k + 50) - .5) * 7), h: 3 + Math.floor(h2(i, k + 60) * 3), c: h2(i, k + 70) > .3, o: h2(i, k + 80) * 6, g: i % 3 === 0 }); }); flowers.sort((a, b) => a.y - b.y);
          wisps = Array.from({ length: 5 }, (_, i) => ({ x: h2(i, 21) * (W + 200), y: Math.round(hz * (.5 + .42 * h2(i, 22))), w: 70 + h2(i, 23) * 90, v: .7 + h2(i, 24) * .8, o: i * 13 }));
        },
        shoreAt: x => 1.6 * Math.sin(x / W * 9 + 1) + 2.4 * (noise(x * .09, 5) - .5) - 22 * ss(W - 210, W - 130, x) - 6 * ss(60, 0, x),
        back, land, water, ground: draw, air, cat(t, dt, m) { cats.draw(t, dt, m); }, where: () => cats.where(), catBox: () => cats.box() || [spots.cat[0] - 8, spots.cat[1] - 17, 20, 20], enter() { cats.reset(); shower = 14; eye.wait = 5; }, _go: i => cats.start(i), _eye: eye,
        isle: () => G.paint(176, 142, () => { const base = 138; rock(40, base, 54, 24, 31, ST); rock(140, base, 70, 40, 12, ST, { n: 30 }); rock(88, base, 134, 56, 7, ST, { n: 50, flat: 3.4 }); tower(90, base - 50); dome(90, base - 50 - TH, 0, { lon: -.7, open: 1, el: .85, glint: -9 }); for (let i = 0; i < 20; i++) { P(12 + i, base - 3, X('#9a90cf')); P(12 + i, base - 2, X('#544c86')); if (i % 6 === 1) P(12 + i, base - 1, X('#332e60')); } }), lights: [[79, 70, 9, '#ffd9a0'], [94, 68, 7, '#ffd9a0'], [122, 82, 7, '#ffd9a0'], [66, 14, 6, '#bfe4ff']], center: 88,
      };
      return me;
    },
  };
})();
// The same island on the map, seen from a gull's height.
window.MT.env.observatory.mini = G => {
  const { P, hex, noise, h2, ramp } = G, X = {}, c = k => X[k] || (X[k] = hex(k)), W = 88, H = 74, cx = 44, cy = 54, K = window.MT.isleKit(G), ST = ['#2a2763', '#3d3980', '#58529f', '#7a73c2', '#a59fe2', '#d0ccf8'].map(c), DM = ['#3a3a86', '#5654a8', '#7876c8', '#a3a1e6', '#dddcff'].map(c);
  const ring = (x, y, rx, ry, w = .22) => { const a = Math.atan2((y - cy) / ry, (x - cx) / rx); return Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(Math.cos(a) * 3 + 2, Math.sin(a) * 3 + 2) - .5) * w * 2; };
  const s = G.paint(W, H, () => {
    for (let y = 34; y < H; y++) for (let x = 0; x < W; x++) { const d = ring(x, y, 34, 13); if (d < 1) { const [f, e] = K.slab(x, y, 9, 4); P(x, y, d > .92 ? ST[4] : e < .12 ? ST[1] : ramp(ST, .3 + f * .4, x, y, 3)); } else if (d < 1.12 && y > cy) P(x, y, ST[0]); }
    K.rock(66, 58, 22, 14, 3, ST); K.rock(46, 57, 46, 25, 7, ST, { n: 16, flat: 3.4 }); for (let k = 0; k < 8; k++) { const u = k / 7, x = 28 + 20 * u + Math.sin(u * 5) * 2, y = 60 - u * 23; for (let i = -2; i <= 2; i++) { P(x + i, y, c('#dcd8ff')); P(x + i, y + 1, ST[1]); } }
    for (let j = 0; j < 13; j++) for (let i = -9; i <= 9; i++) P(47 + i, 36 - j, j === 12 ? c('#efedff') : j % 4 === 3 ? ST[2] : i < -3 ? ST[5] : i < 4 ? ST[4] : ST[2]); for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) P(56 + i, 36 - j, j === 6 ? c('#6a68c0') : j === 5 ? c('#4b4a96') : ST[2]);
    for (let j = 0; j <= 11; j++) { const hw = Math.round(11 * Math.sqrt(1 - (j / 11.5) ** 2)); for (let i = -hw; i <= hw; i++) P(47 + i, 23 - j, Math.abs(i + 3 + j * .1) < 1.6 && j > 1 ? c('#1c1548') : Math.abs(i + 3 + j * .1) < 2.6 && j > 1 ? c('#f0c480') : ramp(DM, .62 - i * .045 + j * .02, 47 + i, j, 3)); }
    for (let k = 0; k < 15; k++) for (let q = -1; q <= 1; q++) P(45 - k * .72 + q * .6, 19 - k + q * .5, k > 12 ? c('#fff1c8') : q < 0 ? c('#ffe0a0') : q ? c('#8f5f45') : c('#d9a062')); P(34, 4, c('#bfe8ff'));
    for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { P(41 + i, 31 - j, c(j > 1 ? '#fff0cc' : '#ffd9a0')); } for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) P(49 + i, 36 - j, c('#5f3d5c')); P(59, 33, c('#ffd9a0')); P(60, 33, c('#ffd9a0'));
    for (const [x, y] of [[22, 52], [25, 54], [66, 60], [70, 57], [36, 61]]) { P(x, y, c('#8fd4ff')); P(x + 1, y, c('#6fb0ff')); P(x, y - 1, c('#e6f6ff')); } for (let j = 0; j < 9; j++) for (let i = -2; i <= 2; i++) P(24 - j * .7 + i, 62 + j, c(j % 3 === 2 ? '#443d78' : Math.abs(i) === 2 ? '#736aa8' : '#a59bdc'));
  });
  return { s, cx, cy, rx: 34, ry: 13, lights: [[42, 30, 6], [59, 33, 4]], beam: [36, 7], dock: [15, 71], shoal: ['#6f69c8', '#4c49a4', '#37378a'], foam: '#c9c4ff' };
};
