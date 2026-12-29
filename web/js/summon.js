// The small window that appears from anywhere: find, fill, send, gone.
(() => {
  const MT = window.MT, S = MT.store, A = MT.agents, C = MT.compose, h = MT.h, ic = MT.icon, box = document.getElementById('box');
  const tell = m => window.webkit?.messageHandlers?.moontide?.postMessage(m), hide = () => tell({ do: 'hide' });
  let given = {}, q = '', at = 0, chosen = null, vals = {}, list = [], near = null, wait = 0, busy = false;

  const fit = () => requestAnimationFrame(() => tell({ do: 'size', h: Math.ceil(box.getBoundingClientRect().height) + 36 }));
  const live = () => S.prompts().filter(p => !p.trashed && !p.archived), recent = p => Math.max(p.used || 0, p.updated || 0);
  function match() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean), score = p => { const t = C.named(p).toLowerCase(), all = `${t} ${p.body} ${(p.tags || []).join(' ')} ${S.path(p.folder).map(f => f.name).join(' ')} ${(p.agents || []).map(a => A.get(a.id).name).join(' ')} ${S.isle(S.isleOf(p)).name}`.toLowerCase(); if (!words.every(w => all.includes(w))) return -1; return words.reduce((n, w) => n + (t.startsWith(w) ? 4 : t.includes(w) ? 2 : 0), 0); };
    list = live().map(p => [score(p), p]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0] || (b[1].pin ? 1 : 0) - (a[1].pin ? 1 : 0) || recent(b[1]) - recent(a[1])).map(x => x[1]).slice(0, 6);
    if (near?.q === q) for (const id of near.ids) { const p = S.prompt(id); if (p && !p.trashed && !list.includes(p) && list.length < 6) list.push(p); }
    at = Math.min(at, Math.max(0, list.length - 1));
  }
  const blanks = p => C.allBlanks(p), textFor = async (p, agent) => { const x = MT.files ? await MT.files.gather(p, agent, false) : { text: '', warn: [] }; let t = C.build(p, agent || '', vals, x.text); if (given.text && !blanks(p).some(C.isText)) t += '\n\n' + given.text; return t; };

  function choose(p, how) {
    chosen = p; vals = {}; const source = given.text || given.clip || ''; let used = false;
    for (const k of blanks(p)) if (C.isText(k) && source && !used) { vals[k] = source; used = true; }
    if (blanks(p).length || !how) return fill(); send(how);
  }
  async function send(how) {
    if (busy) return; const p = chosen, empty = blanks(p).filter(k => !vals[k]?.trim());
    if (empty.length) { const f = [...box.querySelectorAll('[data-blank]')].find(e => e.dataset.blank === empty[0]); if (f && box.dataset.warned !== empty.join()) { box.dataset.warned = empty.join(); f.focus(); say(`${empty.join(' and ')} is still empty. Press again to send it anyway.`); return; } }
    const agent = C.target(p); busy = true;
    try {
      const whole = await textFor(p, agent), leak = MT.secrets(whole); if (leak.length && box.dataset.sure !== p.id) { box.dataset.sure = p.id; busy = false; return say(`This seems to contain ${leak[0]}. Press again to send it anyway.`); }
      if (given.into && how === 'paste') { C.used(p); S._flush(); busy = false; return tell({ do: 'insert', text: whole }); }
      if (how === 'copy' || !agent) { await MT.copyText(whole); C.used(p); say('Copied.'); }
      else if (how === 'run') { if (!A.canRun(agent)) throw new Error(`${A.get(agent).name} can only be opened from here. Use Paste.`); const extra = given.text && !blanks(p).some(C.isText) ? { ...p, body: p.body + '\n\n' + given.text } : p; await MT.send.run(extra, agent, vals, false, await MT.files?.gather(p, agent, true)); C.used(p, agent); say(`${A.get(agent).name} set sail.`); }
      else { C.used(p, agent); say(await MT.send.paste(agent, whole)); }
      S._flush(); setTimeout(hide, how === 'copy' ? 350 : 700);
    } catch (e) { say(e.message); }
    busy = false;
  }
  function say(t) { const f = box.querySelector('.say'); if (f) f.textContent = t; }
  const foot = p => { const t = p && C.target(p), a = t && A.get(t); return h('div.keys', {}, h('span.say', {}, p ? '' : 'Nothing found'), p && (a || given.into) && h('span', {}, h('kbd', {}, '\u21b5'), given.into ? ' Put it in' : ' Paste'), p && a && A.canRun(t) && h('span', {}, h('kbd', {}, '\u2318\u21b5'), ' Run'), p && h('span', {}, h('kbd', {}, a || given.into ? '\u2325\u21b5' : '\u21b5'), ' Copy')); };

  function find() {
    chosen = null; delete box.dataset.warned; match();
    let input = box.querySelector('#sq'); const rows = h('div.hits', {}, list.map((p, i) => { const t = C.target(p); return h('button.hit' + (i === at ? '.on' : ''), { tabIndex: -1, onclick: () => choose(p, 'paste'), onmousemove: () => { if (at !== i) { at = i; find(); } } }, t ? MT.picto(t, 32) : ic('star'), h('span', {}, h('b', {}, C.named(p)), h('i', {}, (S.isleOf(p) === S.at ? '' : S.isle(S.isleOf(p)).name + ' \u00b7 ') + p.body.replace(/\s+/g, ' ').slice(0, 90)))); }));
    if (!input) { input = h('input', { id: 'sq', value: q, placeholder: given.text ? 'Use the selected text with...' : 'Find a prompt', 'aria-label': 'Find a prompt', spellcheck: false, autocomplete: 'off', oninput: () => { q = input.value.trim(); at = 0; find(); clearTimeout(wait); if (q.length > 3) wait = setTimeout(async () => { const asked = q; try { const { ids } = await MT.send.post('/api/meaning', { q: asked }); if (asked === q && !chosen) { near = { q, ids: ids || [] }; find(); } } catch {} }, 280); } }); box.replaceChildren(h('label.sfind', {}, ic('search'), input)); }
    while (box.children.length > 1) box.lastChild.remove(); box.append(rows, foot(list[at])); if (document.activeElement !== input) input.focus(); fit();
  }
  function fill() {
    const p = chosen, t = C.target(p), agents = h('button.chip', { title: 'Choose an agent', onclick: e => { MT.pickAgent(e.currentTarget, t, id => { const had = p.agents || []; S.putPrompt({ id: p.id, last: id, agents: had.some(a => a.id === id) ? had : [...had, { id, note: '' }] }, true); chosen = S.prompt(p.id); fill(); }); tell({ do: 'size', h: 470 }); } }, t ? [MT.picto(t, 24), A.get(t).name] : [ic('plus', 1.5), 'Choose an agent']);
    box.replaceChildren(h('div.sfind', {}, h('button.sq', { 'aria-label': 'Back', title: 'Back (Esc)', onclick: find }, ic('back')), h('b', {}, C.named(p)), agents), h('div.fills', {}, blanks(p).map(k => h('label', {}, h('span', {}, k), h(C.isText(k) ? 'textarea' : 'input', { value: vals[k] || '', placeholder: 'fill in', 'aria-label': k, 'data-blank': k, rows: 3, oninput: e => { vals[k] = e.target.value; delete box.dataset.warned; } })))), foot(p));
    const f = [...box.querySelectorAll('[data-blank]')]; (f.find(e => !e.value) || f[0] || box.querySelector('.chip')).focus(); fit();
  }

  addEventListener('keydown', e => {
    if (document.querySelector('.picker')) return; const area = e.target.tagName === 'TEXTAREA';
    if (e.key === 'Escape') { e.preventDefault(); return chosen && !given.id ? find() : hide(); }
    if (!chosen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % Math.max(1, list.length); return find(); }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !(area && !e.metaKey && !e.altKey) && e.target.tagName !== 'BUTTON') { e.preventDefault(); const how = e.metaKey ? 'run' : e.altKey ? 'copy' : 'paste'; if (chosen) send(how); else if (list[at]) choose(list[at], how); }
  });
  const ready = S.load().then(() => MT.meet());
  MT.summon = async o => { given = o || {}; q = ''; at = 0; near = null; busy = false; box.replaceChildren(); box.classList.remove('in'); box.offsetWidth; box.classList.add('in'); if (given.sent) { const st = given.seed && MT.sendOff ? MT.sendOff(given.seed, 3) : null; box.replaceChildren(h('div.sent', {}, st, h('p', {}, given.sent))); fit(); setTimeout(() => { if (given.sent) hide(); }, st ? 3000 : 1800); return; } await S._pull?.(); await Promise.race([ready, new Promise(r => setTimeout(r, 1500))]); const p = given.id && S.prompt(given.id); if (p) choose(p); else find(); };
  MT.rest = () => { given = {}; vals = {}; chosen = null; q = ''; document.querySelector('.picker')?.remove(); box.replaceChildren(); };
})();
