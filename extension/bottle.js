// The bottles, their little scrolls, and how each one looks. Shared by the sea and by the browser extension.
(() => {
  const root = typeof window === 'undefined' ? globalThis : window, MT = root.MT = root.MT || {};
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  // e edge, m far edge, g glass, s glass in shade
  const GLASS = [
    { e: '#a8f0ea', m: '#4fa6b8', g: '#3b8fae', s: '#24608f' }, { e: '#d9c4ff', m: '#8d72cf', g: '#7a62c4', s: '#4d3f96' }, { e: '#b4f2cf', m: '#4f9f95', g: '#3c8c8c', s: '#275f76' }, { e: '#a9c2ff', m: '#4a63c4', g: '#3450b4', s: '#22347f' }, { e: '#ffe9ff', m: '#b59ad8', g: '#9a8fd8', s: '#6c62b4', opal: true }];
  const OPAL = ['#f7c6e6', '#c9b6ff', '#a8d8ff', '#a9f0e2', '#ffe2c4'], RIBBON = [['#ff9ebb', '#c85c8a'], ['#ffd08a', '#cf8a52'], ['#cdb0ff', '#8661cf'], ['#9ff0d6', '#4aa598'], ['#9fcbff', '#4c78cf']];
  const FORMS = {
    lying: ['...eeeeeeeee.....', '..ehhhgghgggee...', '.ehgPPPrPPPgggeCD', '.egPppprpppggnmCD', '.egpqqqRqqqggnmCD', '.mgggggggggggsm..', '..mssssssssmm....', '...mmmmmmmm......'],
    short: ['...eeeeeeeee.....', '..ehhhgghgggee...', '.ehggPPrPgggggeCD', '.eggPpprppgggnmCD', '.eggpqqRqqgggnmCD', '.mgggggggggggsm..', '..mssssssssmm....', '...mmmmmmmm......'],
    twin: ['...eeeeeeeee.....', '..ehhhgghgggee...', '.ehPPrPPrPPgggeCD', '.egPprpprppggnmCD', '.egpqRqqRqqggnmCD', '.mgggggggggggsm..', '..mssssssssmm....', '...mmmmmmmm......'],
    up: ['...CDD...', '...CCD...', '..eeeem..', '...egm...', '...egm...', '..ehggm..', '.ehggggm.', 'ehggggggm', 'ehgPpqgsm', 'egPPpqqsm', 'egrrrRRsm', 'egPPpqqsm', 'egPPpqqsm', 'ehgPpqgsm', 'egggggssm', '.mssssmm.', '..mmmmm..'],
    float: ['.........CD', '........CDD', '.......eCD.', '......egm..', '...eeegm...', '..ehhggm...', '.ehgPpgm...', '.egPrpgm...', 'ehgrRqgm...', 'egPpqgm....', 'mgggsm.....', '.mmmm......'],
    small: ['....C', '...em', '.eeg.', 'ehgm.', 'egm..'], tiny: ['..C', 'eh.', 'em.'],
    roll: ['.PPPPPPPP.', 'PpprppppPq', 'PpprppppPq', '.qqRqqqqq.'], cork: ['CD', 'CD'],
  };
  const PAPER = { P: '#fff3d6', p: '#f0d9b4', q: '#c9a583', C: '#d9a679', D: '#9a6a5c', h: '#ffffff' }, SOLID = 'PpqrRCDhw';
  MT.bottle = {
    FORMS, RIBBON, OPAL,
    look(id) { const h = hash(String(id)), rare = h % 11 === 0; return { glass: rare ? 4 : (h >>> 4) % 4, ribbon: (h >>> 9) % 5, seal: (h >>> 13) % 3 === 0, form: ['lying', 'short', 'twin'][(h >>> 17) % 3], flip: (h >>> 20) % 2 === 1 }; },
    // Every pixel of a bottle as [x, y, colour, strength]. A moving glint runs along the glass.
    px(form, look, f = 0, open = false) {
      const g = GLASS[look.glass], r = RIBBON[look.ribbon], out = [], rows = FORMS[form];
      rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { let k = row[x]; if (k === '.' || (open && (k === 'C' || k === 'D') && form !== 'cork')) continue; if (open === 2 && 'PpqrR'.includes(k)) k = 'g'; if (k === 'n') k = 'g';
        const sheen = ((x + y - Math.floor(f)) % 44 + 44) % 44 < 2; let c, a = 1; if (k === 'r') c = r[0]; else if (k === 'R') c = r[1]; else if (PAPER[k]) c = PAPER[k]; else { c = g[k]; if (k === 'g' || k === 's') { a = k === 'g' ? .62 : .74; if (g.opal) c = OPAL[(x + y * 2 + Math.floor(f / 6)) % 5]; } if (sheen && k !== 's') { c = '#ffffff'; a = k === 'g' ? .7 : 1; } }
        out.push([x, y, c, a]); } });
      if (look.seal && open !== 2 && (form === 'lying' || form === 'short' || form === 'up')) { const [x, y] = form === 'up' ? [4, 10] : [7, 3]; out.push([x, y, '#e2557f', 1], [x + 1, y, '#b23a68', 1], [x, y + 1, '#b23a68', 1]); }
      return out;
    },
    solid: k => SOLID.includes(k),
  };
  // A small stage for bottles outside the sea. draw(put, t) paints one frame.
  MT.stage = (w, h, scale, draw, seconds) => {
    const c = document.createElement('canvas'), d = Math.min(3, root.devicePixelRatio || 1); c.width = w * scale * d; c.height = h * scale * d; c.style.cssText = `width:${w * scale}px;height:${h * scale}px;image-rendering:pixelated;display:block`; const x = c.getContext('2d'), z = scale * d, born = performance.now(); let shown = false;
    const put = (px, py, col, a = 1) => { if (a <= 0) return; x.globalAlpha = a > 1 ? 1 : a; x.fillStyle = col; x.fillRect(Math.round(px) * z, Math.round(py) * z, z, z); };
    const tick = () => { const t = (performance.now() - born) / 1000; if (c.isConnected) shown = true; else if (shown || t > 4) return; x.clearRect(0, 0, c.width, c.height); draw(put, seconds ? Math.min(t, seconds) : t); if (!seconds || t < seconds) requestAnimationFrame(tick); }; tick(); return c;
  };
  const ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
  // The send-off: scroll in, cork on, away it goes.
  MT.sendOff = (id, scale = 2) => { const L = MT.bottle.look(id), still = root.matchMedia?.('(prefers-reduced-motion: reduce)').matches; return MT.stage(58, 34, scale, (put, t) => {
    if (still) t = 1.05; const wave = (x, k) => 28 + Math.round(1.2 * Math.sin(x * .28 + t * 5 + k)); for (let x = 0; x < 58; x++) { const e = Math.min(1, x / 9, (57 - x) / 9), y = wave(x, 0); put(x, y, '#bfd6f8', .9 * e); for (let j = 1; j < 5; j++) put(x, y + j, j < 2 ? '#6385d2' : '#354396', (.85 - j * .13) * e); }
    const away = ease((t - .95) / .95), bx = 24 + away * 30, by = 9 + Math.sin(t * 6) * .8 * Math.min(1, t) - ease((t - .7) / .15) * 1.5 + ease((t - .85) / .2) * 3, fade = 1 - ease((t - 1.5) / .4), inn = ease(t / .42), cork = ease((t - .45) / .17);
    const empty = inn < 1; for (const [x, y, c, a] of MT.bottle.px('up', L, t * 46, empty ? 2 : cork < 1 ? 1 : 0)) { const sway = away > 0 ? Math.round((8 - y) * .12 * Math.sin(t * 7)) : 0, py = by + y; if (py < wave(Math.round(bx + x + sway), 0) + 1) put(bx + x + sway, py, c, a * fade); }
    if (empty) MT.bottle.FORMS.roll.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { const c = r[i] === 'r' ? MT.bottle.RIBBON[L.ribbon][0] : r[i] === 'R' ? MT.bottle.RIBBON[L.ribbon][1] : { P: '#fff3d6', p: '#f0d9b4', q: '#c9a583' }[r[i]]; put(bx + 5 - j + (1 - inn) * -2, by - 9 + inn * 14 + i, c, 1); } });
    else if (cork < 1) { const y = by - 9 + cork * 9; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) put(bx + 3 + i, y + j, i < 1 + (j ? 1 : 0) ? '#d9a679' : '#9a6a5c'); }
    if (t > .6 && t < .95) { const k = (t - .6) / .35; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; put(bx + 4 + Math.cos(a) * (3 + k * 7), by + 1 + Math.sin(a) * (2 + k * 5), i % 2 ? '#ffd9a0' : '#ffffff', 1 - k); } }
  }, 1.95); };
  // Pixel crescent for buttons, drawn with whatever colour the page's own icons use.
  MT.crescent = (size = 18, full = false) => { const rows = ['..##.....', '.##......', '##.......', '##.......', '##.......', '###....##', '.#######.', '...####..'].map(r => r), n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'); s.setAttribute('viewBox', '0 0 9 9'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true'); let d = ''; rows.forEach((r, y) => { for (let x = 0; x < 9; x++) if (r[x] === '#') d += `M${x} ${y}h1v1h-1z`; }); if (full) d += 'M7 1h1v1h-1zM6 2h3v1h-3zM7 3h1v1h-1z'; const p = document.createElementNS(n, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'currentColor'); s.append(p); return s; };
})();
