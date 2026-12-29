// Our own little sailboat, the dock it waits at, and the sign that names the island.
(() => {
  const MT = window.MT;
  MT.SAILS = { cream: ['#fff8e6', '#f3e4cb', '#d9c3b4', '#a994ae'], rose: ['#ffe9ee', '#f7c6d2', '#dc9fb8', '#a87ca6'], sky: ['#f1f8ff', '#cfe2fb', '#a3bfe8', '#7c92c8'], lilac: ['#f6efff', '#dccdf9', '#b7a3e0', '#8a78bd'], mint: ['#effff8', '#c6f0de', '#97cfc4', '#6f9fae'] };
  MT.makeBoat = G => {
    const { P, B, glow, hex, C, mix, h2, noise } = G, m = {}, H = c => m[c] || (m[c] = hex(c)), sails = Object.fromEntries(Object.entries(MT.SAILS).map(([k, v]) => [k, v.map(hex)]));
    const cat = G.cat = MT.makeCat(G);
    const deck = dx => Math.round(-7 - 3.2 * (dx / 28) ** 2 - (dx > 12 ? (dx - 12) * .17 : 0)), keel = dx => Math.round(2.4 - Math.pow(Math.max(0, Math.abs(dx / 28) - .42) / .58, 2.1) * 9.5);
    // o: dir, turn (1 to -1 while it comes about), sail 0..1, lamp 0..1, tilt, go (speed 0..1), rider(x, y, flip)
    function draw(x, y, o) {
      const { t, sail = 0, lamp = 0, tilt = 0, go = 0, look = {} } = o, way = o.dir * (o.turn ?? 1), S = sails[look.sail] || sails.cream, lampc = G.palLamp?.(look) || C.warm;
      const at = (dx, dy) => { const s = Math.round(dx - dy * tilt); return [x + Math.round(way * s), y + Math.round(dy + s * tilt)]; }, pt = (dx, dy, c, a) => { const [X, Y] = at(dx, dy); a === undefined ? P(X, Y, c) : B(X, Y, c, a); };
      // what the water keeps of it
      for (let j = 2; j < 24; j++) { const w = j < 9 ? 25 - j : 13 - j * .3; for (let i = -w; i <= w; i++) if ((Math.round(i) + j * 2 + Math.floor(t * 2.2)) % 3) B(x + Math.round(way * i) + Math.round(Math.sin(j * 1.1 + t * 2) * (1 + j * .06)), y + j, j < 8 ? H('#5a3f66') : sail > .3 ? S[2] : H('#4b3c86'), (j < 8 ? .5 : sail > .3 ? .3 : .16) * (1 - j / 25)); }
      // mast, luggage, sail
      const lift = sail * sail * (3 - 2 * sail), wood = H('#8a5f6a'), wood2 = H('#5f4056');
      for (let j = 8; j < 59; j++) { pt(0, -j, H('#c99c8a')); pt(1, -j, wood2); }
      for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { const e = !j || !i || i === 8; pt(-14 + i, -15 + j, (i === 2 || i === 6) ? H('#e8c08a') : e ? H('#c98a6a') : H('#a4664f')); } pt(-11, -16, wood2); pt(-10, -17, wood2); pt(-9, -17, wood2); pt(-8, -16, wood2); // the tiny suitcase
      for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) pt(-23 + i, -14 + j, j === 0 ? H('#e6bf94') : (i + j) % 2 ? H('#b98a68') : H('#96694f')); pt(-22, -15, H('#f2a8dc')); pt(-20, -16, C.warm); pt(-20, -15, H('#a6f0b8')); pt(-18, -15, H('#f2a8dc')); // and a basket
      const full = .35 + .65 * go, top = v => -18 - 38 * lift * v;
      if (lift > .03) for (let row = 0; row <= 39 * lift; row++) {
        const v = row / 39 / lift, dy = -18 - row, belly = Math.sin(v * Math.PI) * 3.4 * full, l = -23 + 8.5 * v - belly * .7, r = 10 - 3.5 * v + belly * .55, yard = 40 * lift * (1 + (l - 10) * -.0085) - 0;
        for (let dx = Math.ceil(l); dx <= r; dx++) { const u = (dx - l) / (r - l); if (row > 39 * lift - (u > .02 ? 11 * u * lift : 0)) continue; const w = Math.sin(dx * .23 + dy * .09 + t * (1.4 + go * 1.6)) * .5 + u * 1.1 - v * .25, seam = Math.round(dx + dy * .22 + 60) % 9 === 0; let c = w > .75 ? S[0] : w > .15 ? S[1] : S[2]; if (seam) c = mix(c, S[3], .3); if (dx === Math.ceil(l)) c = S[3]; if (row === Math.round(14 * lift) && dx % 4 === 0) c = S[3]; pt(dx, dy, c); }
      }
      for (let i = 0; i <= 26; i++) { const u = i / 26, dx = -16 + u * 24, dy = -19 - 40 * lift + 11.5 * u * lift; pt(dx, dy, wood); if (lift > .1) pt(dx, dy - 1, H('#c99c8a')); }
      for (let dx = -24; dx <= 11; dx++) { pt(dx, -17, wood); if (lift < .85) { const k = 1 - lift / .85; for (let j = 0; j < Math.ceil(3.4 * k); j++) if (dx > -23 && dx < 10) pt(dx, -18 - j, (dx + 30) % 7 === 0 ? H('#8a5f8f') : j > 1 ? S[0] : S[1]); } }
      for (let i = 0; i < 10; i++) { const a = Math.round(Math.sin(t * (2.6 + go * 3) - i * .7) * i * (.13 + go * .1)), droop = Math.round(i * i * .06 * (1 - go)); for (let j = 0; j < 5 - i * .45; j++) pt(-1 - i, -59 + j + a + droop, j === 1 ? H('#ffd3dc') : H('#ee7d92')); } pt(0, -60, C.warm);
      for (let i = 9; i < 23; i++) { pt(i, -10, H('#f2a8dc')); pt(i, -9, H('#c97ab8')); } // a cushion for the cat
      if (o.rider) { const [a, b] = at(15, -10); o.rider(a, b, way > 0); }
      // hull
      for (let dx = -27; dx <= 29; dx++) { const a = deck(dx), b = Math.min(keel(dx), 1); for (let dy = a; dy <= b; dy++) { const k = dy - a, near = Math.max(0, 1 - Math.hypot(dx - 29, (dy + 16) * 1.1) / 34) * lamp; let c = k === 0 ? H('#f3d9bd') : k === 1 ? H('#c99c8a') : k % 3 === 1 ? H('#6e4660') : dy > -2 ? H('#7a4d62') : k > 5 ? H('#94606a') : H('#ab7473'); if (o.snow && k === 0 && h2(dx, 3) > .3) c = H('#f4f9ff'); if (near > .06) c = mix(c, lampc, near * .5); pt(dx, dy, c); } }
      for (let dx = -8; dx <= 5; dx++) { const a = deck(dx); for (let j = -1; j < 6 + (dx & 1); j++) pt(dx, a + j, [H('#c3a2ff'), H('#e9dcff'), H('#c3a2ff'), H('#9a7be0')][(dx + 12) % 5 ? (j + 1) % 4 : 1]); } // the blanket hanging over the side
      for (let dx = -25; dx <= 26; dx++) if ((dx * 5 + Math.floor(t * 3)) % 7 < 3) { const [X] = at(dx, 0); B(X, y + 2, C.foam2, .55); B(X, y + 1, C.foam, .3); }
      // a lantern on the bow, to lead the way
      for (let j = 10; j < 26; j++) pt(26, -j, wood2); for (let i = 26; i < 31; i++) pt(i, -26, wood2); const sw = Math.round(Math.sin(t * 1.7) * (.6 + go * 1.2)), [LX, LY] = at(31, -25); for (let j = 0; j < 7; j++) for (let i = -2; i <= 2; i++) { if ((j === 0 || j === 6) && Math.abs(i) === 2) continue; P(LX + sw + i, LY + j, j === 0 || j === 6 || Math.abs(i) === 2 ? H('#4a3352') : lamp > .15 ? (i || j < 3 ? lampc : C.white) : H('#8d7fb5')); }
      if (lamp > .03) { const f = lamp * (.9 + .1 * Math.sin(t * 6) * Math.sin(t * 2.7)); glow(LX + sw, LY + 3, 17, lampc, .62 * f); for (let j = 3; j < 16; j++) if ((j + Math.floor(t * 3)) % 3) for (let i = -2; i <= 2; i++) B(LX + i + Math.round(Math.sin(j + t * 2)), y + j, lampc, .42 * f * (1 - j / 16)); }
    }
    // The dock leads from the shore out to the boat. Cold places leave snow on it.
    G.dock = (d, st = {}) => {
      const n = d.y0 - d.y1, w = y => 8 + 5 * (y - d.y1) / n, X = y => d.x + (y - d.y1) * .1, wood = (st.wood || ['#a07fc0', '#7f5fa8', '#6b4f93', '#49366f']).map(H), ice = H('#f1f7ff'), ice2 = H('#bfd5f2'), post = (x, y, h) => { for (let j = 0; j < h; j++) { P(x, y - j, wood[j > h - 2 ? 0 : 2]); P(x + 1, y - j, wood[3]); } if (st.snow) { P(x, y - h, ice); P(x + 1, y - h, ice); P(x, y - h - 1, ice); } };
      for (const y of [d.y1 + 1, Math.round(d.y1 + n * .45)]) for (const s of [-1, 1]) { const x = Math.round(X(y) + s * w(y)) - (s < 0 ? 0 : 1); for (let j = 0; j < 8; j++) if ((j + Math.floor(G.t * 2)) % 3) B(x + Math.round(Math.sin(j + G.t * 2) * .7), y + j + 3, wood[3], .7 - j * .07); }
      for (let y = d.y1; y <= d.y0; y++) { const k = Math.round(w(y)), x = Math.round(X(y)), r = y - d.y1, pl = Math.floor(r / 4); for (let i = -k; i <= k; i++) { let c = wood[h2(pl, 5) > .6 ? 2 : 1]; if (r % 4 === 0 && h2(i, pl) > .35) c = wood[0]; if (r % 4 === 3) c = mix(wood[2], wood[3], .7); if (h2(i + 7, pl * 3) > .95) c = wood[2]; if (Math.abs(i) === k - 1 && r % 4 === 1) c = wood[3]; if (st.snow) { const q = h2(i + 90, pl); const e = k - 1.6 - 2 * noise(y * .22, i < 0 ? 3 : 8); if (Math.abs(i) > e) c = Math.abs(i) > e + 1 ? ice : ice2; else if (noise(i * .3 + 4, y * .24) > .72) c = q > .5 ? ice2 : ice; } P(x + i, y, c); } if (r < n * .7) { P(x - k, y + 1, wood[3]); P(x + k, y + 1, wood[3]); } }
      for (const y of [d.y1 + 2, Math.round(d.y1 + n * .5), d.y0 - 2]) for (const s of [-1, 1]) post(Math.round(X(y) + s * (w(y) + 1)) - (s < 0 ? 1 : 0), y, 6);
      const q = Math.sin(G.t * .9) * 1.2; for (let i = 0; i <= 10; i++) P(d.x - 8 + i * .1, d.y1 - 3 - i * .7 + Math.sin(i / 10 * Math.PI) * (2 + q * .4), H('#d9c3b4')); // the rope
    };
    G.dockAt = (d, u) => { const y = d.y0 + (d.y1 - d.y0) * u; return [d.x + (y - d.y1) * .1, y]; };
    G.sign = (x, y, st = {}) => { const a = H(st.wood?.[0] || '#a07fc0'), b = H(st.wood?.[1] || '#7f5fa8'), d = H(st.wood?.[3] || '#49366f'); for (let j = 0; j < 8; j++) { P(x + 8, y - j, d); P(x + 9, y - j, b); } for (let j = 0; j < 8; j++) for (let i = 0; i < 18; i++) if (!((i === 0 || i === 17) && (j === 0 || j === 7))) P(x + i, y - 15 + j, j === 0 ? a : j === 7 ? d : b); for (const [i, j, w] of [[3, 2, 3], [7, 2, 5], [13, 2, 2], [4, 4, 4], [9, 4, 5]]) for (let k = 0; k < w; k++) P(x + i + k, y - 15 + j, H('#fff3d6')); if (st.snow) for (let i = 0; i < 18; i++) { P(x + i, y - 16, H('#f1f7ff')); if (i % 5 < 3) P(x + i, y - 17, H('#f1f7ff')); if (i % 7 === 2) P(x + i, y - 15, H('#bfd5f2')); } };
    return { draw, seat: (x, y, dir) => [x + dir * 15, y - 10] };
  };
})();
