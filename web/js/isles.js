// Islands are workspaces. Anything without an island lives on the home island, so an older library is already valid
// and nothing has to be rewritten. The first islands exist without being stored until something about them changes.
(() => {
  const MT = window.MT, S = MT.store, HOME = 'home';
  const FIRST = { home: { id: HOME, name: 'Moonlit Cove', env: 'cove', x: .33, y: .6, order: 0 }, snow: { id: 'snow', name: 'Snowfall Bay', env: 'snow', x: .67, y: .36, order: 1 },
    observatory: { id: 'observatory', name: 'Celestial Observatory', env: 'observatory', x: .13, y: .34, order: 2 }, harbor: { id: 'harbor', name: 'Lantern Harbor', env: 'harbor', x: .87, y: .62, order: 3 }, garden: { id: 'garden', name: 'Cloud Garden', env: 'garden', x: .4, y: .23, order: 4 }, lagoon: { id: 'lagoon', name: 'Coral Lagoon', env: 'lagoon', x: .6, y: .82, order: 5 },
    hollow: { id: 'hollow', name: 'Firefly Hollow', env: 'hollow', x: .1, y: .82, secret: true } }; // a place to be, not a place to keep things: it never holds prompts and is left out of every list
  const raw = i => S.data.islands?.[i], num = (v, d) => Number.isFinite(+v) ? Math.max(.04, Math.min(.96, +v)) : d;
  let at = null, seen = -1, memo = {};

  Object.defineProperties(S, Object.getOwnPropertyDescriptors({ // keeps 'at' alive, so a missing island always means home
    HOME, HOLLOW: 'hollow', firstIsle: i => !!FIRST[i],
    isle(i) { const r = raw(i), b = FIRST[i]; if (r?.deleted && i !== HOME) return null; if (!r || r.deleted) return b || null; const o = { ...b, ...r }; return { ...o, id: i, name: typeof o.name === 'string' && o.name.trim() || 'Quiet island', x: num(o.x, .5), y: num(o.y, .5), archived: i !== HOME && !!o.archived }; },
    isles: all => [...new Set([...Object.keys(FIRST), ...Object.keys(S.data.islands || {})])].map(S.isle).filter(x => x && !x.secret && (all || !x.archived)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.name.localeCompare(b.name)),
    putIsle: o => S.put('islands', { deleted: undefined, ...o }),
    // Where the person is right now.
    get at() { return S.isle(at) ? at : S.isle(S.prefs.isle) ? S.prefs.isle : HOME; }, set at(i) { at = i; memo = {}; },
    isleOf: x => { const i = x?.island || HOME; return i !== 'hollow' && S.isle(i) ? i : HOME; },
    // A shared folder shows everything inside it on the other island too.
    lent(i) { if (seen !== S.gen) { memo = {}; seen = S.gen; } if (memo[i]) return memo[i]; const set = new Set(); for (const f of S.folders()) if (f.also?.includes(i)) for (const k of S.under(f.id)) set.add(k); return memo[i] = set; },
    has: (p, i = S.at) => S.isleOf(p) === i || !!p.also?.includes(i) || !!(p.folder && S.lent(i).has(p.folder)),
    hasFolder: (id, i = S.at) => { const f = S.folder(id); return !!f && (S.isleOf(f) === i || S.lent(i).has(id)); },
    packOn: (k, i = S.at) => !k.islands?.length || k.islands.includes(i),

    // Moving, copying and sharing keep every id and reference they can, and undo in one go.
    movePrompt(id, to) { const p = S.prompt(id); if (!p || S.isleOf(p) === to) return; S.putPrompt({ id, island: to, folder: S.hasFolder(p.folder, to) ? p.folder : null, also: (p.also || []).filter(x => x !== to) }); },
    copyPrompt(id, to, folder = null) { const p = S.prompt(id); if (!p) return; const { id: _, m, cid, inbox, caughtAt, pin, abbr, also, copies, used, next, ...rest } = JSON.parse(JSON.stringify(p)); return S.putPrompt({ ...rest, island: to, folder, created: Date.now(), updated: Date.now(), copies: 0, ...(next && S.prompt(next.id) ? { next } : {}) }); },
    share(kind, id, i, on) { const x = kind === 'folder' ? S.folder(id) : S.prompt(id); if (!x || S.isleOf(x) === i) return; const also = (x.also || []).filter(k => k !== i && S.isle(k)); if (on) also.push(i); kind === 'folder' ? S.putFolder({ id, also }) : S.putPrompt({ id, also }); },
    moveFolder: (id, to) => S.batch(() => { const f = S.folder(id); if (!f) return 0; const ids = S.under(id), ps = S.prompts().filter(p => ids.has(p.folder)); for (const k of ids) { const x = S.folder(k); if (x) S.putFolder({ id: k, island: to, also: (x.also || []).filter(q => q !== to), ...(k === id ? { parent: null } : {}) }); } ps.forEach(p => S.putPrompt({ id: p.id, island: to })); return ps.length; }),
    copyFolder: (id, to) => S.batch(() => { const ids = S.under(id), map = new Map(), t = Date.now(), order = [...ids].filter(S.folder).sort((a, b) => S.path(a).length - S.path(b).length); let n = 0; for (const k of order) { const { id: _, m, also, ...f } = JSON.parse(JSON.stringify(S.folder(k))); map.set(k, S.putFolder({ ...f, parent: k === id ? null : map.get(S.parent(k)) || null, island: to, order: t + n++ }).id); } const ps = S.prompts().filter(p => !p.trashed && ids.has(p.folder)); ps.forEach(p => S.copyPrompt(p.id, to, map.get(p.folder))); return ps.length; }),
    // Letting an island go never loses anything: what lived there comes home in a folder with its name.
    dropIsle: id => S.batch(() => {
      const w = S.isle(id); if (!w || id === HOME) return 0; const fs = S.folders().filter(f => S.isleOf(f) === id), ps = S.prompts().filter(p => S.isleOf(p) === id);
      let box = null; if (fs.length || ps.length) box = S.putFolder({ name: w.name, island: HOME, parent: null, context: w.context || '', files: w.files || [] }).id;
      for (const f of fs) S.putFolder({ id: f.id, island: HOME, parent: S.parent(f.id) && fs.some(x => x.id === S.parent(f.id)) ? f.parent : box }); for (const p of ps) S.putPrompt({ id: p.id, island: HOME, folder: p.folder && fs.some(f => f.id === p.folder) ? p.folder : box });
      for (const f of S.folders()) if (f.also?.includes(id)) S.putFolder({ id: f.id, also: f.also.filter(x => x !== id) }); for (const p of S.prompts()) if (p.also?.includes(id)) S.putPrompt({ id: p.id, also: p.also.filter(x => x !== id) });
      S.drop('islands', id); return ps.length;
    }),
  }));
})();
