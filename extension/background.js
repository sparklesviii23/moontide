// Keeps every capture safe here first, then hands it to the Moontide app. If the app is closed, captures wait.
const store = chrome.storage.local; store.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' });
const get = async k => (await store.get(k))[k], set = o => store.set(o);
let chain = Promise.resolve(); const oneAtATime = f => (chain = chain.then(f, f)); // storage changes never overlap
let port = null;

async function ask(path, body, wait = 6000) {
  const known = port || await get('port') || 4747, key = await get('key');
  const go = async p => { const r = await fetch(`http://localhost:${p}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(wait) }); return { status: r.status, ...(await r.json().catch(() => ({}))) }; };
  for (const p of [known, ...Array.from({ length: 10 }, (x, i) => 4747 + i)].filter((p, i, a) => a.indexOf(p) === i)) try { const r = await go(p); if (r.status === 404 || (r.status === 403 && path !== '/ext/pair')) continue; if (port !== p) { port = p; set({ port: p }); } return r; } catch (e) { if (e.name === 'TimeoutError') break; }
  return { status: 0 };
}
const badge = async () => { const n = Object.keys(await get('queue') || {}).length; chrome.action.setBadgeBackgroundColor({ color: '#6a59c9' }); chrome.action.setBadgeText({ text: n ? String(n) : '' }); if (n) chrome.alarms.create('tide', { periodInMinutes: 1 }); else chrome.alarms.clear('tide'); };

// A capture leaves the queue only after the app has said it is written down.
async function flush(only) {
  const queue = await get('queue') || {}, out = {};
  for (const [cid, c] of Object.entries(queue)) {
    if (only && cid !== only) continue; const r = await ask('/ext/save', c);
    if (r.status === 200) { const done = await get('done') || {}; if (c.source?.url) done[c.source.url] = r.id; const keys = Object.keys(done); if (keys.length > 3000) for (const k of keys.slice(0, 500)) delete done[k]; const now = await get('queue') || {}; delete now[cid]; await set({ queue: now, done }); out[cid] = { state: r.dup ? 'dup' : 'saved', id: r.id }; continue; }
    out[cid] = { state: r.status === 401 ? 'unpaired' : r.status === 0 ? 'waiting' : r.paused ? 'paused' : 'waiting', error: r.error }; if (r.status === 409 && !r.paused) { const now = await get('queue') || {}; delete now[cid]; await set({ queue: now }); out[cid].state = 'refused'; continue; }
    if (r.status === 0 || r.status === 401) break;
  }
  await badge(); return out;
}
const save = c => oneAtATime(async () => {
  try { const queue = await get('queue') || {}; queue[c.cid] = c; await set({ queue }); } catch { return { state: 'full' }; }
  return (await flush(c.cid))[c.cid] || { state: 'waiting' };
});
async function pair(name) { const code = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000); await set({ code }); const r = await ask('/ext/pair', { name, code }, 180000); await set({ code: '' }); if (r.key) { await set({ key: r.key }); oneAtATime(() => flush()); return { ok: true }; } return { error: r.status ? r.error || 'Not allowed in Moontide.' : 'Moontide is not open. Open it and try again.' }; }

const FILES = ['extract.js', 'bottle.js', 'catch.js', 'page.js'];
async function reach(tab, what) {
  if (!tab?.id || !/^https?:|^file:/.test(tab.url || 'https:')) return chrome.runtime.openOptionsPage();
  try { await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: FILES }); await chrome.tabs.sendMessage(tab.id, { moontide: what }); } catch { chrome.action.setBadgeText({ text: '!' }); chrome.action.setTitle({ title: 'Moontide cannot read this page' }); setTimeout(() => { badge(); chrome.action.setTitle({ title: 'Send to Moontide' }); }, 4000); }
}
chrome.runtime.onInstalled.addListener(({ reason }) => { chrome.contextMenus.removeAll(() => { chrome.contextMenus.create({ id: 'send', title: 'Send to Moontide', contexts: ['selection', 'image', 'page', 'video'] }); chrome.contextMenus.create({ id: 'piece', title: 'Keep as a fragment', contexts: ['selection'] }); }); if (reason === 'install') chrome.runtime.openOptionsPage(); badge(); });
chrome.runtime.onStartup.addListener(() => { badge(); oneAtATime(() => flush()); });
chrome.contextMenus.onClicked.addListener((i, tab) => reach(tab, { from: i.selectionText ? 'selection' : i.mediaType === 'image' ? 'image' : 'page', image: i.mediaType === 'image' ? i.srcUrl : '', piece: i.menuItemId === 'piece' }));
chrome.action.onClicked.addListener(tab => reach(tab, { from: 'button' }));
chrome.commands.onCommand.addListener((c, tab) => { if (c === 'save') reach(tab, { from: 'keys' }); });
chrome.alarms.onAlarm.addListener(() => oneAtATime(() => flush()));

chrome.runtime.onMessage.addListener((m, who, reply) => {
  if (who.id !== chrome.runtime.id) return; const own = who.url?.startsWith(chrome.runtime.getURL(''));
  const jobs = {
    save: () => save(m.capture),
    setup: async () => { const h = await ask('/ext/hello', {}, 1500); if (h.folders) await set({ folders: h.folders, home: h.home || '', islands: h.islands || [], island: h.island || 'home' }); return { folders: h.folders || await get('folders') || [], home: h.folders ? h.home : await get('home'), islands: h.islands || await get('islands') || [], island: h.island || await get('island') || 'home', prefs: await get('prefs') || {}, paired: !!await get('key') && h.status !== 401, open: h.status !== 0 }; },
    known: async () => { const done = await get('done') || {}, urls = (m.urls || []).slice(0, 200), mine = urls.filter(u => done[u]); const r = urls.length && await get('key') ? await ask('/ext/known', { urls }, 1500) : {}; return { urls: [...new Set([...mine, ...(r.urls || [])])] }; },
    prefs: async () => { await set({ prefs: { ...(await get('prefs') || {}), ...m.prefs } }); return {}; },
    show: () => ask('/ext/show', { id: m.id }),
    font: async () => { const b = new Uint8Array(await (await fetch(chrome.runtime.getURL('moontide.ttf'))).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { font: btoa(s) }; },
    options: async () => { chrome.runtime.openOptionsPage(); return {}; },
    ...(own ? { pair: () => pair(m.name), state: async () => ({ code: await get('code') || '', waiting: Object.keys(await get('queue') || {}).length }), flush: () => oneAtATime(() => flush()), forget: async () => { await store.remove('key'); return {}; } } : {}),
  };
  const f = jobs[m.do]; if (!f) return; f().then(reply, e => reply({ error: String(e?.message || e) })); return true;
});
