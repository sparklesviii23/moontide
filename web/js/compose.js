// Puts a prompt together with its context, and sends it: paste into an app, or run here and wait for the boat.
(() => {
  const MT = window.MT, S = MT.store, A = MT.agents, ic = MT.icon;
  const h = MT.h = (sel, props = {}, ...kids) => {
    const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
    for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== null) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v); }
    e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e;
  };
  const VAR = /\{\{\s*([^{}\n]{1,40}?)\s*\}\}/g, PASSED = /^(previous|output)$/, C = MT.compose = {
    named: p => p.title.trim() || p.body.trim().split('\n')[0].slice(0, 80) || 'Untitled',
    ago: t => { const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)} min ago`; if (s < 86400) return `${Math.floor(s / 3600)} h ago`; if (s < 86400 * 30) { const d = Math.floor(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`; } return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); },
    blanks: b => [...new Set([...b.matchAll(VAR)].map(m => m[1]))].filter(k => !PASSED.test(k)),
    fill: (b, v) => b.replace(VAR, (m, k) => v[k]?.trim() ? v[k] : m),
    isText: k => /^(text|code|input|selection|content|clipboard|draft|article|email|notes?|paste|diff|document|message)$/i.test(k),
    // Everything that travels with a prompt, outermost first.
    // Fragments written as [[Name]] stay linked, and become their words when the prompt is sent.
    expand: (t, depth = 0) => depth > 3 ? t : t.replace(/\[\[([^\[\]\n]{1,60})\]\]/g, (m, n) => { const b = S.bits().find(x => x.name.toLowerCase() === n.trim().toLowerCase()); return b ? C.expand(b.text, depth + 1) : m; }),
    context(p, agent) {
      if (p.bare) return [];
      const out = [], off = new Set(p.without || []);
      const at = S.has(p) ? S.at : S.isleOf(p), w = S.isle(at); if (w?.context?.trim()) out.push({ id: 'isle:' + at, name: w.name, text: w.context.trim(), folder: true, off: off.has('isle:' + at) });
      for (const k of S.packs()) if (((k.always && S.packOn(k, at)) || (p.packs || []).includes(k.id)) && k.text.trim() && (!k.for || (agent && (k.for === agent || k.for === agent.split(':')[0] + ':any')))) out.push({ id: k.id, name: k.name, text: k.text.trim(), always: !!k.always, off: off.has(k.id) });
      for (const f of S.path(p.folder)) if (f.context?.trim()) out.push({ id: 'folder:' + f.id, name: f.name, text: f.context.trim(), folder: true, off: off.has('folder:' + f.id) });
      return out;
    },
    build(p, agent, vals = {}, more = '') {
      const ctx = C.context(p, agent).filter(c => !c.off), a = A.provider(agent), note = (p.agents || []).filter(x => x.id === agent || x.id === a?.id + ':any').map(x => x.note?.trim()).filter(Boolean).join('\n\n');
      return (ctx.length ? 'Keep this in mind:\n\n' + ctx.map(c => `# ${c.name}\n${c.text}`).join('\n\n') + '\n\n---\n\n' : '') + C.fill(C.expand(p.body.trim()), vals) + more + (note ? '\n\n' + C.fill(note, vals) : '');
    },
    target: p => (p.agents || []).some(a => a.id === p.last) ? p.last : p.agents?.[0]?.id || null,
    chain(p) { const out = [], seen = new Set([p.id]); let c = p; while (c.next && out.length < 7) { const n = S.prompt(c.next.id); if (!n || n.trashed || seen.has(n.id)) break; out.push({ prompt: n, ask: c.next.ask !== false }); seen.add(n.id); c = n; } return out; },
    allBlanks: p => [...new Set([p, ...C.chain(p).map(x => x.prompt)].flatMap(x => C.blanks(C.expand(x.body))))],
    used(p, agent) { S.putPrompt({ id: p.id, ...(S.prefs.noUsage ? {} : { used: Date.now(), copies: (p.copies || 0) + 1 }), ...(agent ? { last: agent } : {}) }, true); },
  };

  const post = async (path, body = {}, ms) => { const r = await S.call(path, { method: 'POST', body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } }, ms), d = await r.json(); if (!r.ok) throw new Error(d.error || 'Something went wrong.'); return d; };
  MT.copyText = async text => { const b = window.webkit?.messageHandlers?.moontide; if (b) { b.postMessage({ do: 'copy', text }); return true; } try { await navigator.clipboard.writeText(text); return true; } catch { const t = h('textarea', { value: text }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } };
  MT.send = {
    // Opens the agent with the prompt waiting. Returns what to tell the person.
    async paste(agent, text, go = false) {
      const a = A.get(agent), p = a.provider; let how = null;
      if (S.served) try { how = (await post('/api/open', { agent, text, go })).how; } catch {}
      if (!how) { if (go && p.send && text.length < 3000) { open(p.send + encodeURIComponent(text), '_blank', 'noopener'); how = 'sent'; } else if (p.fill && a.name !== 'dots' && text.length < 3000) { open(p.fill + encodeURIComponent(text), '_blank', 'noopener'); how = 'filled'; } else { await MT.copyText(text); if (p.url) open(p.url, '_blank', 'noopener'); how = 'copied'; } }
      const model = agent.endsWith(':any') || a.name === 'dots' ? '' : ` Pick ${a.name} there if it is not already.`;
      return how === 'sent' ? `${p.app} has it and is starting.` : how === 'filled' ? `Waiting in ${p.app}. Press Return when you are ready.${model}` : how === 'pasted' ? `Pasting into ${p.app}. Press Return when you are ready.${model}` : p.id === 'local' ? 'Copied. Run needs Ollama to be open.' : `Copied. Press Cmd+V in ${a.name === 'dots' ? 'dots' : p.app}.${model}`;
    },
    async run(p, agent, vals, hidden, extra) { const files = new Map([[p.id, extra]]); for (const { prompt } of C.chain(p)) if (MT.files) files.set(prompt.id, await MT.files.gather(prompt, C.target(prompt) || agent, true)); const step = (q, a, ask) => ({ title: C.named(q), agent: a, label: A.get(a).name, promptId: q.id, island: S.has(q) ? S.at : S.isleOf(q), text: C.build(q, a, vals, files.get(q.id)?.text || ''), pics: files.get(q.id)?.pics || [], ask }); return post('/api/runs', { private: hidden, steps: [step(p, agent, false), ...C.chain(p).map(({ prompt, ask }) => { const t = C.target(prompt); return step(prompt, t && A.canRun(t) ? t : agent, ask); })] }); },
    again: (run, agent, text) => post('/api/runs', { private: run.private, thread: text ? run.thread : [], steps: [{ title: run.title, agent, label: A.get(agent).name, promptId: run.promptId, island: run.island || '', text: text || run.thread[0].text, ask: false }] }),
    post,
  };

  // Runs at sea, and the ones that came home.
  let rev = -1, list = [], subs = new Set(), timer = 0, first = true;
  MT.runs = {
    get list() { return list; }, on: f => subs.add(f),
    async refresh() {
      clearTimeout(timer); if (!S.served) return;
      try { const d = await (await S.call('/api/runs')).json(); if (d.runs && d.rev !== rev) { const was = new Map(list.map(r => [r.id, r.status])); rev = d.rev; list = d.runs; const home = first ? [] : list.filter(r => r.status !== 'running' && was.get(r.id) === 'running'); first = false; subs.forEach(f => f(home)); } } catch { rev = -1; }
      timer = setTimeout(MT.runs.refresh, list.some(r => r.status === 'running') ? 1200 : document.hidden ? 9000 : 4000);
    },
    get: async id => (await S.call('/api/runs/' + id)).json(), act: (id, what) => post(`/api/runs/${id}/${what}`), drop: id => S.call('/api/runs/' + id, { method: 'DELETE' }),
  };
  MT.meet = async () => { if (!S.served) return; try { const d = await (await S.call('/api/agents')).json(); if (d.ready) { A.ready = d.ready; A.learn(d.models || []); } } catch {} };

  // A small card for choosing a model. Used by the editor, the reader and the summon window.
  MT.pickAgent = (at, now, done, runOnly = false) => {
    document.querySelector('.picker')?.remove(); let pid = A.provider(now || '')?.id || 'openai', old = false; const box = h('div.panel.menu.picker', {}), shut = () => { box.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', esc, true); }, out = e => { if (!box.contains(e.target)) shut(); }, esc = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); shut(); } };
    const pick = id => { shut(); done(id); };
    const draw = () => {
      const provs = MT.PROVIDERS.filter(p => !runOnly || A.ready[p.id]), p = A.provider(pid), all = A.models(pid), shown = all.filter(m => (old || !m.old || m.id === now) && !(runOnly && m.noRun)), any = pid === 'local' ? [] : [{ id: pid + ':any', name: p.models.length ? 'Any' : p.name }];
      box.replaceChildren(...[h('div.tabs', {}, provs.map(q => { const b = h('button' + (q.id === pid ? '.on' : ''), { title: q.name, 'aria-label': q.name, onclick: () => { pid = q.id; old = false; draw(); } }, MT.picto(q.id + ':any', 24)); return b; })),
        h('p.who', {}, p.name), h('div.grid', {}, [...shown, ...any].map(m => h('button.model' + (m.id === now ? '.on' : ''), { onclick: () => pick(m.id) }, MT.picto(m.id, 32), h('span', {}, m.name)))),
        pid === 'local' && !all.length && h('p.hint', {}, 'Open Ollama to see the models on this Mac.'),
        all.some(m => m.old) && !old && h('button.mini', { onclick: () => { old = true; draw(); } }, 'Older models'),
        h('input.own', { placeholder: 'Or type another model', 'aria-label': 'Another model name', maxLength: 60, spellcheck: false, onkeydown: e => { const v = e.target.value.trim(); if (e.key === 'Enter' && v) { e.preventDefault(); const known = all.find(m => m.name.toLowerCase() === v.toLowerCase()), id = known ? known.id : `${pid}:${v.replace(/\s+/g, '-')}`; if (!known) S.put('models', { id, name: v }); pick(id); } } })].filter(Boolean));
      const r = at.getBoundingClientRect(); box.style.left = Math.max(10, Math.min(r.left, innerWidth - 348)) + 'px'; const up = r.top - box.offsetHeight - 10; box.style.top = Math.max(10, r.bottom + box.offsetHeight + 12 < innerHeight ? r.bottom + 9 : up) + 'px';
    };
    document.body.append(box); draw(); setTimeout(() => { addEventListener('pointerdown', out, true); addEventListener('keydown', esc, true); }, 0);
  };

  // Just enough Markdown for an answer to read well. Builds nodes, never HTML text.
  MT.prose = text => {
    const box = h('div.prose', {}), inline = s => s.split(/(`[^`\n]+`|\*\*[^*\n]+\*\*)/).map(t => t.startsWith('`') && t.length > 2 ? h('code', {}, t.slice(1, -1)) : t.startsWith('**') && t.length > 4 ? h('b', {}, t.slice(2, -2)) : t);
    text.split(/(^```[^\n]*\n[\s\S]*?(?:^```[ \t]*$|(?![\s\S])))/m).forEach(part => {
      if (/^```/.test(part)) { const code = part.replace(/^```[^\n]*\n/, '').replace(/\n?```\s*$/, ''); box.append(h('div.code', {}, h('button.mini', { onclick: async e => { await MT.copyText(code); e.target.textContent = 'Copied'; } }, 'Copy'), h('pre', {}, code))); return; }
      let ul = null; for (const line of part.split('\n')) { const li = /^\s*(?:[-*•]|\d+[.)])\s+(.*)/.exec(line), hd = /^#{1,6}\s+(.*)/.exec(line); if (li) { if (!ul) box.append(ul = h('ul', {})); { const n = /^\s*(\d+[.)])/.exec(line); ul.append(h('li' + (n ? '.num' : ''), {}, n ? n[1] + ' ' : '', inline(li[1]))); } continue; } if (!line.trim()) { continue; } ul = null; if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) box.append(h('hr', {})); else box.append(hd ? h('h4', {}, inline(hd[1])) : h('p', {}, inline(line))); }
    }); return box;
  };
})();
