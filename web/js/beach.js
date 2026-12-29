// What washes ashore: bottles, a basket when there are many, a chest of fragments, a telescope, and a cat who notices.
(() => {
  const MT = window.MT, BT = MT.bottle;
  const BASKET = ['....bbbbbbbbbb....', '..bb..........bb..', '.b..............b.', 'LLLLLLLLLLLLLLLLLL', 'dlwdlwdlwdlwdlwdld', 'wdlwdlwdlwdlwdlwdl', 'lwdlwdlwdlwdlwdlwd', '.dlwdlwdlwdlwdlwd.', '.wdlwdlwdlwdlwdlw.', '..ddddddddddddddd.'];
  const CHEST = ['..kkkkkkkkkkkk..', '.kttttttttttttk.', 'kttTTTTTTTTTTttk', 'ktTTTTTTTTTTTTtk', 'ggggggggggggggggg'.slice(0, 16), 'kvvvvvvGGvvvvvvk', 'kvVVVVvGGvVVVVvk', 'kvVVVVvvvvVVVVvk', 'kvvvvvvvvvvvvvvk', '.kkkkkkkkkkkkkk.'];
  const CHESTUP = ['..kkkkkkkkkkkk..', '.kttttttttttttk.', '.kTTTTTTTTTTTTk.', '.kkkkkkkkkkkkkk.', 'k**************k', 'kvvvvvvGGvvvvvvk', 'kvVVVVvGGvVVVVvk', 'kvVVVVvvvvVVVVvk', 'kvvvvvvvvvvvvvvk', '.kkkkkkkkkkkkkk.'];
  const SCOPE = ['............mM', '..........mmMM', '........mmMM..', '......mmMM....', '....gmMM......', '...ggMk.......', '....kkk.......', '....kkk.......', '...k.k.k......', '...k.k.k......', '..k..k..k.....', '..k..k..k.....', '.k...k...k....', '.k...k...k....'];
  const OBJ = { b: '#8f6a86', L: '#c79a86', l: '#a97a78', w: '#8b5f70', d: '#64456a', k: '#3b2a63', t: '#a58ae0', T: '#7a62c4', g: '#ffd08a', G: '#ffe6b0', v: '#8568b8', V: '#6a4f9c', '*': '#ffe6b0', m: '#cfd8ff', M: '#8b8fd6' };

  MT.makeBeach = g => {
    const { P, B, D, hex, C, line, fx, tide } = g, memo = {}, hx = c => memo[c] || (memo[c] = hex(c)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
    let bottles = [], extra = 0, chest = false, scope = false, anchored = null, motes = [], hot = null, calm = 0, clock = 0; const seen = new Map(), cat = { on: false, last: -999, x: 0, y: 0, mode: '', t: 0, face: -1, b: null, carry: false, gait: 0 };
    const sand = () => g.H - 6, slot = i => { const [a, b] = g.spots.bottles; return Math.round(a + (b - a) * [.62, .28, .86, .06][i % 4]); };
    const obj = (rows, x, y, glow = 0) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { const c = hx(OBJ[r[i]]); P(x + i, y + j, c); if (glow) B(x + i, y + j, C.warm, glow); } });
    const shade = (x, y, w) => { for (let i = -1; i <= w; i++) for (let j = 0; j < 2; j++) B(x + i, y + j, C.trough, (j ? .22 : .42) * (i < 0 || i === w ? .5 : 1)); };
    const halo = (x, y, r, c, a) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d < r) D(x + i, y + j, c, a * (1 - d / r), 5); } };
    const spark = (x, y, a, c = C.white) => { B(x, y, c, a); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) B(x + i, y + j, c, a * .55); };
    function put(form, b, x, y, t, o = {}) { const w = BT.FORMS[form][0].length; for (const [i, j, c, a] of BT.px(form, b.look, o.f ?? t * 9 + b.seed, o.open)) { const X = x + (b.look.flip && form !== 'up' ? w - 1 - i : i), Y = y + j; if (o.under !== undefined && Y > o.under) continue; B(X, Y, hx(c), a * (o.a ?? 1)); } }
    const sort = b => b.u < 1;

    function drawBottle(b, i, t, dt, mx) {
      const L = b.look, w = 17, tx = slot(i), base = sand() - (i % 2) * 5; b.x += (tx - b.x) * (1 - Math.exp(-dt * (b.u < 1 ? .25 : 2.5)));
      if (b.u < 1 && g.here.carry) return g.here.carry(b, tx, base, t, dt, put); if (b.u < 1) { // out on the water
        const push = b.u > .82 ? .35 + 1.5 * Math.max(0, tide.reach - .35) : 1; b.u = Math.min(1, b.u + dt / b.trip * push * (calm ? .7 : 1)); const d = b.u, far = g.hz + 6, y0 = far + (g.shore + 1 - far) * Math.pow(d, 1.7), bob = Math.sin(t * 1.35 + b.seed) * (.4 + 1.5 * d) + tide.swell * 2 * d, x = Math.round(b.x + Math.sin(t * .4 + b.seed) * 4 * d + (1 - d) * 16), y = Math.round(y0 + bob), c = hx(BT.look && L.glass === 4 ? '#ffe9ff' : ['#a8f0ea', '#d9c4ff', '#b4f2cf', '#a9c2ff'][L.glass]);
        const form = d < .2 ? 'tiny' : d < .52 ? 'small' : 'float', rows = BT.FORMS[form], W2 = rows[0].length, H2 = rows.length, lean = form === 'float' ? Math.round(Math.sin(t * 1.35 + b.seed + 1)) : 0, X = x - (W2 >> 1), Y = y - H2 + (form === 'float' ? 3 : 1);
        for (let j = 1; j < 3 + d * 9; j++) for (let k = -1 - d * 3; k <= 1 + d * 3; k++) if ((k + j + Math.floor(t * 2.4)) % 3) B(x + k + Math.round(Math.sin(j * 1.2 + t * 2)), y + j, c, (.42 - j * .035)); // its reflection
        put(form, b, X + lean, Y, t, { under: y + (form === 'float' ? 1 : 0) }); for (let k = -W2 / 2; k < W2 / 2; k++) if ((k + Math.floor(t * 3)) % 4 < 2) B(x + k, y + 1, C.foam2, .7);
        g.here.trace?.(x, y, d, t); const near = Math.max(0, 1 - Math.abs(x - mx) / 26); if (Math.sin(t * 2.1 + b.seed) > .93 - near * .5) spark(X + (form === 'float' ? 3 : 1), Y + (form === 'float' ? 5 : 1), .6 + near * .4); if (d < .5) halo(x, y - 1, 5, c, .3 + near * .3); b.box = [X - 4, Y - 4, W2 + 8, H2 + 8]; b.at = [x, Y]; b.lie = 0; return;
      }
      // resting on the sand, still nudged by the bigger waves
      const wave = line[clamp(Math.round(b.x), 0, g.W - 1)], y = base - 8, wash = wave > y + 2; b.lie = Math.min(9, b.lie + dt); const settle = b.lie < 4 ? Math.sin(b.lie * 2.6) * 5 * (1 - b.lie / 4) : 0, x = Math.round(b.x - w / 2 + settle + (wash ? Math.sin(t * 2.2) * 1.2 : 0)), Y = Math.round(y + (b.lie < 1.2 ? -4 * (1 - b.lie / 1.2) : 0)); b.box = [x - 3, Y - 6, w + 6, 17]; b.at = [x + 8, Y];
      if (b.open) return opening(b, x, Y, t, dt);
      if (hot === b.id) halo(x + 8, Y + 3, 13, C.halo, .35); if (!wash) shade(x + 2, Y + 8, 13); put(L.form, b, x, Y, t);
      if (wash || b.lie < 5) for (let k = -2; k < w + 2; k++) if ((k * 7 + Math.floor(t * 3)) % 5 < 2) B(x + k, Y + 7 + (k & 1), C.foam, wash ? .8 : .8 * (1 - b.lie / 5)); // foam around it
      const tw = (t * .23 + b.seed * .37) % 1; if (tw < .07) { const a = Math.sin(tw / .07 * Math.PI); spark(x + 4, Y + 1, a); if (a > .7) for (const [p, q] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) B(x + 4 + p, Y + 1 + q, C.white, .5); }
    }
    // Cork off, scroll up, letter open.
    function opening(b, x, Y, t, dt) {
      const o = b.open; o.t += dt; const X = x + 4, base = Y + 8 - 17, stand = ease(o.t / .22), T = o.t - .22; b.at = [X + 4, base - 24];
      if (o.t < .22) { put(b.look.form, b, x, Y - Math.round(stand * 3), t); for (let k = 0; k < 3; k++) motes.push({ k: 'sand', x: x + Math.random() * 16, y: Y + 6, vx: (Math.random() - .5) * 8, vy: -Math.random() * 9, t: 0, d: .7 }); return; }
      shade(X, Y + 8, 9); halo(X + 4, base + 6, 15, C.halo, .3); put('up', b, X, base, t, { open: T > .75 ? 2 : 1 });
      const k = Math.min(1, T / .8), cx = X + 3 + k * 13, cy = base - 2 - Math.sin(k * Math.PI) * 15 + k * 17; if (T < 2.4 || !o.done) for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) P(cx + i, cy + j, hx(i > 1 ? '#9a6a5c' : '#d9a679')); if (T < .12) spark(X + 4, base - 2, 1);
      const r = BT.RIBBON[b.look.ribbon];
      if (T > .3) { const up = ease((T - .3) / .75), sx = X + 4 + Math.sin(T * 3) * 1.5, sy = base + 8 - up * 30 + (up === 1 ? Math.sin(t * 2) * 1.5 : 0), un = ease((T - 1.05) / .4), hw = 2 + Math.round(un * 5), hh = 5 + Math.round(un * 1); halo(sx, sy, 12, C.warm, .32 * up);
        for (let j = -hh; j <= hh; j++) for (let i = -hw; i <= hw; i++) { const edge = Math.abs(j) === hh || (un > .2 && Math.abs(j) === hh - 1 && Math.abs(i) > hw - 1), flut = un > .5 ? Math.round(Math.sin(t * 4 + j * .5) * .6) : 0; P(sx + i + flut, sy + j, hx(edge ? '#c9a583' : i === hw ? '#e0c49c' : un > .6 && Math.abs(j) < hh - 1 && (j & 1) && Math.abs(i) < hw - 1 && (i * 5 + j * 3) % 7 ? '#a98aa8' : '#fff3d6')); }
        if (un < .3) for (let i = -hw; i <= hw; i++) P(sx + i, sy, hx(r[i > 0 ? 1 : 0])); }
      if (T > 1.45 && !o.done) { o.done = true; o.then?.(); }
    }
    function drawMotes(dt, t) {
      motes = motes.filter(m => { m.t += dt; if (m.t < 0) return true; const q = m.t / m.d; if (q >= 1) return false;
        if (m.k === 'sand') { m.vy += 40 * dt; m.x += m.vx * dt; m.y += m.vy * dt; B(m.x, m.y, C.speck, 1 - q * .5); return true; }
        const e = q * q * (3 - 2 * q), x = m.x + (m.tx - m.x) * e + Math.sin(q * Math.PI) * m.bow + Math.sin(q * 11 + m.o) * 3.5 * (1 - q), y = m.y + (m.ty - m.y) * Math.pow(e, .86) + Math.cos(q * 9 + m.o) * 2.5 * (1 - q), a = Math.min(1, q * 7) * (1 - Math.max(0, q - .86) / .14); D(x + 1, y, m.c, a * .5, 4); D(x - 1, y, m.c, a * .5, 4); D(x, y + 1, m.c, a * .5, 4); D(x, y - 1, m.c, a * .5, 4); B(x, y, m.w ? C.white : m.c, a); return true; });
    }

    // ---------- the cat ----------
    const home = () => ({ x: g.spots.cat[0] - 6, y: g.spots.cat[1] }), step = () => home().x - (g.spots.hop ? 20 : -6);
    const paintCat = (pose, x, y, flip) => g.cat.draw(pose, x, y, { ...g.wear, flip });
    function go(mode) { cat.mode = mode; cat.t = 0; }
    function drawCat(t, dt, purr) {
      if (!cat.on) return false; cat.t += dt; const b = bottles.find(x => x.id === cat.b), h = home(), gy = g.H - 5; if (!b && cat.mode !== 'home' && cat.mode !== 'hop') go('home');
      const toward = (tx, v) => { const d = tx - cat.x; if (Math.abs(d) < 1) return true; cat.face = d < 0 ? -1 : 1; cat.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); cat.gait += dt * v * .32; if (g.wear.scarf && Math.floor(cat.x / 5) !== cat.step) { cat.step = Math.floor(cat.x / 5); g.islandOf(g.look).print?.(cat.x, gy + (cat.step & 1), cat.step & 1); } return false; }, walk = () => { shade(Math.round(cat.x) - 6, gy, 13); g.cat.walk(cat.x, gy, cat.gait, cat.face > 0, g.wear); if (cat.carry) { const x = Math.round(cat.x) + cat.face * 9; for (let j = 0; j < 3; j++) for (let i = -2; i <= 2; i++) P(x + i, gy - 6 + j, hx(i === 0 ? '#ff9ebb' : j === 2 ? '#c9a583' : '#fff3d6')); } };
      const still = (pose, up = 0) => { shade(Math.round(cat.x) - 4, gy, 11); paintCat(pose, Math.round(cat.x) - 6, gy - 11 + up, cat.face > 0); if (pose !== 'sniff') g.cat.tail(cat.x, gy, t, cat.face > 0); }, side = b ? Math.round(b.x) + 15 : 0;
      switch (cat.mode) {
        case 'notice': // ears up, a small question, then off to see
          cat.x = h.x + 5; paintCat('side', h.x, h.y - 11 - (cat.t > .3 && cat.t < .5 ? 1 : 0), false); if (cat.t > .3 && cat.t < 1.6) g.cat.wonder(h.x + 1, h.y - 18); if (cat.t > 2.4) { cat.x = step(); cat.face = -1; go('walk'); } return true;
        case 'walk': if (toward(side, 17)) { cat.face = -1; go(b.u < 1 ? 'watch' : 'sniff'); } walk(); return true;
        case 'watch': still('side'); if (Math.sin(t * 2.3) > .8) B(Math.round(cat.x) - 4, gy - 12, C.rim, 1); if (tide.reach > .8 && line[clamp(Math.round(cat.x), 0, g.W - 1)] > gy - 7 && Math.random() < dt * .8) return go('startle'), true; if (b.u >= 1 && b.lie > 2) go('sniff'); if (cat.t > 60) go('home'); return true;
        case 'startle': { const k = Math.min(1, cat.t / .35); cat.x += (k < 1 ? 26 : 0) * dt; still('side', -Math.round(Math.sin(k * Math.PI) * 4)); if (cat.t < 1) g.cat.wonder(cat.x - 5, gy - 16); if (cat.t > 1.8) go('walk'); return true; }
        case 'sniff': still('sniff'); if (cat.t > .6 && Math.floor(t * 3) % 2) B(Math.round(cat.x) - 7, gy - 7, C.foam2, .7); if (cat.t > 2.6) go('tap'); return true;
        case 'tap': still(Math.floor(cat.t * 2.4) % 2 ? 'tap' : 'side'); if (b && Math.floor(cat.t * 2.4) % 2 && !b.open) b.x += Math.sin(cat.t * 30) * .12; if (cat.t > 2.4) go('sit'); return true;
        case 'sit': still('side'); if (purr > 0) g.cat.hearts(cat.x - 2, gy - 14, t); if (cat.t > 45 || b?.open?.done) { cat.carry = Math.random() < .2; go('home'); } return true;
        case 'home': if (toward(step(), 14)) go('hop'); walk(); return true;
        case 'hop': { const k = Math.min(1, cat.t / (g.spots.hop ? .45 : .05)); if (g.spots.hop) { cat.x = step() + 22 * k; paintCat('walkB', Math.round(cat.x) - 8, Math.round(gy - k * 4 - Math.sin(k * Math.PI) * 8) - 9, true); } if (k === 1) { cat.on = cat.carry = false; cat.last = clock; } return true; }
      } return false;
    }

    return {
      // list: unopened captures, newest first. Anything that came while nobody was looking is already on the sand.
      set(list, o) {
        const now = Date.now(); chest = !!o.chest; scope = !!o.scope; anchored = o.anchored || null; calm = o.calm || 0; const show = list.slice(0, 4), old = new Map(bottles.map(b => [b.id, b])); extra = list.length - show.length;
        const kept = bottles.filter(b => show.some(s => s.id === b.id) || b.open); // each bottle keeps its place on the sand
        const free = [0, 1, 2, 3].filter(i => !kept.some(b => b.slot === i)); bottles = [...kept, ...show.filter(s => !old.has(s.id)).map(s => { const fresh = now - s.when < 45000 && !seen.has(s.id) && !g.still && calm < 2, look = BT.look(s.id), i = free.shift() ?? 0; seen.set(s.id, 1); return { id: s.id, look, seed: look.glass * 13 + i * 29 + look.ribbon * 7, slot: i, u: fresh ? 0 : 1, trip: 24 + i * 3, lie: old.size ? 0 : 9, x: slot(i) + (fresh ? 30 : 0), box: [0, 0, 0, 0], at: [0, 0], fresh }; })];
        for (const b of bottles) { const s = show.find(x => x.id === b.id); if (s) { b.from = s.from; b.title = s.title; } }
        const news = bottles.find(b => b.fresh && !b.told); if (news) { news.told = true; if (!cat.on && !calm && !g.still && clock - cat.last > 150 && (cat.last < 0 || Math.random() < .55)) { cat.on = true; cat.b = news.id; cat.wait = 9; cat.carry = false; go('hold'); } }
      },
      draw(t, dt, mx, busy) {
        clock += dt; const y = sand();
        if (extra > 0) { const x = g.spots.basket; shade(x + 1, y, 17); if (hot === '#basket') halo(x + 9, y - 6, 16, C.warm, .3); for (let i = 0; i < Math.min(3, extra); i++) for (const [a, b, c, k] of BT.px('up', { glass: (i * 2 + 1) % 4, ribbon: i, seal: false }, t * 8 + i * 9)) if (b < 9) B(x + 1 + i * 5 + a - 1, y - 14 + b + (i & 1), hx(c), k); obj(BASKET.slice(3), x, y - 6); }
        if (chest) { const x = extra > 0 ? g.spots.chest2 : g.spots.chest, up = hot === '#chest'; shade(x + 1, y, 15); if (up) halo(x + 8, y - 5, 17, C.warm, .5); obj(up ? CHESTUP : CHEST, x, y - 9); if (!up && (t * .11) % 1 < .03) spark(x + 8, y - 4, .9, C.warm); }
        if (scope) { const x = g.spots.scope; shade(x + 1, y, 10); obj(SCOPE, x, y - 13, hot === '#scope' ? .3 : 0); if ((t * .09) % 1 < .03) spark(x + 13, y - 13, .9); }
        [...bottles].sort((a, b) => a.slot % 2 < b.slot % 2 ? 1 : -1).forEach(b => drawBottle(b, b.slot, t, dt, mx)); drawMotes(dt, t);
      },
      cat(t, dt, purr) { if (cat.mode === 'hold' && cat.on) { cat.wait -= dt; if (cat.wait > 0) return false; const b = bottles.find(x => x.id === cat.b); if (!b) { cat.on = false; return false; } go('notice'); } return drawCat(t, dt, purr); },
      catBox: () => cat.on && cat.mode !== 'hold' && cat.mode !== 'notice' ? [cat.x - 8, g.H - 19, 17, 16] : null,
      // Someone is leaving by boat: wherever the cat was, it comes from there.
      leave() { if (!cat.on || cat.mode === 'hold' || cat.mode === 'notice') { cat.on = false; return null; } cat.on = false; return { x: cat.x, y: g.H - 5, up: false }; },
      hit(q) { const y = sand(), box = (x, w, h) => q.x > x && q.x < x + w && q.y > y - h && q.y < y + 4; const b = [...bottles].reverse().find(b => q.x > b.box[0] && q.x < b.box[0] + b.box[2] && q.y > b.box[1] && q.y < b.box[1] + b.box[3]); if (b) return { id: b.id, tip: b.open ? null : [b.from ? 'From ' + b.from : 'A message', b.title].filter(Boolean).join('\n'), x: b.at[0], y: b.at[1] }; if (extra > 0 && box(g.spots.basket - 1, 20, 16)) return { id: '#basket', tip: `${extra} more ${extra === 1 ? 'message' : 'messages'}`, x: g.spots.basket + 9, y: y - 14 }; const cx = extra > 0 ? g.spots.chest2 : g.spots.chest; if (chest && box(cx, 17, 12)) return { id: '#chest', tip: 'Fragments', x: cx + 8, y: y - 10 }; const sx = g.spots.scope; if (scope && box(sx - 1, 16, 15)) return { id: '#scope', tip: 'Compare two answers', x: sx + 7, y: y - 14 }; return null; },
      hover(id) { hot = id; }, where: id => bottles.find(b => b.id === id)?.at,
      open(id, then) { const b = bottles.find(x => x.id === id); if (!b || g.still || b.u < .6) { if (b) { b.u = 1; b.open = { t: 9, done: true }; } then(); return; } if (b.open) { b.open.done = true; then(); return; } b.u = 1; b.lie = 9; b.open = { t: 0, then }; },
      close(id) { const b = bottles.find(x => x.id === id); if (b) { b.open = null; b.lie = 3; } },
      // The bottle lets go of its light, which travels up to where the star will live.
      release(id, to, then) {
        const b = bottles.find(x => x.id === id); if (!b) return then(false); const [x, y] = [b.x, sand() - 9], gl = ['#a8f0ea', '#d9c4ff', '#b4f2cf', '#a9c2ff', '#ffe9ff'][b.look.glass], r = BT.RIBBON[b.look.ribbon][0]; bottles = bottles.filter(o => o !== b); if (g.still) return then(true);
        for (let i = 0; i < 54; i++) motes.push({ x: x - 5 + Math.random() * 10, y: y - 6 + Math.random() * 13, tx: to.x + (Math.random() - .5) * 3, ty: to.y + (Math.random() - .5) * 3, bow: 16 + Math.random() * 24 * (i % 2 ? 1 : -.4), c: hx([gl, gl, r, '#ffd9a0', '#dfe8ff'][i % 5]), w: i % 6 === 0, o: Math.random() * 6, t: -i * .022 - Math.random() * .1, d: 1.7 + Math.random() * .5 }); setTimeout(() => then(true), 2150);
      },
      fadeOut(id) { const b = bottles.find(x => x.id === id); if (!b) return; for (let i = 0; i < 16; i++) motes.push({ k: 'sand', x: b.x - 8 + Math.random() * 16, y: sand() - 5, vx: (Math.random() - .5) * 14, vy: -Math.random() * 16, t: 0, d: .8 }); bottles = bottles.filter(o => o !== b); },
      get anchored() { return anchored; }, get busyCat() { return cat.on; },
    };
  };
})();
