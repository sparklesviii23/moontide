// One cat, the same on every island and in the boat: its poses, how the moon catches its fur, and what it wears.
(() => {
  const MT = window.MT, cut = s => s.split('|');
  const POSE = {
    sit: cut('..k......k..|..kk....kk..|..kkkkkkkk..|.kkkkkkkkkk.|.kkkkkkkkkk.|.kkkkkkkkkk.|..kkkkkkkk..|...kkkkkk...|..kkkkkkkk..|..kkkkkkkk..|.kkkkkkkkkk.|.kkkkkkkkkk.|.kkkkkkkkkk.|.kkkkkkkkkk.|..kkkkkkkk..'), // seen from behind, watching the sea
    nap: cut('...k..k.......|...kkkkk.kkk..|.kkkkkkkkkkkk.|kkkkkkkkkkkkkk|kkkkkkkkkkkkkk|.kkkkkkkkkkkk.'), stretch: cut('............kk.|...........kk..|..k.k.....kkkk.|..kkkk..kkkkkk.|..kkkkkkkkkkkk.|.kkkkkkkkkk.kk.|kkkkkk.....kk..|kkk........kk..'),
    walkA: cut('.k.k............|.kkkk.........kk|kkkkk........kk.|kkkkkkkkkkkk.k..|.kkkkkkkkkkkkk..|...kkkkkkkkkk...|...kkkkkkkkkk...|...k.k....k.k...|..k..k...k..k...|..k...k..k...k..'), walkB: cut('.k.k............|.kkkk........kk.|kkkkk.......kk..|kkkkkkkkkkkkk...|.kkkkkkkkkkkkk..|...kkkkkkkkkk...|...kkkkkkkkkk...|....kk.....kk...|....kk.....kk...|....kk.....kk...'),
    side: cut('.k..k........|.kkkk........|kkkkkk.......|kkkkkk.......|.kkkkk.......|..kkkkk......|..kkkkkkk....|..kkkkkkkk...|..kkkkkkkkk..|..kk.kkkkkk..|..kk.kkkkkk..|..kkkkkkkkk..'), tap: cut('.k..k........|.kkkk........|kkkkkk.......|kkkkkk.......|.kkkkk.......|kkkkkkk......|k.kkkkkkk....|..kkkkkkkk...|...kkkkkkkk..|...k.kkkkkk..|...k.kkkkkk..|...kkkkkkkk..'),
    sniff: cut('............|............|............|...k.k..kk..|...kkkkkkkkk|..kkkkkkkkkk|.kkkkkkkkkkk|.kkkk.kkkkkk|.....kkkkkkk|.....kk.kkkk|.....kk.kkkk|....kkk.kkkk'), leap: cut('.k.k..........kk|.kkkk........kk.|kkkkkkkkkkkkkk..|kkkkkkkkkkkkkk..|.kkkkkkkkkkkkkk.|kk..kkkkkkkk.kkk|k............kk.'),
    up: cut('k..k.........|kkkkk........|kkkkkk.......|.kkkkk.......|.kkkkkk......|..kkkkk......|..kkkkkkk....|..kkkkkkkk...|..kkkkkkkkk..|..kk.kkkkkk..|..kk.kkkkkk..|..kkkkkkkkk..'),
  };
  // Where a scarf sits on each pose, and the end of it that hangs down.
  const NECK = { sit: [[2, 7, 8], [3, 8, 6]], nap: [[3, 3, 6]], stretch: [[6, 4, 2], [6, 5, 2]], walkA: [[4, 3, 2], [4, 4, 2], [5, 5, 2]], walkB: [[4, 3, 2], [4, 4, 2], [5, 5, 2]], side: [[1, 4, 5], [2, 5, 5]], tap: [[1, 4, 5], [2, 5, 5]], sniff: [[5, 5, 2], [5, 6, 2]], leap: [[4, 2, 2], [4, 3, 2]], up: [[2, 4, 5], [2, 5, 5]] };
  const TAIL = { sit: [[8, 9], [8, 10], [9, 11]], nap: [[2, 4]], stretch: [[6, 6]], walkA: [[6, 6], [6, 7]], walkB: [[6, 6], [7, 7]], side: [[2, 6], [2, 7], [2, 8]], tap: [[3, 6], [3, 7]], sniff: [[6, 7]], leap: [[6, 1], [7, 1], [8, 0]], up: [[2, 6], [2, 7]] };

  MT.makeCat = G => {
    const { P, B, C, hex, fx } = G, red = hex('#ee7d92'), red2 = hex('#bf5474'), pale = hex('#ffd3d8'), white = hex('#f4f9ff'), snow2 = hex('#c4d8f3'), mid = hex('#5a63b0');
    // o: flip (face right), scarf, cap (rows of snow on the head), lamp (side the warm light comes from), dx (head shake)
    function draw(pose, x, y, o = {}) {
      const rows = POSE[pose], n = rows[0].length, solid = (i, j) => rows[j]?.[i] === 'k', at = i => o.flip ? n - 1 - i : i, front = pose === 'sit' || pose === 'nap' || pose === 'stretch';
      rows.forEach((r, j) => { for (let i = 0; i < n; i++) if (r[i] === 'k' && !(o.ear && j === 0 && i > 6)) { const top = !solid(i, j - 1), left = !solid(i - 1, j), q = j < 5 ? o.dx || 0 : 0; P(x + at(i) + q, y + j, front ? (top || (left && j < 11) ? (left && j > 7 && o.lamp ? C.warm2 : C.rim) : j > (o.belly ?? 7) && i > 7 ? C.cat2 : C.cat) : top ? C.rim : left && j < 5 ? mid : j > rows.length - 4 ? C.cat2 : C.cat); } });
      if (o.scarf) { for (const [i, j, w] of NECK[pose]) for (let k = 0; k < w; k++) P(x + at(i + k), y + j, k % 4 === 3 ? pale : j % 2 ? red : red2); TAIL[pose].forEach(([i, j], k, a) => { P(x + at(i), y + j, k === a.length - 1 ? pale : red); P(x + at(i + 1), y + j, red2); }); }
      if (o.cap > 0) { const c = Math.min(3, Math.ceil(o.cap)); for (let i = 0; i < n; i++) { let j = 0; while (j < 6 && !solid(i, j)) j++; if (j < 5 && (c > 1 || i % 2)) { P(x + at(i), y + j, white); if (c > 1) P(x + at(i), y + j - 1, snow2); if (c > 2 && i % 3) P(x + at(i), y + j - 2, white); } } }
      if (o.gift) gift(o.gift, x + at(pose === 'sit' ? 9 : 4), y + (pose === 'sit' ? 1 : 0));
    }
    // Small things it brings home from other islands.
    function gift(k, x, y) { if (k === 'flower') { const f = hex('#f2a8dc'); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(x + i, y + j, f); P(x, y, C.warm); } else if (k === 'shell') ['.##.', '####', '#.##'].forEach((r, j) => { for (let i = 0; i < 4; i++) if (r[i] === '#') P(x + i, y + j, hex(j ? '#cbbcf2' : '#efe6ff')); }); else if (k === 'cone') ['.#.', '###', '#+#', '.#.'].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] !== '.') P(x + i, y + j, hex(r[i] === '+' ? '#d9a679' : j ? '#8a5a63' : '#b9826e')); }); else { const g = { star: [['..#..', '#####', '.###.', '#...#'], '#ffe9a8', '#ffd27a'], lantern: [['.+.', '###', '###', '.+.'], '#ffd98f', '#8a5a63'], fish: [['.##.#', '#####', '.##.#'], '#9fd8ff', '#dff6ff'], petal: [['.#', '##'], '#fccdcb', '#fff0e2'], coral: [['#.#', '###', '.#.'], '#ff9fb0', '#ffd0c4'], leaf: [['..#', '.#+', '#+.'], '#8fd08a', '#5fa070'] }[k]; g?.[0].forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') P(x + i, y + j, hex(r[i] === '+' ? g[2] : g[1])); }); } }
    const walk = (x, y, gait, flip, o = {}) => draw(Math.floor(gait) % 2 ? 'walkB' : 'walkA', Math.round(x) - 8, Math.round(y) - 9, { ...o, flip });
    const tail = (x, y, t, flip, up = 3) => { const s = flip ? -1 : 1, tw = Math.sin(t * 1.2) * 2; for (let j = 0; j < 5; j++) P(Math.round(x) + s * (6 + Math.round(j * .8)), Math.round(y) - j - Math.round(j * tw * .12), C.cat); };
    const zzz = (x, y, t) => { for (let k = 0; k < 2; k++) { const q = (t * .35 + k * .5) % 1; for (const [i, j] of [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]]) B(x - Math.round(q * 7) + i, y - Math.round(q * 12) + j, C.foam2, .8 * (1 - q)); } };
    const wonder = (x, y) => { P(x, y, C.warm); P(x, y + 1, C.warm); P(x, y + 3, C.warm); };
    const hearts = (x, y, t) => { if (Math.floor(t * 16) % 12 === 0) fx.push({ k: 'heart', x: x + G.h2(t, 1) * 7, y, t: 0 }); };
    // The quiet version of itself that every island uses: watching, blinking its ears, stretching, falling asleep.
    function idle(x, y, t, m, o = {}) {
      if (m.nap) { const br = Math.sin(t * 1.1) > .2 ? 0 : 1; draw('nap', x - 1, y - 5 + br, { ...o, belly: 3 }); if (br) for (let i = 1; i < 13; i++) P(x - 1 + i, y, C.cat); zzz(x + 3, y - 8, t); return; }
      if (m.stretch) return draw('stretch', x - 2, y - 7, { ...o, belly: 5 });
      const up = m.meteor ? -1 : 0, ky = y - 14, br = Math.sin(t * 1.4) > .55; draw('sit', x, ky + up, { lamp: true, ear: Math.sin(t * .7) > .965, ...o }); if (up) for (let i = 1; i < 11; i++) P(x + i, y, C.cat);
      if (br && !o.scarf) for (let i = 3; i < 9; i++) P(x + i, ky + 7 + up, i === 3 ? C.rim : C.cat); if (m.meteor) wonder(x + 5, ky - 6);
      const tw = Math.sin(t * (m.meteor ? 3 : .9)) * 3; for (let j = 0; j < 9; j++) { const X = x + 10 + Math.round(1.5 * Math.sin(j * .45) + tw * Math.pow(j / 9, 2)); P(X, y - 1 + j, j === 8 ? C.rim : C.cat); P(X + 1, y - 1 + j, j > 6 ? C.rim : C.cat); }
      if (m.purr > 0) hearts(x + 3, ky - 2, t);
    }
    return { draw, walk, tail, zzz, wonder, hearts, idle, gift, POSE };
  };
})();
