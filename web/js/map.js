// The map of the islands, seen from high above on a clear night. Everything that glows, floats or sails on it stands for
// something real: a boat with a light is an agent at work, a bright lighthouse is an answer waiting, a bottle is a new find.
(() => {
  const MT = window.MT, S = MT.store, h = MT.h, ic = MT.icon, C = MT.compose, calm = () => S.prefs.motion === 'still' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minis = {}, mini = env => minis[env] || (minis[env] = (MT.env[env] || MT.env.cove).mini(MT.G));
  let M = null;

  // ---------- what is happening where ----------
  const runIsle = r => S.isleOf({ island: r.island });
  function news(id) {
    const rs = MT.runs.list.filter(r => runIsle(r) === id && !MT.quiet.has(r.id));
    return { busy: rs.filter(r => r.status === 'running'), back: rs.filter(r => !r.seen && r.status === 'done'), ask: rs.filter(r => r.status === 'waiting' || (!r.seen && r.status === 'failed')), mail: S.prompts().filter(p => p.inbox && !p.trashed && !p.archived && S.isleOf(p) === id).length };
  }

  // ---------- drawing ----------
  function base() { // the open sea, painted once for this size
    const { w, hh } = M, G = MT.G, { hex, mix, fbm, bay, h2 } = G, sea = ['#141a52', '#1a2464', '#212e76', '#293a88', '#334a9a', '#3f5cac'].map(hex), cold = ['#122650', '#173564', '#1e4478', '#28558c', '#3568a0', '#457cb2'].map(hex), px = new Uint32Array(w * hh);
    for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
      const n = fbm(x * .014 + 3, y * .026 + 1), swell = Math.sin(x * .05 + y * .13 + n * 9) * .035, edge = Math.min(x, w - x, (hh - y) * 1.2, y * 1.2) / Math.min(w, hh), v = Math.max(0, Math.min(4.99, (n * 1.5 - .22 + swell) * 5 * Math.min(1, .5 + edge * 2.2))), i = Math.floor(v + (bay(x, y) - .5) * .9), k = Math.max(0, Math.min(1, (x / w - y / hh) * 1.1 + .42)), a = Math.max(0, Math.min(5, i)); px[y * w + x] = mix(sea[a], cold[a], Math.round(k * 5 + (bay(x, y) - .5) * .8) / 5);
    }
    G.into(px, w, hh, () => { // a few rocks and reefs that belong to nobody
      for (let i = 0; i < Math.round(w * hh / 16000); i++) { const x = Math.round(16 + h2(i, 41) * (w - 32)), y = Math.round(16 + h2(i, 42) * (hh - 32)), r = 2 + Math.round(h2(i, 43) * 2); for (let j = -r; j <= 1; j++) for (let k = -r * 1.5; k <= r * 1.5; k++) if ((k / 1.5) ** 2 + j * j < r * r) G.P(x + k, y + j, hex(k + j < -r * .7 ? '#8a93d6' : k < 1 ? '#5660ac' : '#3c4488')); for (let k = -r * 2; k <= r * 2; k++) if (k % 3) G.B(x + k, y + 2, hex('#bfd6f8'), .5); }
    });
    return px;
  }
  function shoals(o) { // shallow water around an island, a little brighter with every step toward the beach
    const e = mini(o.env); if (e.shoals) return e.shoals; const G = MT.G, w = e.rx * 2 + 58, q = e.ry * 2 + 44, m = new Uint8Array(w * q);
    for (let y = 0; y < q; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2), dy = (y - q / 2), a = Math.atan2(dy / e.ry, dx / e.rx), n = (G.noise(Math.cos(a) * 2.6 + 3, Math.sin(a) * 2.6 + 3) - .5) * .55, d = Math.min(Math.hypot(dx / e.rx, dy / e.ry), 9) + n; m[y * w + x] = d < 1.14 ? 3 : d < 1.32 + (G.bay(x, y) - .5) * .06 ? 2 : d < 1.6 + (G.bay(x, y) - .5) * .14 ? 1 : 0; }
    return e.shoals = { w, q, m, c: e.shoal.map(G.hex) };
  }
  const BOAT = ['......s......', '.....ss......', '....sss......', '...ssssm.....', '..sssssm.....', '..sssssm..l..', '.ssssssm..l..', '.......mk....', 'wwwwwwwwwwww.', '.bbbbbbbbbb..', '..dddddddd...'], WORK = ['...s...', '..ss...', '.sssm..', 'ssssm..', '....m.l', 'wwwwwww', '.ddddd.'];
  const place = o => [Math.round(14 + o.x * (M.w - 28)), Math.round(12 + o.y * (M.hh - 24))];
  // On a phone the sea is tall and narrow, so the islands line up in two columns. Where they really lie is not touched.
  const tall = () => M.w < 300 && M.hh > M.w; function line2(l) { const rows = Math.ceil(l.length / 2); for (let i = 0; i < l.length; i += 2) { const two = l.slice(i, i + 2).sort((a, b) => a.x - b.x), y = (i / 2 + .62) / (rows + .2); two.forEach((o, k) => { o.x = l.length === 1 ? .5 : k ? .76 : .24; o.y = y + (k ? .035 : -.01); }); } return l; }
  function berth(o) { const [x, y] = place(o), e = mini(o.env); return [x + e.dock[0] - e.cx, y + e.dock[1] - e.cy]; }
  const along = (a, b, k) => { const mx = (a[0] + b[0]) / 2 + (b[1] - a[1]) * .16, my = (a[1] + b[1]) / 2 - (b[0] - a[0]) * .16, u = 1 - k; return [u * u * a[0] + 2 * u * k * mx + k * k * b[0], u * u * a[1] + 2 * u * k * my + k * k * b[1]]; };

  function draw(t) {
    const G = MT.G, { P, B, D, glow, hex, h2, noise, C: K } = G, { w, hh, buf } = M, now = M.isles, still = calm(); buf.set(M.base);
    G.into(buf, w, hh, () => {
      // currents
      for (let i = 0; i < 5; i++) { const y0 = hh * (.14 + i * .19), ph = i * 40; for (let x = 8; x < w - 8; x++) { const q = (x - t * (3 + i % 2 * 2) + ph + 4000) % 74; if (q < 20) B(x, y0 + Math.sin(x * .025 + i * 1.7) * hh * .05, hex('#6f8fe0'), .3 * Math.sin(q / 20 * Math.PI)); } }
      for (let i = 0; i < w * hh / 2600; i++) { const cyc = t * .16 + h2(i, 1), n = Math.floor(cyc), q = cyc - n, x = h2(i, n * 7 + 2) * w, y = h2(i, n * 7 + 3) * hh, a = Math.sin(q * Math.PI) * .6, r = 2 + Math.floor(h2(i, 4) * 3); for (let k = -r; k <= r; k++) B(x + k + q * 4, y + (k * k > r * r * .4 ? 1 : 0), hex('#9fb8f2'), a); }
      const at = now.find(o => o.id === S.at), to = now.find(o => o.id === (M.go?.id || M.over)), trip = at && to && to !== at;
      if (trip) { // the way there runs behind the land
        const a = berth(at), b = berth(to), n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 6; M.line = Math.min(1, (M.line || 0) + .05); for (let i = 1; i < n * M.line; i++) { const [X, Y] = along(a, b, i / n); if (!M.go || i / n > M.go.k) { P(X, Y, K.warm); B(X + 1, Y, K.warm, .6); } }
      } else M.line = 0;
      for (const o of now) { // the islands, back to front
        const [x, y] = place(o), e = mini(o.env), sh = shoals(o), s = e.s, held = M.held === o.id, up = held ? 3 : 0, br = Math.sin(t * .9 + o.x * 9) * .5 + .5, x0 = x - (sh.w >> 1), y0 = y - (sh.q >> 1);
        for (let j = 0; j < sh.q; j++) for (let i = 0; i < sh.w; i++) { const v = sh.m[j * sh.w + i]; if (v) B(x0 + i, y0 + j, sh.c[3 - v], v === 3 ? .8 : v === 2 ? .5 + br * .08 : .26 + br * .06); }
        for (let a = 0; a < 90; a++) { const an = a / 90 * 6.283, r = 1.2 + .05 * Math.sin(t * .8 + a * .4) + (noise(Math.cos(an) * 2.6 + 3, Math.sin(an) * 2.6 + 3) - .5) * -.5; if (noise(a * .22, t * .35 + o.x * 9) > .42) B(x + Math.cos(an) * e.rx * r, y + Math.sin(an) * e.ry * r, hex(e.foam), .75); }
        G.stamp(s, x - e.cx, y - e.cy - up); const lit = G.palLamp(o), act = M.news[o.id];
        for (const [lx, ly, r] of e.lights) glow(x - e.cx + lx, y - e.cy + ly - up, r, lit, .5 + .08 * Math.sin(t * 4 + lx));
        if (e.chimney) for (let k = 0; k < 6; k++) { const q = (k / 6 + t * .13) % 1; for (let i = 0; i < 1 + q * 2; i++) B(x - e.cx + e.chimney[0] + q * 7 + i + Math.sin(q * 5 + t) * 1.2, y - e.cy + e.chimney[1] - q * 13 - up, hex('#e6eeff'), .65 * (1 - q)); }
        if (e.snow && !still) for (let k = 0; k < 9; k++) { const q = (h2(k, 6) + t * (.12 + h2(k, 7) * .08)) % 1; B(x - 38 + h2(k, 8) * 76 + Math.sin(t + k) * 2, y - 40 + q * 50, K.white, .8 * Math.sin(q * Math.PI)); }
        if (M.over === o.id || M.drop === o.id) for (let a = 0; a < 120; a++) { const an = a / 120 * 6.283; if ((a + Math.floor(t * 8)) % 8 < 5) B(x + Math.cos(an) * e.rx * 1.42, y + Math.sin(an) * e.ry * 1.6, K.warm, M.drop === o.id ? 1 : .8); }
        const bx = x - e.cx + e.beam[0], by = y - e.cy + e.beam[1] - up;
        if (act.back.length) { glow(bx, by, 13 + Math.round(2 * Math.sin(t * 2.2)), K.warm, .75); for (let s = 0; s < 2; s++) { const an = t * .5 + s * Math.PI; for (let k = 5; k < 34; k++) for (let j = -k * .12; j <= k * .12; j++) D(bx + Math.cos(an) * k - Math.sin(an) * j, by + (Math.sin(an) * k + Math.cos(an) * j) * .45, K.warm, .42 * (1 - k / 34), 4); } }
        const [qx, qy] = berth(o); if (act.ask.length) { const on = .5 + .5 * Math.sin(t * 3.2), X = qx + 15, Y = qy - 6; for (let j = 0; j < 9; j++) P(X, Y + j, hex('#3b356f')); P(X - 1, Y - 1, hex('#3b356f')); P(X + 1, Y - 1, hex('#3b356f')); P(X, Y - 1, on > .4 ? hex('#fff0d0') : hex('#c77f9c')); P(X, Y, on > .4 ? hex('#ffb3c6') : hex('#8f5f8f')); glow(X, Y, 9, hex('#ffa9bd'), .85 * on); }
        if (act.mail) { const X = x + Math.round(e.rx * .98), Y = y + Math.round(e.ry * 1.05 + Math.sin(t * 1.5) * 1.1); for (const [i, j, c] of [[0, 0, '#dff9ff'], [1, 0, '#a8e6ea'], [2, 0, '#a8e6ea'], [3, 0, '#dff9ff'], [0, 1, '#7fc7d6'], [1, 1, '#ffe9c9'], [2, 1, '#ffe9c9'], [3, 1, '#7fc7d6'], [4, 0, '#a8e6ea'], [5, -1, '#d9a679'], [4, -1, '#a8e6ea']]) P(X + i, Y + j, hex(c)); for (let k = -2; k < 8; k++) if ((k + Math.floor(t * 3)) % 3) B(X + k, Y + 2, K.foam, .7); glow(X + 2, Y, 7, hex('#a8f0ea'), .4); }
        act.busy.slice(0, 4).forEach((r, k) => { const an = t * .16 + k * 1.7 + o.x * 5, X = x + Math.cos(an) * e.rx * 1.62, Y = y + Math.sin(an) * e.ry * 1.9 + Math.sin(t * 2 + k) * .6, sail = hex(MT.agents.get(r.agent).provider.color), f = Math.sin(an) > 0; WORK.forEach((row, j) => { for (let i = 0; i < 7; i++) if (row[i] !== '.') P(X + (f ? i : 6 - i) - 3, Y + j - 6, row[i] === 's' ? sail : hex({ m: '#5f4056', l: '#ffe0a0', w: '#c99c8a', d: '#7a4d62' }[row[i]])); }); glow(X + (f ? 3 : -3), Y - 2, 6, K.warm, .7); for (let q = 1; q < 7; q++) B(X - (f ? 1 : -1) * (-3 - q), Y + 1 + (q & 1), K.foam2, .6 - q * .08); });
      }
      if (M.lost) { const [x, y] = place(M.lost), a = still ? .8 : .55 + .35 * Math.sin(t * .5); glow(x, y, 15, hex('#ffe79a'), .5 * a); for (let i = 0; i < 16; i++) { const f = still ? 1 : Math.sin(t * (.6 + h2(i, 5) * .8) + i * 2); if (f > .1) B(x + (h2(i, 6) - .5) * 28 + Math.sin(t * .3 + i) * 2, y + (h2(i, 7) - .5) * 18, hex(i % 3 ? '#ffe79a' : '#d9ff9e'), f); } }
      if (!still) { life(t); }
      // the way there
      if (at) {
        const a = berth(at); let p = a, k = 0, dir = 1; if (trip) { const b = berth(to); if (M.go) { k = M.go.k; p = along(a, b, k); } dir = b[0] < a[0] ? -1 : 1; if (!M.go) { const [X, Y] = b; for (const [i, j] of [[-2, -2], [-1, -1], [0, 0], [1, 1], [2, 2], [2, -2], [1, -1], [-1, 1], [-2, 2]]) P(X + i, Y + j, hex('#ff9ebb')); } }
        const X = Math.round(p[0]) - 6, Y = Math.round(p[1] + Math.sin(t * 1.6) * .8) - 9, sail = hex((MT.SAILS[at.sail] || MT.SAILS.cream)[1]), sail2 = hex((MT.SAILS[at.sail] || MT.SAILS.cream)[2]); for (let i = -2; i < 14; i++) if ((i + Math.floor(t * 3)) % 3) B(X + i, Y + 11, K.foam2, .7);
        BOAT.forEach((row, j) => { for (let i = 0; i < 13; i++) if (row[i] !== '.') P(X + (dir > 0 ? i : 12 - i), Y + j, row[i] === 's' ? (i < 4 ? sail2 : sail) : hex({ m: '#8a5f6a', k: '#15173f', l: '#ffe9b8', w: '#f3d9bd', b: '#ab7473', d: '#7a4d62' }[row[i]])); }); P(X + (dir > 0 ? 8 : 4), Y + 6, K.cat); P(X + (dir > 0 ? 9 : 3), Y + 7, K.cat); glow(X + (dir > 0 ? 10 : 2), Y + 5, 8, G.palLamp(at), .65);
      }
      if (M.ghost) { const e = mini('cove'), [x, y] = M.ghost; for (let a = 0; a < 80; a++) { const an = a / 80 * 6.283; if ((a + Math.floor(t * 6)) % 6 < 4) B(x + Math.cos(an) * e.rx * .8, y + Math.sin(an) * e.ry * .9, K.warm, .9); } }
      if (!still) sky(t); rose(t); frame();
    });
    if (M.fade > 0) { const from = M.from; M.fade -= M.dt / .55; const p = 1 - M.fade; for (let y = 0, i = 0; y < hh; y++) for (let x = 0; x < w; x++, i++) if (G.bay(x, y) > p) buf[i] = from ? from[i] : 0; }
    M.cx.putImageData(M.img, 0, 0);
  }
  // Life that has nothing to do with work.
  function life(t) {
    const G = MT.G, { P, B, hex, h2 } = G, { w, hh } = M;
    for (let i = 0; i < 2; i++) { const q = t * (.017 + i * .006) + i * 2.4, X = w * (.5 + .42 * Math.cos(q)), Y = hh * (.5 + .4 * Math.sin(q * 1.3 + i)), d = Math.sin(q) > 0 ? -1 : 1; for (const [a, b, c] of [[0, -4, 0], [0, -3, 0], [-1, -3, 0], [0, -2, 0], [-1, -2, 0], [-2, -2, 0], [-3, 0, 1], [-2, 0, 1], [-1, 0, 1], [0, 0, 1], [1, 0, 1], [2, 0, 1], [-1, 1, 1], [0, 1, 1], [1, 1, 1], [1, -1, 1], [1, -2, 1]]) P(X + a * d, Y + b, hex(c ? '#5a4f96' : '#dfe6ff')); for (let k = 3; k < 9; k++) B(X - d * k, Y + 1, hex('#bfd6f8'), .5 - k * .05); }
    const n = Math.floor(t / 38), q = (t / 38 - n) * 38 / 7; if (q < 1 && t > 6) { const X = w * (.2 + .6 * h2(n, 3)), Y = hh * (.2 + .6 * h2(n, 5)), up = Math.sin(q * Math.PI); for (let i = -11; i <= 11; i++) { const H = up * 5 * Math.sqrt(Math.max(0, 1 - (i / 11) ** 2)); for (let j = 0; j < H; j++) P(X + i + q * 14, Y - j, hex(j > H - 1.2 ? '#6d8fd8' : '#232c6c')); if (H > 0 && (i + Math.floor(t * 4)) % 3) B(X + i + q * 14, Y + 1, hex('#bfd6f8'), .7); } if (q > .3 && q < .6) for (let i = 0; i < 9; i++) { const v = (h2(i, 3) + t) % 1; B(X + 6 + q * 14 + (h2(i, 4) - .5) * 5 * v, Y - 5 - Math.sin(v * 3.1) * 7, hex('#f2f8ff'), .8 * (1 - v)); } }
  }
  function sky(t) {
    const G = MT.G, { B, D, hex, noise } = G, { w, hh } = M, dark = hex('#0a0d34');
    for (let i = 0; i < 3; i++) { const r = 34 + i * 9, X = ((t * (2.2 + i * .5) + i * 260) % (w + 240)) - 120, Y = hh * (.2 + i * .29); for (let y = -r * .42; y < r * .42; y++) for (let x = -r; x < r; x++) { const d = Math.hypot(x / r, y / (r * .42)) + (noise(x * .09 + i * 7, y * .16) - .5) * .7; if (d < 1) D(X + x, Y + y, dark, .3 * Math.min(1, (1 - d) * 3), 3); } }
    const n = Math.floor(t / 29), q = (t / 29 - n) * 29 / 13; if (q < 1) for (let i = 0; i < 7; i++) { const X = -20 + (w + 60) * q - (i + 1 >> 1) * 8, Y = hh * (.28 + .4 * G.h2(n, 9)) - q * 24 + (i + 1 >> 1) * 4 * (i % 2 ? 1 : -1), f = Math.sin(t * 7 + i) > 0; for (const [a, b] of f ? [[-2, -1], [-1, 0], [0, 0], [1, 0], [2, -1]] : [[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]]) { B(X + a, Y + b, hex('#f2f6ff'), .95); B(X + a - 3, Y + b + 9, dark, .3); } }
  }
  function rose(t) {
    const { P, B, hex } = MT.G, { w, hh } = M, X = w - 28, Y = hh - 28, a = hex('#dfe6ff'), b = hex('#8d86dc'), g = hex('#5a57ab'); for (let i = 0; i < 100; i++) { const an = i / 100 * 6.283; B(X + Math.cos(an) * 15, Y + Math.sin(an) * 15, g, i % 25 < 2 ? 1 : .75); if (i % 2) B(X + Math.cos(an) * 12, Y + Math.sin(an) * 12, g, .5); }
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + Math.PI / 4; for (let r = 2; r < 9; r++) P(X + Math.cos(an) * r, Y + Math.sin(an) * r, g); } const sway = Math.sin(t * .8) * .16 + Math.sin(t * .37) * .1; for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + (k % 2 ? 0 : sway * .0) - Math.PI / 2; for (let r = 1; r < 13; r++) { const q = 2.6 * (1 - r / 13); for (let j = -q; j <= q; j++) P(X + Math.cos(an) * r - Math.sin(an) * j, Y + Math.sin(an) * r + Math.cos(an) * j, j < 0 ? a : b); } }
    for (let r = -8; r < 11; r++) { const an = -Math.PI / 2 + sway; for (let j = -.6; j <= .6; j += .6) P(X + Math.cos(an) * r + j, Y + Math.sin(an) * r, r > 0 ? hex('#ff9ebb') : hex('#fff3d6')); } P(X, Y, hex('#ffd9a0')); for (const [i, j] of [[-2, 0], [-2, 1], [-2, 2], [-2, 3], [-1, 1], [0, 2], [1, 0], [1, 1], [1, 2], [1, 3]]) P(X + i + .5, Y - 22 + j, hex('#fff3d6'));
  }
  function frame() { const { B, hex } = MT.G, { w, hh } = M, c = hex('#8d86dc'); for (let x = 5; x < w - 5; x++) { B(x, 4, c, .5); B(x, hh - 5, c, .5); if (x % 16 < 8) { B(x, 6, c, .35); B(x, hh - 7, c, .35); } } for (let y = 5; y < hh - 5; y++) { B(4, y, c, .5); B(w - 5, y, c, .5); if (y % 16 < 8) { B(6, y, c, .35); B(w - 7, y, c, .35); } } }

  // ---------- the parts you can reach ----------
  const plural = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many || one + 's'}`;
  function peek(o) { // a small look at what is there, only while you point at it
    if (o.secret) return [h('h3', {}, o.name), h('p', {}, 'An old tree, a pond and a bench'), o.note?.trim() && h('p.dimmer', {}, o.note.trim().slice(0, 80)), h('div.acts', {}, o.id === S.at ? h('span', {}, 'You are here') : h('button.mini', { title: 'Arrive without sailing', onclick: e => { e.stopPropagation(); leave(o.id, 'instant'); } }, 'Go at once'))].filter(Boolean);
    const ps = S.prompts().filter(p => !p.trashed && !p.archived && S.has(p, o.id)), fs = S.folders().filter(f => S.hasFolder(f.id, o.id)).length, a = M.news[o.id], here = o.id === S.at, last = S.prompt(M.ctx.memory(o.id).open), name = r => MT.agents.get(r.agent).name;
    const line = (icon, text, fn) => h('button.it', { onclick: e => { e.stopPropagation(); fn(); } }, icon, h('span', {}, text)), look = r => { close(); M_ctx.read(r.id); };
    return [h('h3', {}, o.name), h('p', {}, ps.length ? plural(ps.length, 'prompt') + (fs ? ` in ${plural(fs, 'folder')}` : '') : 'Nothing here yet'), o.about?.trim() && h('p.dimmer', {}, o.about.trim().slice(0, 90)),
      ...a.ask.slice(0, 2).map(r => line(MT.picto(r.agent, 24), `${name(r)} needs you`, () => look(r))), ...a.back.slice(0, 2).map(r => line(MT.picto(r.agent, 24), `${name(r)} is back`, () => look(r))), ...a.busy.slice(0, 2).map(r => line(MT.picto(r.agent, 24), `${name(r)} is at sea`, () => look(r))), a.mail > 0 && h('p.row2', {}, ic('bottle', 1.5), plural(a.mail, 'new bottle')), last && !last.trashed && h('p.row2', {}, ic('star', 1), C.named(last).slice(0, 34)),
      !M.carry && h('div.acts', {}, here ? h('span', {}, 'You are here') : h('button.mini', { title: 'Arrive without sailing', onclick: e => { e.stopPropagation(); leave(o.id, 'instant'); } }, 'Go at once'), h('button.sq', { title: `Options for ${o.name}`, 'aria-label': `Options for ${o.name}`, onclick: e => { e.stopPropagation(); M.ctx.menu(e.currentTarget, o); } }, ic('dots')))].filter(Boolean);
  }
  let M_ctx = null;
  function lay() { // buttons on top of the drawing, so the map works with a keyboard and a screen reader too
    const s = M.s, had = document.activeElement?.closest?.('.isle')?.dataset.id;
    M.box.replaceChildren(...M.isles.map(o => {
      const e = mini(o.env), [x, y] = place(o), a = M.news[o.id], says = [o.id === S.at && 'you are here', a.ask.length && 'an agent needs you', a.back.length && `${plural(a.back.length, 'answer')} waiting`, a.busy.length && `${plural(a.busy.length, 'agent')} at work`, a.mail && plural(a.mail, 'new bottle')].filter(Boolean).join(', ');
      const el = h('div.isle.zone', { 'data-id': o.id, 'data-name': o.name }), hot = h('button.hot', { 'aria-label': `${M.carry ? 'Send to ' : ''}${o.name}${says ? ', ' + says : ''}`, onclick: () => { if (M.slid) return; M.carry ? give(o.id) : leave(o.id); }, onfocus: () => over(o.id), onblur: () => { if (el.isConnected && M?.over === o.id && !el.matches(':hover')) over(null); } }), card = h('div.panel.peek' + (o.y > .52 ? '.above' : ''), {}, peek(o));
      el.style.cssText = `left:${(x - e.rx - 6) * s}px;top:${(y - e.cy + 6) * s}px;width:${(e.rx * 2 + 12) * s}px;height:${(e.cy + e.ry - 2) * s}px`; if (x * s < 170) card.classList.add('west'); if (x * s > M.w * s - 170) card.classList.add('east');
      el.append(hot, card); el.addEventListener('pointerenter', () => { if (!M.held) over(o.id); }); el.addEventListener('pointerleave', () => { if (!M.held && M.over === o.id) over(null); }); slide(hot, o); el.zone = { ok: d => !o.secret && !!(d.prompt || d.folder || d.many), drop: d => M.ctx.give(d, o.id, () => plane(o.id)) }; return el;
    }), ...(M.lost ? [spark()] : [])); if (had) M.box.querySelector(`[data-id="${had}"] .hot`)?.focus({ preventScroll: true }); for (const el of M.box.children) el.classList.toggle('look', el.dataset.id === M.over);
  }
  function spark() { const [x, y] = place(M.lost), b = h('button.spark', { 'aria-label': 'Something glimmers here', onclick: () => leave(M.lost.id) }); b.style.cssText = `left:${(x - 17) * M.s}px;top:${(y - 12) * M.s}px;width:${34 * M.s}px;height:${24 * M.s}px`; return b; }
  const over = id => { if (!M || M.over === id) return; M.over = id; M.line = 0; for (const el of M.box.children) el.classList.toggle('look', el.dataset.id === id); };
  function slide(hot, o) { // drag an island to another part of the sea
    hot.addEventListener('pointerdown', e => { if (e.button || M.carry || M.small || tall()) return; const x0 = e.clientX, y0 = e.clientY, a = o.x, b = o.y; M.slid = false;
      const move = m => { const dx = m.clientX - x0, dy = m.clientY - y0; if (!M.held && Math.hypot(dx, dy) < 7) return; M.held = o.id; M.slid = true; const edge = 46 / M.w, low = 34 / M.hh; o.x = Math.max(edge, Math.min(1 - edge, a + dx / M.s / (M.w - 28))); o.y = Math.max(low + .06, Math.min(1 - low, b + dy / M.s / (M.hh - 24))); const el = hot.parentNode, z = mini(o.env), [x, y] = place(o); el.style.left = (x - z.rx - 6) * M.s + 'px'; el.style.top = (y - z.cy + 6) * M.s + 'px'; el.classList.add('held'); };
      const end = u => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); if (!M?.held) return; M.held = null; if (u.type === 'pointerup') S.putIsle({ id: o.id, x: +o.x.toFixed(4), y: +o.y.toFixed(4) }); setTimeout(() => { if (M) { M.slid = false; refresh(); } }, 0); };
      addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); });
  }
  function bar() {
    const put = S.isles(true).filter(o => o.archived), kids = [];
    if (M.carry) kids.push(h('div.panel.ask', {}, h('span', {}, `Where should ${M.carry.name} go?`), h('div.switch', {}, [['move', 'Move'], ['copy', 'Copy'], ['share', 'Show on both']].map(([v, n]) => h('button' + (M.carry.how === v ? '.on' : ''), { 'aria-pressed': String(M.carry.how === v), onclick: () => { M.carry.how = v; bar(); } }, n)))));
    if (M.ghost !== undefined) kids.push(h('div.panel.ask', {}, h('span', {}, 'Choose a quiet spot for the new island'), h('button.mini', { onclick: () => { const p = free(); M.ghost = undefined; M.ctx.found(p[0], p[1]); } }, 'Pick one for me')));
    M.top.replaceChildren(...kids); M.low.replaceChildren(...(M.small ? [] : [!M.carry && M.ghost === undefined && h('button.round', { title: 'New island', 'aria-label': 'New island', onclick: () => { M.ghost = null; bar(); M.top.querySelector('button')?.focus(); } }, ic('plus')), !M.carry && put.length > 0 && h('button.mini', { onclick: e => M.ctx.shelf(e.currentTarget, put) }, `${put.length} put away`)].filter(Boolean)));
  }
  function free() { let best = [.5, .5], far = -1; for (let i = 0; i < 160; i++) { const x = .12 + Math.random() * .76, y = .22 + Math.random() * .62, d = Math.min(...S.isles().map(o => Math.hypot((o.x - x) * 1.6, o.y - y)), Math.hypot((.95 - x) * 1.6, .92 - y) + .08); if (d > far) { far = d; best = [x, y]; } } return best; }
  function refresh() { if (!M) return; if (M.held) return; const hid = S.isle(S.HOLLOW), all = M.carry || M.small ? S.isles() : [...S.isles(), ...(hid.found ? [hid] : [])]; M.isles = all.sort((a, b) => a.y - b.y); M.lost = M.carry || M.small || hid.found || M.ghost !== undefined ? null : hid; if (tall()) { line2(M.isles); if (M.lost) M.lost = { ...hid, x: .42, y: .95 }; } M.news = Object.fromEntries(M.isles.map(o => [o.id, news(o.id)])); lay(); bar(); }

  function size() {
    const r = M.el.getBoundingClientRect(), s = M.small ? 2 : r.width < 620 ? Math.min(2, MT.scene.scale) : MT.scene.scale; M.s = s; M.w = Math.ceil(r.width / s); M.hh = Math.ceil(r.height / s); M.cv.width = M.w; M.cv.height = M.hh; M.cv.style.width = M.w * s + 'px'; M.cv.style.height = M.hh * s + 'px'; M.cx = M.cv.getContext('2d'); M.img = M.cx.createImageData(M.w, M.hh); M.buf = new Uint32Array(M.img.data.buffer); M.base = base(); refresh();
  }
  function plane(id, then) { const o = M?.isles.find(x => x.id === id); if (!o) return then?.(); M.go = null; MT.sound.star?.(); setTimeout(() => { close(); then?.(); }, calm() ? 0 : 420); }
  const give = id => M.ctx.give(M.carry.what, id, () => plane(id), M.carry.how);
  function leave(id, how) {
    if (M.go) return; if (id === S.at) return close(); const ctx = M.ctx; if (how === 'instant' || calm()) { close(true); return ctx.travel(id, how); }
    over(null); M.go = { id, k: 0 }; M.el.classList.add('going'); const t0 = performance.now(), run = n => { if (!M?.go) return; const q = Math.min(1, (n - t0) / 650); M.go.k = q * q * .34; if (q < 1) return requestAnimationFrame(run); close(true); ctx.travel(id); }; requestAnimationFrame(run);
  }

  function open(ctx, o = {}) {
    if (M) return close(); M_ctx = ctx; const cv = h('canvas', { 'aria-hidden': 'true' }), box = h('div.isles', {}), top = h('div.maptop', {}), low = h('div.maplow', {}), el = h('div' + (o.small ? '.small' : ''), { id: 'map', role: 'dialog', 'aria-label': 'Map of your islands' }, cv, box, top, low, !o.small && h('button.round.shut', { title: 'Close (Esc)', 'aria-label': 'Close the map', onclick: () => close() }, ic('x')));
    M = { ctx, el, cv, box, top, low, small: !!o.small, carry: o.carry ? { how: 'move', ...o.carry } : null, news: {}, isles: [], t0: performance.now() - 7000, last: 0, fade: 0, was: document.activeElement }; document.body.append(el); document.body.classList.toggle('mapping', !o.small);
    size(); if (!o.small) { MT.scene.pause(true); if (!calm() && MT.G.buf.length === M.buf.length) { M.from = MT.G.buf.slice(); M.fade = 1; } }
    M.dt = 0; draw(7); // never blank, even while the window is covered
    el.addEventListener('pointermove', e => { if (M?.ghost !== undefined && !e.target.closest('.panel')) M.ghost = [e.clientX / M.s, e.clientY / M.s]; });
    cv.addEventListener('click', e => { if (M.ghost !== undefined) { const x = (e.clientX / M.s - 14) / (M.w - 28), y = (e.clientY / M.s - 12) / (M.hh - 24); M.ghost = undefined; return M.ctx.found(Math.max(.1, Math.min(.9, x)), Math.max(.18, Math.min(.88, y))); } });
    M.off = S.on(why => { if (why !== 'typing') refresh(); }) || null; M.beat = setInterval(() => { const n = M.isles.map(i => Object.values(news(i.id)).map(v => v.length ?? v).join()).join(';'); if (n !== M.key) { M.key = n; refresh(); } }, 1500);
    const loop = n => { if (!M || M.el !== el) return; requestAnimationFrame(loop); if (document.hidden || n - M.last < (M.fade > 0 || M.go ? 30 : calm() ? 400 : 66)) return; M.dt = Math.min(.2, (n - M.last) / 1000); M.last = n; draw((n - M.t0) / 1000); }; requestAnimationFrame(loop);
    setTimeout(() => { if (M?.el === el && M.fade === 1) { M.fade = 0; draw(7); } }, 900); // a covered window gets no frames, so finish the dissolve without them
    addEventListener('resize', size); if (!o.small) (o.carry ? top.querySelector('button') : box.querySelector(`[data-id="${S.at}"] .hot`))?.focus({ preventScroll: true }); if (!o.carry) over(null);
  }
  function close(sail) {
    if (!M) return; const m = M; M = null; removeEventListener('resize', size); clearInterval(m.beat); m.off?.(); document.body.classList.remove('mapping'); if (!m.small) MT.scene.pause(false);
    if (sail || calm()) m.el.remove(); else { m.el.classList.add('gone'); setTimeout(() => m.el.remove(), 380); } if (!sail && m.was?.isConnected) m.was.focus?.({ preventScroll: true });
  }
  addEventListener('keydown', e => { // the map answers the keyboard first while it is open
    if (!M || M.small || document.querySelector('dialog[open]') || document.querySelector('.menu')) return; const hots = [...M.box.querySelectorAll('.hot')], i = hots.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (M.ghost !== undefined) { M.ghost = undefined; return bar(); } return close(); }
    if (/^Arrow/.test(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); const cur = M.isles.find(o => o.id === (i >= 0 ? hots[i].parentNode.dataset.id : S.at)), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; let best = null, d0 = 1e9; for (const o of M.isles) { if (o === cur) continue; const dx = (o.x - cur.x) * 1.6, dy = o.y - cur.y, f = dx * v[0] + dy * v[1]; if (f <= .01) continue; const d = Math.hypot(dx, dy) + Math.abs(dx * v[1] + dy * v[0]) * 1.5; if (d < d0) { d0 = d; best = o; } } if (best) M.box.querySelector(`[data-id="${best.id}"] .hot`).focus(); return; }
    if (/^[1-9]$/.test(e.key) && !M.carry) { const o = S.isles()[+e.key - 1]; e.stopImmediatePropagation(); if (o) leave(o.id); return; }
    if (!e.metaKey && !e.ctrlKey && e.key.length === 1) { e.stopImmediatePropagation(); if (e.key.toLowerCase() === 'm') close(); }
  }, true);

  MT.map = { open, close, refresh, news, runIsle, free, mini, get isOpen() { return !!M && !M.small; }, get small() { return !!M?.small; }, mark(id) { if (M) M.drop = id; }, _draw: draw, get _m() { return M; },
    // A still picture of an island for lists and sheets.
    picture(o, k = 2) { const e = mini(o.env), s = e.s, c = h('canvas.isle-pic', { width: s.w, height: s.h, 'aria-hidden': 'true' }), x = c.getContext('2d'), d = x.createImageData(s.w, s.h); new Uint32Array(d.data.buffer).set(s.px); x.putImageData(d, 0, 0); c.style.width = s.w * k + 'px'; c.style.height = s.h * k + 'px'; return c; } };
})();
