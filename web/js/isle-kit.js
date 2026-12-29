// What the islands have in common behind the scenes: ground that is shaded once, stone with chiselled faces,
// mirrors in still water, and a cat with its own small plans for the evening.
(() => {
  const MT = window.MT; MT.env = MT.env || {};
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  MT.isleKit = G => {
    const { P, B, hex, h2, noise, bay, mix, ramp, line, clamp } = G, m = {}, X = c => m[c] || (m[c] = hex(c)), LX = a => a.map(X);

    // Ground that never changes is worked out once for every spot, together with the lamplight that falls on it.
    // shade(x, y) gives a colour, light(x, y) gives 0..1, edge(a, x, y, c, t) paints the last few pixels before the water.
    function soil(o) {
      let C, K, W = 0, H = 0, top = 0;
      return {
        size(up) { W = G.W; H = G.H; top = Math.max(G.hz, G.shore - up); C = new Uint32Array(W * (H - top)); K = new Uint8Array(C.length); },
        draw(t, flick = 1) {
          const buf = G.buf, [ox, oy] = G.off, warm = G.palLamp(o.look?.()), y0 = Math.max(G.hz, top + oy);
          for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) {
            const a = y - line[x]; if (a < 1) continue; let wx = x - ox, wy = Math.min(H - 1, Math.max(top, y - oy)); if (wx < 0) wx = -wx; if (wx >= W) wx = Math.max(0, 2 * W - 1 - wx); wx = Math.min(W - 1, wx) | 0;
            const n = (wy - top) * W + wx; let c = C[n]; if (!c) { c = C[n] = o.shade(wx, wy); K[n] = Math.min(255, Math.max(0, (o.light?.(wx, wy) || 0) * 255)); }
            if (a < (o.lip || 4)) c = o.edge(a, wx, wy, c, t, x, y); if (K[n]) { const k = Math.floor(K[n] / 255 * flick * 6 + bay(wx, wy) * .95) / 6; if (k > 0) c = mix(c, warm, k * .6); } buf[y * W + x] = c;
          }
        },
      };
    }

    // Stone. Each face catches the light a little differently, and the seams between them stay dark.
    function rock(x, y, w, h, seed, cols, o = {}) {
      const n = o.n || Math.max(4, Math.round(w * h / 80)), pts = [], hw = w / 2, flat = o.flat ?? 2.4; for (let k = 0; k < n; k++) pts.push([(h2(seed, k) - .5) * w, h2(seed + 3, k) * h, h2(seed + 5, k)]);
      for (let i = -Math.floor(hw); i <= hw; i++) {
        const u = i / hw, crown = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), flat)), .55), th = Math.round(h * crown * (.8 + .34 * noise(i * (o.rough || .13) + seed * 7, seed)));
        for (let j = 0; j < th; j++) {
          let a = 1e9, b = 1e9, f = 0; for (const p of pts) { const d = (p[0] - i) ** 2 + ((p[1] - j) * 1.35) ** 2; if (d < a) { b = a; a = d; f = p[2]; } else if (d < b) b = d; }
          const seam = Math.sqrt(b) - Math.sqrt(a), v = .4 - u * .26 + (j / h - .4) * .5 + (f - .5) * .5 - (seam < .8 ? .22 : 0);
          P(x + i, y - j, j >= th - 1 ? cols[cols.length - 1] : j >= th - 2 && f > .4 ? cols[cols.length - 2] : ramp(cols, clamp(v, 0, .86), x + i, y - j, 3));
        }
      }
    }
    // Flat stones underfoot: cells that widen toward you.
    function slab(wx, wy, cw, ch, seed = 0) { const r = Math.floor(wy / ch), q = Math.floor(wx / cw); let a = 1e9, b = 1e9, f = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = (q + i + .15 + .7 * h2(q + i + seed, r + j)) * cw, cy = (r + j + .2 + .6 * h2(r + j, q + i + seed + 9)) * ch, d = Math.hypot((wx - cx) / cw, (wy - cy) / ch); if (d < a) { b = a; a = d; f = h2(q + i + seed, (r + j) * 3 + 1); } else if (d < b) b = d; } return [f, b - a]; }

    // What still water keeps of something standing at its edge.
    function mirror(s, x0, y0, rows, alpha, t, o = {}) {
      const k = o.squash || 1, sway = o.sway ?? 1; x0 = Math.round(x0); y0 = Math.round(y0);
      for (let j = 0; j < rows; j++) { const sy = s.h - 1 - Math.floor(j * k); if (sy < 0) break; const off = Math.round(Math.sin(j * .85 + t * 1.7) * sway * (.5 + j * .05)), a = alpha * (1 - j / rows * (o.fade ?? .8)); for (let i = 0; i < s.w; i++) { const c = s.px[sy * s.w + i]; if (c && (i + j * 2 + Math.floor(t * 1.6)) % 5) B(x0 + i + off, y0 + j, o.tint ? mix(c, o.tint, o.wash ?? .35) : c, a); } }
    }
    // A long, broken streak of light on dark water.
    function streak(x, y, len, c, a, t, w = 1) { x = Math.round(x); for (let j = 0; j < len; j++) { const q = 1 - j / len, g = Math.sin(j * 1.9 - t * 2.3 + x) + Math.sin(j * .7 + t * 1.3 + x * .3); if (g < -.55) continue; const s = Math.round(Math.sin(j * .6 + t * 1.5 + x) * (.4 + j * .035)), ww = w + (g > .9 ? 1 : 0); for (let i = 0; i < ww; i++) B(x + i + s - (ww >> 1), y + j, c, a * q * (g > .6 ? 1 : .6)); } }

    // The cat mostly sits and watches. Now and then it gets up for one of a few small outings, and always finds its way back.
    // An outing: { path: [[x, y, hop?], ...], stay: seconds, show(o, t, dt, x, y) }
    function outings(me, seat, list, o = {}) {
      let act = null, rest = 14, last = -1, px = 0, py = 0; const wearing = () => ({ ...(o.wear?.() || {}), gift: me.gift });
      function start(i) { const [x, y] = seat(), k = i ?? (() => { let n = Math.floor(Math.random() * list.length); if (n === last && list.length > 1) n = (n + 1) % list.length; return n; })(), a = list[k](); last = k; if (!a) { rest = 20; return; } act = { a, leg: 'go', pts: [[x + 6, y], ...a.path], i: 0, s: 0, gait: 0, q: 0, flip: false }; }
      function move(dt) { // along the path, walking the level parts and jumping the rest
        const A = act.pts[act.i], Z = act.pts[act.i + 1], back = act.leg === 'back', hop = back ? act.hops[act.i] : Z[2], d = Math.hypot(Z[0] - A[0], Z[1] - A[1]) || 1; act.s += hop ? dt / .5 : dt * (act.a.pace || 17) / d; const k = Math.min(1, act.s), x = A[0] + (Z[0] - A[0]) * k, y = A[1] + (Z[1] - A[1]) * k; if (Math.abs(Z[0] - A[0]) > .5) act.flip = Z[0] > A[0]; px = x; py = y;
        if (hop) G.cat.draw('leap', Math.round(x) - 8, Math.round(y - Math.sin(k * Math.PI) * (6 + d * .16)) - 7, { ...wearing(), flip: act.flip }); else { act.gait += dt * (act.a.pace || 17) * .32; G.cat.walk(x, y, act.gait, act.flip, wearing()); }
        if (k >= 1) { act.i++; act.s = 0; return act.i >= act.pts.length - 1; }
      }
      return {
        reset() { act = null; rest = 9 + Math.random() * 12; }, start, get busy() { return !!act; }, where: () => act ? { x: px, y: py, up: false } : null, box: () => act ? [px - 9, py - 15, 18, 18] : null,
        draw(t, dt, mood) {
          const [x, y] = seat(); if (act) {
            act.q += dt; if (mood.purr > 0) G.cat.hearts(px - 2, py - 14, t);
            if (act.leg === 'stay') { act.stay += dt; act.a.show(act, t, dt, px, py, wearing()); if (act.stay > act.a.stay || G.still) { act.leg = 'back'; act.hops = act.pts.map((p, i) => act.pts[i + 1]?.[2] || false).slice(0, -1).reverse(); act.pts = [...act.pts].reverse(); act.i = act.s = 0; } return; }
            if (move(dt)) { if (act.leg === 'go') { act.leg = 'stay'; act.stay = 0; } else { act = null; const [a, b] = o.gap || [32, 80]; rest = a + Math.random() * (b - a); } } return;
          }
          if (!mood.still && !mood.nap && !mood.meteor && mood.purr <= 0) { rest -= dt; if (rest < 0) { start(); if (act) return this.draw(t, 0, mood); } }
          G.cat.idle(x, y, t, mood, wearing());
        },
      };
    }

    // A blade or two of grass that leans with the wind.
    const blade = (x, y, h, t, c, lean = 1) => { const s = Math.sin(t * .9 + x * .13) * lean + Math.sin(t * .37 + x * .05) * lean * .7; for (let j = 0; j < h; j++) P(x + s * (j / h) ** 2 * 2, y - j, c); return Math.round(s * 2); };
    // Something that is on for a while, then off for a while, and never in step with its neighbours. Returns 0..1.
    const mood = (id, t, long = 60, chance = .75, ease = 1.6) => { const p = long * (.6 + h2(id, 71) * .9), q = t / p + h2(id, 72) * 9, n = Math.floor(q), f = (q - n) * p, a = h2(id, n) < chance ? 1 : 0, b = h2(id, n - 1) < chance ? 1 : 0; return a === b ? a : a * ss(0, ease, f) + b * (1 - ss(0, ease, f)); };
    return { X, LX, ss, soil, rock, slab, mirror, streak, outings, blade, mood };
  };
  MT.isleKit.ss = ss;
})();
