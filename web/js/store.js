// The prompt library. It always lives in this browser, and when the Moontide app is running
// it also syncs with one shared file on disk. Without the app, shed.js keeps it in the browser's database. Edits merge per item, so neither side can erase the other.
(() => {
  const MT = window.MT = window.MT || {}, KEY = 'moontide.library';
  const served = /^https?:$/.test(location.protocol) && ['localhost', '127.0.0.1'].includes(location.hostname);
  const listeners = new Set(), KINDS = ['folders', 'prompts', 'packs', 'models', 'people', 'bits', 'prefs', 'islands'], blank = () => ({ version: 4, folders: {}, prompts: {}, packs: {}, models: {}, people: {}, bits: {}, prefs: {}, islands: {} });
  let data = blank(), rev = -1, dirty = false, busy = false, again = false, timer = 0, online = false, stamp = 0, full = false;

  const now = () => stamp = Math.max(Date.now(), stamp + 1);
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const valid = d => d && typeof d === 'object' && d.folders && d.prompts && typeof d.folders === 'object' && typeof d.prompts === 'object';
  function merge(a, b) {
    const out = blank(); let fromB = false, fromA = false;
    for (const k of KINDS) for (const i of new Set([...Object.keys(a[k] || {}), ...Object.keys(b[k] || {})])) {
      const x = a[k]?.[i], y = b[k]?.[i];
      if (!x || (y && (y.m || 0) > (x.m || 0))) { out[k][i] = y; fromB = true; } else { out[k][i] = x; if (!y || (x.m || 0) > (y.m || 0)) fromA = true; }
    }
    return { out, fromA, fromB };
  }
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return valid(d) ? { ...blank(), ...d } : null; } catch { return null; } };
  const warn = () => MT.toast?.('This browser is out of storage. Export your prompts to keep them safe.');
  // Without the app the browser's database is the main copy. The small store is quick but holds about 5 MB, so a library
  // that outgrows it leaves only its newest changes there. They are safe at once, even if the tab closes before the database is done.
  const LATE = KEY + '.late.', mine = LATE + id(); let saved = 0, met = [];
  function keep() {
    if (!full) try { localStorage.setItem(KEY, JSON.stringify(data)); return; } catch { if (served) { if (!online) warn(); return; } full = true; }
    const late = blank(); for (const k of KINDS) for (const x of Object.values(data[k])) if ((x.m || 0) > saved) late[k][x.id] = x; try { localStorage.setItem(mine, JSON.stringify(late)); } catch {}
  }
  function lateOnes() { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(LATE)) try { const d = JSON.parse(localStorage.getItem(k)); if (valid(d)) { data = merge(data, { ...blank(), ...d }).out; met.push(k); } } catch {} } if (met.length) dirty = true; }
  async function shelve() {
    if (!MT.shed) return false; const mark = now(), old = met; dirty = false;
    try { await MT.shed.keep(data, merge); saved = Math.max(saved, mark); met = met.filter(k => !old.includes(k)); if (full) { localStorage.removeItem(KEY); keep(); } old.forEach(k => localStorage.removeItem(k)); } catch { dirty = true; if (full) warn(); }
    return false;
  }
  let gen = 0, hold = 0, held = false; const emit = why => { gen++; if (hold && why !== 'status') { held = true; return; } listeners.forEach(f => f(why)); };
  const setOnline = v => { if (online !== v) { online = v; emit('status'); } };
  const call = async (path, opt = {}, ms = 4000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), ms); try { return await fetch(path, { cache: 'no-store', signal: c.signal, ...opt, headers: { 'X-Moontide': '1', ...opt.headers } }); } finally { clearTimeout(t); } };

  async function sync() {
    if (!served) return shelve();
    if (busy) { again = true; return online; }
    busy = true;
    try {
      const res = await call('/api/library'); if (!res.ok) throw new Error(res.status);
      const remote = await res.json(); if (!valid(remote.data)) throw new Error('bad library');
      dirty = false;
      const { out, fromA, fromB } = merge(data, remote.data); rev = remote.rev;
      if (fromB) { data = out; keep(); emit('remote'); }
      if (fromA) {
        const put = await call('/api/library', { method: 'PUT', body: JSON.stringify(data), headers: { 'If-Match': String(rev), 'Content-Type': 'application/json' } });
        if (put.status === 409) again = true; else if (!put.ok) throw new Error(put.status); else rev = (await put.json()).rev;
      }
      setOnline(true);
    } catch { dirty = true; setOnline(false); }
    busy = false;
    if (again) { again = false; return sync(); }
    return online;
  }
  async function poll() {
    if (document.hidden && !dirty) return;
    try { const r = await (await call('/api/rev')).json(); if (dirty || !online || r.rev !== rev) sync(); } catch { setOnline(false); }
  }
  // Undo covers whole actions: everything changed in one go comes back in one go.
  const past = []; let group = null;
  const seal = () => { if (group?.length) { for (const x of group) x.now = data[x.kind][x.i]; past.push(group); if (past.length > 60) past.shift(); } group = null; };
  const note = (kind, i) => { if (!group) { const g = group = []; queueMicrotask(() => { if (group === g) seal(); }); } if (!group.some(x => x.kind === kind && x.i === i)) group.push({ kind, i, was: data[kind][i] }); };
  const touch = () => { dirty = true; if (hold) return; keep(); clearTimeout(timer); timer = setTimeout(sync, 300); };

  const S = MT.store = {
    get online() { return online; }, get served() { return served; }, get data() { return data; }, get gen() { return gen; }, id, now,
    on: f => { listeners.add(f); return () => listeners.delete(f); },
    // Many changes that belong together: saved once, drawn once, undone once.
    batch(f) { hold++; try { return f(); } finally { if (!--hold && held) { held = false; touch(); emit('change'); } } },
    async load() {
      const local = read(); if (local) data = local;
      if (!served && MT.shed) try { const kept = await MT.shed.load(); if (valid(kept)) data = merge({ ...blank(), ...kept }, data).out; MT.shed.tidy(data).catch(() => {}); if (local) dirty = true; else full = Object.keys(kept?.prompts || {}).length > 0; lateOnes(); saved = met.length ? 0 : now(); } catch {}
      const ok = await sync();
      if (!Object.keys(data.prompts).length && !Object.keys(data.folders).length) { data = MT.starter(); touch(); }
      if (served) { setInterval(poll, 3000); addEventListener('focus', poll); document.addEventListener('visibilitychange', poll); }
      else navigator.storage?.persist?.().catch(() => {});
      const other = d => { if (!valid(d)) return; const r = merge(data, { ...blank(), ...d }); if (r.fromB) { data = r.out; emit('remote'); } };
      if (!served && MT.shed) { MT.shed.on(async () => other(await MT.shed.load())); document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) shelve(); }); }
      addEventListener('storage', e => { if (e.key !== KEY) return; const d = read(); other(d); });
      addEventListener('pagehide', () => { if (dirty) { keep(); sync(); } });
      return ok;
    },
    folders: () => Object.values(data.folders).filter(f => !f.deleted),
    prompts: () => Object.values(data.prompts).filter(p => !p.deleted),
    folder: i => { const f = data.folders[i]; return f && !f.deleted ? f : null; },
    prompt: i => { const p = data.prompts[i]; return p && !p.deleted ? p : null; },
    // Parent of a folder, treating missing parents and loops as the top level.
    parent(i) { const f = S.folder(i), p = f && S.folder(f.parent); if (!p) return null; const seen = new Set([i]); for (let c = p; c; c = S.folder(c.parent)) { if (seen.has(c.id)) return null; seen.add(c.id); } return p.id; },
    path(i) { const out = []; for (let c = i; c && S.folder(c); c = S.parent(c)) out.unshift(S.folder(c)); return out; },
    under(i) { const set = new Set([i]); let grew = true; while (grew) { grew = false; for (const f of S.folders()) if (!set.has(f.id) && set.has(S.parent(f.id))) { set.add(f.id); grew = true; } } return set; },
    putFolder(o) { const f = { id: id(), name: 'New folder', parent: null, color: 0, order: Date.now(), ...(data.folders[o.id] || {}), ...o, m: now() }; note('folders', f.id); data.folders[f.id] = f; touch(); emit('change'); return f; },
    putPrompt(o, quiet) { const t = Date.now(), p = { id: id(), title: '', body: '', folder: null, tags: [], fav: false, created: t, updated: t, copies: 0, ...(data.prompts[o.id] || {}), ...o, m: now() }; if (!quiet) note('prompts', p.id); data.prompts[p.id] = p; touch(); emit(quiet ? 'typing' : 'change'); return p; },
    put(kind, o) { const x = { id: id(), ...(data[kind][o.id] || {}), ...o, m: now() }; note(kind, x.id); data[kind][x.id] = x; touch(); emit('change'); return x; },
    drop(kind, i) { note(kind, i); data[kind][i] = { id: i, deleted: true, m: now() }; touch(); emit('change'); },
    get last() { return group || past[past.length - 1] || null; }, // the newest change, to undo it by name later
    undo(which) {
      seal(); const at = which ? past.indexOf(which) : past.length - 1, g = past[at]; if (!g) return false; past.splice(at, 1); const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      // Only what this change did is put back. Anything written since stays.
      const mend = (was, then, cur) => { const o = { ...cur }; for (const k of new Set([...Object.keys(was), ...Object.keys(then || {})])) if (k !== 'm' && !same(was[k], then?.[k]) && same(cur[k], then?.[k])) o[k] = was[k]; return o; };
      for (const { kind, i, was, now: then } of g) data[kind][i] = was ? { ...(data[kind][i] === then || !data[kind][i] || data[kind][i].deleted ? was : mend(was, then, data[kind][i])), m: now() } : { id: i, ...(kind === 'islands' && S.firstIsle?.(i) ? {} : { deleted: true }), m: now() }; touch(); emit('change'); return true; },
    packs: () => Object.values(data.packs).filter(p => !p.deleted && !p.nudge).sort((a, b) => a.name.localeCompare(b.name)),
    nudges: () => Object.values(data.packs).filter(p => !p.deleted && p.nudge),
    pack: i => { const p = data.packs[i]; return p && !p.deleted ? p : null; },
    bits: () => Object.values(data.bits).filter(b => !b.deleted).sort((a, b) => a.name.localeCompare(b.name)),
    people: () => Object.values(data.people).filter(p => !p.deleted), person: i => { const p = data.people[i]; return p && !p.deleted ? p : null; },
    get prefs() { const p = data.prefs.main; return p && !p.deleted ? p : {}; }, pref(o, quiet) { if (!quiet) return S.put('prefs', { id: 'main', ...o }); data.prefs.main = { ...data.prefs.main, id: 'main', deleted: undefined, ...o, m: now() }; touch(); }, // a quiet change is not something to undo
    // Keeps the text as it was. The best one is never thrown away.
    snapshot(i) { const p = S.prompt(i); if (!p || !p.body.trim()) return; const v = p.versions || []; if (v[0]?.body === p.body) return; const all = [{ t: p.updated, body: p.body }, ...v], cut = all.filter((x, k) => k < 30 || x.best); S.putPrompt({ id: i, versions: cut }, true); },
    call,
    importJSON(d) {
      if (!valid(d)) return -1; let n = 0; const BAD = ['__proto__', 'constructor', 'prototype'];
      const safe = o => o && typeof o === 'object' && typeof o.id === 'string' && !BAD.includes(o.id), str = v => typeof v === 'string' ? v : '', strs = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [];
      // A file from elsewhere is only data: plain values, web links, and nothing nested without end.
      const plain = (v, k = '', deep = 0) => {
        if (typeof v === 'string') return /^(url|href|avatar)$/.test(k) && !/^https?:\/\//i.test(v) ? '' : v; if (v === null || typeof v === 'boolean' || typeof v === 'number') return v; if (typeof v !== 'object' || deep > 6) return undefined;
        if (Array.isArray(v)) return v.slice(0, 2000).map(x => plain(x, k, deep + 1)).filter(x => x !== undefined); const o = {}; for (const [q, x] of Object.entries(v)) if (!BAD.includes(q)) { const y = plain(x, q, deep + 1); if (y !== undefined) o[q] = y; } return o;
      };
      const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? plain(v) : undefined, list = v => Array.isArray(v) ? plain(v).filter(x => x && typeof x === 'object') : [], files = v => list(v).filter(f => typeof f.id === 'string' || typeof f.path === 'string'), some = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== 0 && v !== false && !(Array.isArray(v) && !v.length)));
      const gone = (k, i) => !data[k][i] || data[k][i].deleted;
      for (const f of Object.values(d.folders)) if (safe(f) && !f.deleted && gone('folders', f.id)) data.folders[f.id] = { id: f.id, name: str(f.name) || 'Folder', parent: str(f.parent) || null, context: str(f.context), color: +f.color || 0, order: +f.order || 0, ...some({ files: files(f.files), island: str(f.island), also: strs(f.also) }), m: now() };
      for (const p of Object.values(d.prompts)) if (safe(p) && !p.deleted && gone('prompts', p.id)) {
        n++; data.prompts[p.id] = {
          id: p.id, title: str(p.title), body: str(p.body), folder: str(p.folder) || null, tags: strs(p.tags), fav: !!p.fav, trashed: !!p.trashed, created: +p.created || Date.now(), updated: +p.updated || Date.now(), copies: +p.copies || 0,
          agents: list(p.agents).filter(a => typeof a.id === 'string').map(a => ({ id: a.id, note: str(a.note) })), packs: strs(p.packs), versions: list(p.versions).filter(v => typeof v.body === 'string').map(v => ({ ...v, t: +v.t || 0, best: !!v.best })),
          ...some({ source: obj(p.source), settings: obj(p.settings), sources: list(p.sources), media: list(p.media), files: files(p.files), tried: list(p.tried), without: strs(p.without), next: plain(p.next), last: str(p.last), abbr: str(p.abbr), cid: str(p.cid), caughtAt: +p.caughtAt || 0, inbox: +p.inbox || 0, temp: +p.temp || 0, used: +p.used || 0, pin: !!p.pin, archived: !!p.archived, readPictures: !!p.readPictures, island: str(p.island), also: strs(p.also) }), m: now(),
        };
      }
      for (const p of Object.values(d.packs || {})) if (safe(p) && !p.deleted && gone('packs', p.id)) data.packs[p.id] = { id: p.id, name: str(p.name), text: str(p.text), always: !!p.always, ...(p.nudge ? { nudge: true } : {}), ...some({ for: str(p.for), files: files(p.files), islands: strs(p.islands) }), m: now() };
      for (const k of ['people', 'bits']) for (const p of Object.values(d[k] || {})) if (safe(p) && !p.deleted && gone(k, p.id)) data[k][p.id] = { ...plain(p), name: str(p.name), notes: str(p.notes), text: str(p.text), m: now() };
      for (const p of Object.values(d.islands || {})) if (safe(p) && !p.deleted && gone('islands', p.id)) data.islands[p.id] = { ...plain(p), ...(p.name ? { name: str(p.name) } : {}), files: files(p.files), m: now() };
      for (const p of Object.values(d.models || {})) if (safe(p) && !p.deleted && gone('models', p.id)) data.models[p.id] = { id: p.id, name: str(p.name), m: now() };
      touch(); emit('change'); return n;
    },
    exportJSON: () => { const o = blank(); S.folders().forEach(f => o.folders[f.id] = f); S.prompts().forEach(p => o.prompts[p.id] = p); for (const k of ['packs', 'models', 'people', 'bits', 'islands']) for (const x of Object.values(data[k])) if (!x.deleted) o[k][x.id] = x; return JSON.stringify(o, null, 2); },
    _pull: sync, _merge: merge, _flush: () => { keep(); if (dirty) sync(); },
  };

  MT.starter = () => {
    const t = Date.now(), d = blank();
    const F = (i, name, parent, color, order) => d.folders[i] = { id: i, name, parent, color, order, m: 1 };
    const P = (i, title, folder, tags, body, k, fav) => d.prompts[i] = { id: i, title, folder, tags, body, fav: !!fav, created: t - k, updated: t - k, copies: 0, m: 1 };
    F('s-writing', 'Writing', null, 1, 1); F('s-code', 'Code', null, 0, 2); F('s-review', 'Reviews', 's-code', 3, 1); F('s-dreams', 'Daydreams', null, 2, 3);
    P('s-hello', 'Welcome to Moontide', null, ['start here'], 'Every prompt you keep becomes a star above the sea.\n\nPaste text anywhere on the page to save it.\nPress N for a new prompt, / to search, Z to just watch the water.\nDrag prompts onto folders. Drag folders into folders.\nDrag the moon: when it is high the tide is strong, when it is low the sea goes quiet. The sound follows it.\n\nPut words in double braces, like {{topic}}, and Moontide gives you a box to fill in before you copy.', 0, true);
    P('s-plain', 'Say it in plain words', 's-writing', ['rewrite'], 'Rewrite the text below in plain, warm language. Keep every fact. Cut anything that repeats. Use short sentences.\n\nText:\n{{text}}', 1000);
    P('s-review1', 'Careful code review', 's-review', ['code'], 'Review this change as a careful colleague.\n\nList real bugs first, each with the input that triggers it. Then list anything confusing to read. Skip style nits. If nothing is wrong, say so.\n\n{{code}}', 2000);
    P('s-story', 'A small story before sleep', 's-dreams', ['story', 'calm'], 'Tell me a quiet story of about 300 words set in {{place}}. Nothing goes wrong in it. End with someone falling asleep to a sound.', 3000);
    return d;
  };
})();
