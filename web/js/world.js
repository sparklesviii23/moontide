// Everything between the islands: travelling, the compass, moving things across, word from elsewhere, and shaping an island.
(() => {
  const MT = window.MT, S = MT.store, h = MT.h, ic = MT.icon, C = MT.compose, A = MT.agents;
  let app = null, sailing = false, flock = [], flying = 0, compass = null;
  const still = () => S.prefs.motion === 'still' || matchMedia('(prefers-reduced-motion: reduce)').matches, look = o => ({ env: MT.env[o.env] ? o.env : 'cove', sky: o.sky || '', air: o.air || '', lamp: o.lamp || '', sail: o.sail || 'cream', ...(o.extras ? { extras: o.extras } : {}) }), here = () => S.isle(S.at), many = (n, w) => `${n} ${n === 1 ? w : w + 's'}`;
  const ambience = (o, secs = 2) => MT.sound.mix({ ...(MT.env[o.env] || MT.env.cove).mix, ...(o.sound || {}) }, secs);

  // ---------- travelling ----------
  const HOW = { scenic: 1, short: 1, instant: 1 };
  function pace(id, how) { if (still()) return 'instant'; if (HOW[how]) return how; if (HOW[S.prefs.travel]) return S.prefs.travel; const u = app.ui; return !u.been?.[id] || (u.sails || 0) < 4 ? 'scenic' : 'short'; }
  function travel(id, how) {
    if (sailing) { MT.scene.finish(); if (sailing) return; } const to = S.isle(id), from = here(); if (!to || id === S.at) return; const mode = pace(id, how), u = app.ui;
    app.stow(); u.before = S.at; u.isle = id; u.been = { ...u.been, [id]: (u.been?.[id] || 0) + 1 }; if (mode !== 'instant') u.sails = (u.sails || 0) + 1; app.saveUI(); S.pref({ isle: id }, true); // if the window closes on the way, it opens again where you were going
    const swap = () => { S.at = id; if (to.secret && !to.found) S.putIsle({ id, found: Date.now() }); app.unstow(); quiet(); face(); }, land = () => { sailing = false; document.body.classList.remove('sailing'); $('skip')?.remove(); app.arrive(); welcome(to.name); song(to); wing(); };
    if (mode === 'instant') { swap(); MT.scene.isle(look(to), .8); ambience(to, 1); return land(); }
    sailing = true; document.body.classList.add('sailing'); if (document.activeElement !== document.body) document.activeElement?.blur?.(); ambience(to, mode === 'short' ? 2 : 8); const all = MT.env[look(from).env].gifts || ['flower'], gift = mode === 'scenic' && Math.random() < .16 ? all[Math.floor(Math.random() * all.length)] : null, glim = mode === 'scenic' && !to.secret && !from.secret && Math.random() < (S.isle(S.HOLLOW).found ? .1 : .34);
    MT.scene.travel({ to: look(to), dir: to.x >= from.x ? 1 : -1, mode, gift, glim, mid: swap, end: land }); if (mode === 'scenic' && u.sails <= 3) setTimeout(() => { if (sailing) document.body.append(h('p', { id: 'skip' }, 'Click or press Esc to be there now')); }, 2600);
  }
  // Firefly Hollow has no library and no tools. There is the map to leave by, the music, and a page to write on.
  let page = null; function quiet() { const on = !!here().secret; document.body.classList.toggle('hollow', on); if (!on) shut(); else if (!$('jot')) $('corner').append(h('button.round', { id: 'jot', title: 'A page to write on', 'aria-label': 'A page to write on', onclick: () => page ? shut() : jot() }, ic('pen'))); }
  const pen = v => S.putIsle({ id: S.HOLLOW, note: v }); function shut() { if (!page) return; clearTimeout(page.wait); if (page.dirty) pen(page.text.value); page.remove(); page = null; $('jot')?.focus({ preventScroll: true }); }
  function jot(more) {
    if (!page) { const text = h('textarea', { placeholder: 'Anything, or nothing.', 'aria-label': 'Your page', value: S.isle(S.HOLLOW).note || '', oninput: () => { page.dirty = true; clearTimeout(page.wait); page.wait = setTimeout(() => { if (page) { pen(text.value); page.dirty = false; } }, 500); } }); page = h('div', { id: 'page', role: 'group', 'aria-label': 'Your page' }, text, h('div.foot', {}, h('button.mini', { title: 'Copies this page to Moonlit Cove as a prompt', onclick: () => { const v = text.value.trim(); if (!v) return text.focus(); S.putPrompt({ title: v.split('\n')[0].slice(0, 60), body: v }); app.toast(`Kept on ${S.isle(S.HOME).name}. The page stays here too.`); } }, 'Keep as a prompt'), h('button.sq', { title: 'Close (Esc)', 'aria-label': 'Close the page', onclick: shut }, ic('x', 1)))); page.text = text; page.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } }); document.body.append(page); }
    if (more) { page.text.value = [page.text.value.trimEnd(), more].filter(Boolean).join('\n\n'); page.dirty = true; } page.text.focus(); addEventListener('pagehide', () => { if (page?.dirty) pen(page.text.value); }, { once: true });
  }
  const $ = i => document.getElementById(i), back = () => { const b = S.isle(app.ui.before); if (b && b.id !== S.at) travel(b.id); else openMap(); };
  function welcome(name) { $('welcome')?.remove(); const w = h('div', { id: 'welcome', 'aria-live': 'polite' }, h('span', {}, ...[...name].map((c, i) => { const l = h('i', {}, c === ' ' ? '\u00a0' : c); l.style.animationDelay = Math.min(i * 45, 900) + 'ms'; return l; }))); document.body.append(w); setTimeout(() => w.classList.add('gone'), 2700); setTimeout(() => w.remove(), 3400); }
  function song(o) { const l = o.song && MT.parseYT(o.song), t = MT.disc.track; if (!l || (t && (t.v || t.list) === (l.v || l.list))) return; app.play(o.song); }
  // Any key brings the boat in at once; the key then does what it always does.
  addEventListener('keydown', e => { if (!sailing || ['Shift', 'Meta', 'Control', 'Alt'].includes(e.key)) return; MT.scene.finish(); if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  // ---------- the map and its small button ----------
  const ctx = { memory: i => i === S.at ? { ...app.ui.at?.[i], open: app.openId() || app.ui.at?.[i]?.open } : app.ui.at?.[i] || {}, read: id => app.read(id), travel: (id, how) => travel(id, how), menu, shelf, found: (x, y) => shape({ name: '', env: 'cove', x, y }, true), give };
  function openMap(o) { if (sailing) MT.scene.finish(); app.hush(); MT.map.open(ctx, o); }
  function button() {
    compass = h('button.round.zone', { id: 'compass', onclick: () => openMap() }, ic('compass')); let t = 0;
    compass.zone = { ok: d => !!(d.prompt || d.folder), linger() { clearTimeout(t); t = setTimeout(() => { if (document.body.classList.contains('dragging') && !MT.map.small) MT.map.open(ctx, { small: true }); }, 240); }, leave() { clearTimeout(t); }, drop: d => { clearTimeout(t); if (MT.map.small) MT.map.close(); openMap({ carry: { what: d, name: title(d) } }); } }; face(); return compass;
  }
  function face() {
    const o = here(), p = $('phase'); if (p) p.textContent = `${o.name}, ${MT.scene.phaseName()}`; if (!compass) return; const away = S.isles().filter(x => x.id !== S.at).map(x => [x, MT.map.news(x.id)]), ask = away.find(([, n]) => n.ask.length), home = away.find(([, n]) => n.back.length), mail = away.find(([, n]) => n.mail), w = ask || home || mail;
    const say = w ? ask ? `Someone needs you on ${w[0].name}` : home ? `Something is waiting on ${w[0].name}` : `New bottles on ${w[0].name}` : `Map, ${o.name}`; compass.title = `${say} (M)`; compass.setAttribute('aria-label', say); compass.classList.toggle('lit', !!(ask || home)); compass.classList.toggle('soft', !ask && !home && !!mail);
  }

  // ---------- things that travel ----------
  const title = d => d.prompt ? C.named(S.prompt(d.prompt)).slice(0, 36) : d.folder ? S.folder(d.folder).name : many(d.many.length, 'prompt');
  function give(d, id, then, how = 'move') {
    const w = S.isle(id), ids = d.prompt ? [d.prompt] : d.many || [], name = title(d), from = d.folder ? S.isleOf(S.folder(d.folder)) : null; if (!w) return; if (how !== 'copy' && (d.folder ? from === id : ids.every(i => S.isleOf(S.prompt(i)) === id))) { app.toast(`${name} already lives on ${w.name}.`); return then?.(); }
    S.batch(() => { if (d.folder) how === 'copy' ? S.copyFolder(d.folder, id) : how === 'share' ? S.share('folder', d.folder, id, true) : S.moveFolder(d.folder, id); else for (const i of ids) how === 'copy' ? S.copyPrompt(i, id) : how === 'share' ? S.share('prompt', i, id, true) : S.movePrompt(i, id); });
    app.moved(d); then?.(); if (!still()) { const r = compass?.getBoundingClientRect(); setTimeout(() => MT.scene.post(d.at || { x: r ? r.left - 40 : innerWidth * .6, y: r ? r.bottom + 90 : 200 }), MT.map._m ? 480 : 0); }
    app.toast(`${name} ${how === 'copy' ? 'was copied to' : how === 'share' ? 'now shows on' : 'moved to'} ${w.name}.`, 'Undo', app.undo);
  }
  // The same thing without dragging.
  function send(d) {
    let how = 'move'; app.sheet(`Send ${title(d)}`, (box, draw) => {
      const x = d.prompt ? S.prompt(d.prompt) : d.folder ? S.folder(d.folder) : null, home = x ? S.isleOf(x) : null, on = o => how === 'share' && x?.also?.includes(o.id);
      return [h('div.switch', {}, [['move', 'Move'], ['copy', 'Copy'], ['share', 'Show on both']].map(([v, n]) => h('button' + (how === v ? '.on' : ''), { 'aria-pressed': String(how === v), onclick: () => { how = v; draw(); } }, n))), h('p.hint', {}, { move: 'It leaves this island and lives on the other one.', copy: 'Both islands get their own. Changing one leaves the other as it is.', share: 'One and the same on both islands. A change on one shows on the other.' }[how]),
        h('div.picks.places', {}, S.isles().filter(o => how === 'copy' || o.id !== home).map(o => h('button.it' + (on(o) ? '.on' : ''), { 'aria-pressed': how === 'share' ? String(!!on(o)) : null, onclick: () => { if (on(o)) { S.share(d.folder ? 'folder' : 'prompt', x.id, o.id, false); return draw(); } box.close(); give(d, o.id, null, how); } }, MT.map.picture(o, 1), h('span', {}, o.name), on(o) && ic('check', 1.5))))];
    });
  }

  // ---------- word from elsewhere ----------
  // When an agent on another island is done, a small bird flies past with a letter. It never covers what you are doing.
  function wing() {
    clearTimeout(flying); flock = flock.filter(r => { const q = MT.runs.list.find(x => x.id === r.id); return q && !q.seen && MT.map.runIsle(q) !== S.at; }); if (!flock.length || sailing || document.hidden || MT.map.isOpen) { if (flock.length) flying = setTimeout(wing, 4000); return; }
    const r = flock[0], w = S.isle(MT.map.runIsle(r)), says = r.status === 'failed' ? `${r.label} ran aground on ${w.name}` : r.status === 'waiting' ? `${r.label} needs you on ${w.name}` : `${r.label} is back on ${w.name}`; if (still()) { flock.shift(); app.toast(says + '.', 'Read', () => app.read(r.id)); } else if (MT.scene.bird(r.id, says)) flock.shift(); if (flock.length) flying = setTimeout(wing, 19000);
  }
  function runs(home) { for (const r of home) if (MT.map.runIsle(r) !== S.at && r.status !== 'stopped' && app.reading() !== r.id) flock.push(r); wing(); face(); }
  function letter(id, at, done) { const r = MT.runs.list.find(x => x.id === id); if (!r) return done(); const w = S.isle(MT.map.runIsle(r)), spot = { getBoundingClientRect: () => ({ left: at.x - 100, right: at.x, top: at.y - 10, bottom: at.y + 8 }) }; app.popup(spot, ['eye', 'Read it now', () => { done(); app.read(id); }], ['boat', `Sail to ${w.name}`.slice(0, 26), () => { done(); travel(w.id); }], ['clock', 'Leave it for later', done]); }

  // ---------- shaping an island ----------
  function menu(at, o) {
    app.popup(at, ['pen', 'Change this island', () => { MT.map.close(); shape(o); }], o.id !== S.HOME && ['pack', 'Put away for now', () => { if (o.id === S.at) travel(S.HOME, 'instant'); S.putIsle({ id: o.id, archived: true }); app.toast(`${o.name} is put away. Everything on it is safe.`, 'Undo', () => S.putIsle({ id: o.id, archived: false })); }], o.id !== S.HOME && ['trash', 'Let this island go', () => letGo(o), true]);
  }
  function letGo(o) { const n = S.prompts().filter(p => S.isleOf(p) === o.id).length; app.toast(n ? `Let ${o.name} go? Its ${many(n, 'prompt')} will move home to a folder with its name.` : `Let ${o.name} go?`, 'Let go', () => { if (o.id === S.at) travel(S.HOME, 'instant'); S.dropIsle(o.id); app.toast(`${o.name} is gone.`, 'Undo', app.undo); }); }
  function shelf(at, list) { app.popup(at, ...list.map(o => ['isle', `Bring back ${o.name}`.slice(0, 28), () => S.putIsle({ id: o.id, archived: false })])); }
  function shape(o, fresh) { // every choice shows on the real island behind the sheet
    const d = JSON.parse(JSON.stringify(o)), env = () => MT.env[d.env] || MT.env.cove, was = look(here()); let kept = false, open = false; const show = () => { MT.scene.isle(look(d), .45); ambience(d, 1); }; document.body.classList.add('shaping');
    const dots = (list, now, pick, label) => h('div.tints', { role: 'group', 'aria-label': label }, list.map(([k, c, n]) => { const b = h('button' + ((now || list[0][0]) === k ? '.on' : ''), { title: n, 'aria-label': n, 'aria-pressed': String((now || list[0][0]) === k), onclick: () => pick(k) }); b.style.background = c; return b; })), row = (n, ...k) => h('div.set', {}, h('span', {}, n), ...k);
    const fs = [...(o.files || [])], box = app.sheet(fresh ? 'A new island' : o.name, (dlg, draw) => {
      const set = q => { Object.assign(d, q); show(); keepText(); draw(); }, name = h('input.field', { value: d.name || '', placeholder: 'Name this island', maxLength: 40, 'aria-label': 'Name' }), about = h('input.field', { value: d.about || '', placeholder: 'What is it for? Only you see this.', maxLength: 140, 'aria-label': 'What it is for' }), text = h('textarea.field.short', { value: d.context || '', placeholder: 'What should agents know about the work here? Every prompt on this island sends it along.', 'aria-label': 'Background for agents' }), tune = h('input.field', { value: d.song || '', placeholder: 'A YouTube link to play when you arrive', 'aria-label': 'Music' });
      const keepText = () => { d.name = name.value; d.about = about.value; d.context = text.value; d.song = tune.value; }, e = env(), ex = d.extras || e.starts || [], mixv = { ...e.mix, ...(d.sound || {}) }, slide = (k, n) => h('label.tone', {}, h('span', {}, n), h('input', { type: 'range', min: 0, max: 1, step: .05, value: mixv[k], 'aria-label': n, oninput: ev => { d.sound = { ...d.sound, [k]: +ev.target.value }; ambience(d, .3); } }));
      const done = () => { keepText(); if (!d.name.trim()) return name.focus(); kept = true; const song = d.song.trim(); if (song && !MT.parseYT(song)) { kept = false; app.toast('That is not a YouTube link.'); return tune.focus(); } const { id, m, ...rest } = d, r = S.putIsle({ ...(id ? { id } : { order: Date.now() }), ...rest, name: d.name.trim(), about: d.about.trim(), context: d.context.trim(), song, files: fs, env: d.env }); dlg.close(); if (fresh) { app.toast(`${r.name} is on the map.`, 'Sail there', () => travel(r.id)); } };
      setTimeout(() => { if (fresh && !name.value && document.activeElement?.closest?.('dialog') === dlg && document.activeElement.tagName !== 'INPUT') name.focus(); });
      return [name, (o.id !== S.HOME) && h('div.envs', {}, Object.entries(MT.env).filter(([, v]) => !v.secret || S.isle(S.HOLLOW).found).map(([k, v]) => h('button' + (d.env === k ? '.on' : ''), { title: v.about, 'aria-pressed': String(d.env === k), onclick: () => set({ env: k, sky: '', air: '', extras: undefined, sound: undefined }) }, MT.map.picture({ env: k }, 1), h('span', {}, v.name)))),
        row('Sky', dots(Object.entries(e.skies).map(([k, v]) => [k, v.dot, v.name]), d.sky || '', k => set({ sky: k }), 'Sky')), row('Lantern', dots(Object.entries(MT.LAMPS).map(([k, v]) => [k, v.c, v.name]), d.lamp || '', k => set({ lamp: k }), 'Lantern')), row('Sail', dots(Object.entries(MT.SAILS).map(([k, v]) => [k, v[1], k]), d.sail || 'cream', k => set({ sail: k }), 'Sail')),
        row('Weather', h('div.switch', {}, e.air.map(([k, n]) => h('button' + ((d.air || '') === k ? '.on' : ''), { 'aria-pressed': String((d.air || '') === k), onclick: () => set({ air: k }) }, n)))), row('Little things', h('div.switch', {}, e.extras.map(([k, n]) => h('button' + (ex.includes(k) ? '.on' : ''), { 'aria-pressed': String(ex.includes(k)), onclick: () => set({ extras: ex.includes(k) ? ex.filter(x => x !== k) : [...ex, k] }) }, n)))), row('Sounds', h('div.tones', {}, Object.entries({ wind: 'Wind', fire: 'Fireplace', fall: 'Waterfall', creak: 'Docks', bell: 'Bells', chime: 'Chimes', night: 'Night' }).filter(([k]) => k === 'wind' || e.mix[k] > 0 || (k === 'fire' && ['cove', 'snow'].includes(d.env))).map(([k, n]) => slide(k, n)))),
        h('details.said', { open, ontoggle: ev => { open = ev.target.open; } }, h('summary', {}, 'For the prompts here'), h('div.inner', {}, about, h('div.set', {}, h('span', {}, 'New prompts go to'), h('button.chip', { onclick: ev => MT.pickAgent(ev.currentTarget, d.agent, id => { keepText(); d.agent = id; draw(); }) }, ...(d.agent ? [MT.picto(d.agent, 24), A.get(d.agent).name] : ['Any agent'])), d.agent && h('button.sq', { 'aria-label': 'No default agent', title: 'No default agent', onclick: () => { keepText(); d.agent = ''; draw(); } }, ic('x', 1))), text, app.fileRow(fs), tune)),
        h('div.bot', {}, h('span.count', {}), h('button.btn', { onclick: () => dlg.close() }, 'Never mind'), h('button.btn.glow', { onclick: done }, fresh ? 'Place it' : 'Keep'))];
    }); box.classList.add('side'); show(); box.addEventListener('close', () => { document.body.classList.remove('shaping'); const n = here(); MT.scene.isle(kept ? look(n) : was, .45); ambience(n, 1); face(); });
  }

  // ---------- keys ----------
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open], .picker') || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.altKey && /^Digit\d$/.test(e.code)) { e.preventDefault(); const n = +e.code.slice(5), o = S.isles()[n - 1]; if (MT.map.isOpen) MT.map.close(true); if (!n) back(); else if (o) travel(o.id); } else if (!e.altKey && e.key.toLowerCase() === 'm' && !MT.map.isOpen) { e.preventDefault(); openMap(); }
  });

  MT.world = {
    init(a) { app = a; S.at = a.ui.isle && S.isle(a.ui.isle) && !S.isle(a.ui.isle).archived ? a.ui.isle : S.prefs.isle && S.isle(S.prefs.isle) && !S.isle(S.prefs.isle).archived ? S.prefs.isle : S.HOME; const o = here(); a.ui.been = { [o.id]: 1, ...a.ui.been }; MT.scene.isle(look(o)); ambience(o, .2); quiet(); face(); },
    button, travel, back, open: openMap, send, give, shape, menu, runs, letter, face, title, look, skip(there) { MT.scene.finish(); if (there) travel(S.HOLLOW, 'scenic'); }, jot, get hollow() { return !!here().secret; }, get sailing() { return sailing; },
    // Another window may have changed or removed the island we are on.
    check() { if (!app || sailing) return; const o = here(); if (app.ui.isle && !S.isle(app.ui.isle)) { S.at = app.ui.isle = o.id; app.saveUI(); S.pref({ isle: o.id }, true); app.unstow(); quiet(); ambience(o); } const l = look(o), n = MT.scene.look; if (!document.body.classList.contains('shaping') && JSON.stringify(l) !== JSON.stringify(n)) MT.scene.isle(l, .6); face(); },
  };
})();
