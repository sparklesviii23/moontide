// Where the library and its pictures are kept when there is no Mac app: this browser's own database.
// Nothing here talks to a server.
(() => {
  const MT = window.MT, S = MT.store, pics = new Map(), listeners = new Set(), WEEK = 7 * 864e5, MOST = 100 << 20, PACK = 300 << 20;
  const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp', 'image/heic': 'heic', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
  const soon = (p, ms, why) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error(why)), ms); })]).finally(() => clearTimeout(t)); };
  let db = null;
  const open = () => db ||= soon(new Promise((ok, no) => {
    const r = indexedDB.open('moontide', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kept'); r.result.createObjectStore('pictures', { keyPath: 'id' }); };
    r.onsuccess = () => { r.result.onversionchange = () => { r.result.close(); db = null; }; r.result.onclose = () => { db = null; }; ok(r.result); }; r.onerror = () => no(r.error);
  }), 5000, 'This browser did not open its storage.').catch(e => { db = null; throw e; });
  // One transaction. It counts as done only once the browser says everything is written.
  const run = async (name, mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction(name, mode), out = {}; t.oncomplete = () => ok(out.value); t.onerror = t.onabort = () => no(t.error || new Error('That could not be kept.')); f(t.objectStore(name), out); }); };
  const get = (o, k, f) => { o.get(k).onsuccess = e => f(e.target.result); };

  const line = window.BroadcastChannel ? new BroadcastChannel('moontide') : null, tell = what => line?.postMessage(what);
  if (line) line.onmessage = async ({ data: what }) => { try { if (typeof what === 'string' && what !== 'library') await run('pictures', 'readonly', o => get(o, what, x => { if (x) pics.set(x.id, x); })); listeners.forEach(f => f()); } catch {} };

  const sniff = async f => { // what the file is, not what it says it is
    const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()), at = (i, ...k) => k.every((x, j) => b[i + j] === x), s = String.fromCharCode(...b.slice(4, 12)); if (b.length < 12) return null;
    if (at(0, 0x89, 0x50, 0x4e, 0x47)) return 'image/png'; if (at(0, 0xff, 0xd8, 0xff)) return 'image/jpeg'; if (at(0, 0x47, 0x49, 0x46, 0x38)) return 'image/gif'; if (at(0, 0x52, 0x49, 0x46, 0x46) && s.endsWith('WEBP')) return 'image/webp'; if (at(0, 0x1a, 0x45, 0xdf, 0xa3)) return 'video/webm';
    if (s.startsWith('ftyp')) return s.endsWith('qt  ') ? 'video/quicktime' : /hei|mif/.test(s) ? 'image/heic' : s.includes('avif') ? 'image/avif' : 'video/mp4'; return null;
  };
  // The first 16 bytes of the SHA-256, the same name the Mac app gives a file, so a picture keeps its name when it moves.
  const name = async (f, type) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer())).slice(0, 16)].map(x => x.toString(16).padStart(2, '0')).join('') + '.' + EXT[type];
  const small = async (f, type) => {
    const u = URL.createObjectURL(f), clip = type.startsWith('video'), el = document.createElement(clip ? 'video' : 'img');
    try {
      await soon(new Promise((ok, no) => { el.onerror = () => no(new Error()); if (clip) { el.muted = true; el.playsInline = true; el.preload = 'auto'; el.onloadeddata = () => { el.onseeked = ok; el.currentTime = Math.min(.4, (el.duration || 1) / 2); }; } else el.onload = ok; el.src = u; }), 15000, '');
      const w = el.videoWidth || el.naturalWidth, h = el.videoHeight || el.naturalHeight; if (!w || !h) throw new Error(); const k = Math.min(1, 520 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
      const x = c.getContext('2d'); x.fillStyle = '#21245e'; x.fillRect(0, 0, c.width, c.height); x.drawImage(el, 0, 0, c.width, c.height); return { w, h, small: await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error()), 'image/jpeg', .84)) };
    } catch { throw new Error(clip ? 'This browser cannot open that clip.' : 'This browser cannot open that picture.'); } finally { el.removeAttribute('src'); URL.revokeObjectURL(u); }
  };

  MT.shed = {
    on: f => listeners.add(f),
    async load() { let lib = null; await run('kept', 'readonly', o => get(o, 'library', x => { lib = x || null; })); try { const all = await run('pictures', 'readonly', (o, out) => { o.getAll().onsuccess = e => { out.value = e.target.result; }; }); for (const x of all) pics.set(x.id, x); } catch {} return lib; },
    // Another tab may have written since. Both sides are joined inside one transaction, so neither is lost.
    async keep(data, merge) { await run('kept', 'readwrite', o => get(o, 'library', x => o.put(x ? merge(data, x).out : data, 'library'))); tell('library'); },
    has: id => pics.has(id),
    url(id, little) { const x = pics.get(id), k = little ? 'smallUrl' : 'fullUrl'; return x ? x[k] ||= URL.createObjectURL(little ? x.small : x.full) : ''; },
    async add(f) {
      if (f.size > MOST) throw new Error('That file is too large to keep here. The most is 100 MB.'); const type = await sniff(f); if (!type) throw new Error('That kind of file cannot be kept as a picture.');
      const id = await name(f, type), old = pics.get(id); if (old) return { id, type, bytes: old.bytes, w: old.w, h: old.h };
      const x = { id, type, bytes: f.size, t: Date.now(), full: new Blob([f], { type }), ...await small(f, type) };
      try { await run('pictures', 'readwrite', o => o.put(x)); } catch (e) { throw new Error(e?.name === 'QuotaExceededError' ? 'This browser is out of room for pictures.' : 'This browser could not keep that picture.'); }
      pics.set(id, x); tell(id); return { id, type, bytes: x.bytes, w: x.w, h: x.h };
    },
    // Pictures no prompt uses any more go after a week, which leaves time to undo.
    async tidy(data) {
      const used = new Set(); for (const p of Object.values(data.prompts)) for (const m of p.media || []) used.add(m.id); for (const p of Object.values(data.people)) if (p.avatar) used.add(p.avatar);
      const gone = [...pics.values()].filter(x => !used.has(x.id) && Date.now() - x.t > WEEK); if (!gone.length) return; await run('pictures', 'readwrite', o => gone.forEach(x => o.delete(x.id))); gone.forEach(x => pics.delete(x.id));
    },
    // An export with its pictures inside. Returns the file, and how many pictures were too much for it.
    async pack(text) {
      const parts = [text.trim().replace(/\}$/, ',"pictures":{')]; let sum = 0, left = 0, n = 0;
      for (const x of [...pics.values()].sort((a, b) => a.bytes - b.bytes)) { if (sum + x.bytes > PACK) { left++; continue; } sum += x.bytes; const s = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(x.full); }); parts.push((n++ ? ',' : '') + JSON.stringify(x.id) + ':"' + s.slice(s.indexOf(',') + 1) + '"'); }
      return { file: new Blob([...parts, '}}'], { type: 'application/json' }), left };
    },
  };
  // Pictures that came inside an exported file. Each one is checked like any other new file.
  MT.unpack = async list => { let bad = 0; for (const s of Object.values(list && typeof list === 'object' ? list : {})) try { await MT.upload(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))])); } catch { bad++; } return bad; };
})();
