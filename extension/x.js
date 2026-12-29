// Reads posts on X. X serves two page layouts, so this leans on what both share: post links, language marks and picture addresses.
(() => {
  const MT = window.MT, K = MT.catcher; if (!K || K.x) return; const NAMES = /^\/([A-Za-z0-9_]{1,20})\/?$/, POST = /^\/([A-Za-z0-9_]{1,20})\/status\/(\d{5,25})/;
  const path = a => { const raw = a?.getAttribute('href') || a?.dataset?.href; if (!raw) return ''; try { const u = new URL(raw, location.href); return /(^|\.)(x|twitter)\.com$/.test(u.hostname) ? u.pathname : ''; } catch { return ''; } };
  const TEXT = '[data-testid="tweetText"], [data-testid="twitterArticleRichTextView"], [data-testid="longformRichTextComponent"], div[lang][dir]';
  const posts = () => [...document.querySelectorAll('article')].filter(a => !a.parentElement.closest('article'));
  const quoteIn = a => a.querySelector('article') || [...a.querySelectorAll('div[role="link"]')].find(d => d.querySelector('[data-testid="tweetText"], [data-testid="User-Name"]')) || null;
  const flat = K.textOf;
  function person(root, skip) {
    const own = e => !skip || !skip.contains(e), links = [...root.querySelectorAll('a[href]')].filter(own), head = links.find(l => POST.test(path(l)) && !l.closest(TEXT)); let handle = head && POST.exec(path(head))[1];
    const img = [...root.querySelectorAll('img[src*="profile_images"]')].find(own); if (!handle) { const at = [...root.querySelectorAll('span, div, a')].filter(own).find(e => !e.children.length && /^@[A-Za-z0-9_]{1,20}$/.test(e.textContent.trim())); handle = POST.exec(path(root.closest('[data-href]') || root))?.[1] || at?.textContent.trim().slice(1) || NAMES.exec(path(links.find(l => NAMES.test(path(l))) || document.createElement('a')))?.[1]; }
    if (!handle) return null; const named = links.filter(l => NAMES.exec(path(l))?.[1].toLowerCase() === handle.toLowerCase()).map(l => flat(l).split('\n')[0].trim()).find(t => t && !t.startsWith('@')), box = root.querySelector('[data-testid="User-Name"]'), alt = box && own(box) ? flat(box).split('\n')[0].trim() : '';
    return { handle, name: named || (alt.startsWith('@') ? '' : alt), url: 'https://x.com/' + handle, avatar: img?.src.replace(/_(normal|bigger|mini)(\.\w+)?$/, '_200x200$2') || '' };
  }
  function read(root, skip) {
    const own = e => !skip || !skip.contains(e), author = person(root, skip), link = [...root.querySelectorAll('a[href]')].filter(own).filter(l => !l.closest(TEXT)).map(l => POST.exec(path(l))).find(m => m && (!author || m[1].toLowerCase() === author.handle.toLowerCase())) || POST.exec(path(root.closest('[data-href]') || document.createElement('a')));
    const id = link?.[2] || '', time = [...root.querySelectorAll('time[datetime]')].find(own), body = [...root.querySelectorAll(TEXT)].filter(own).filter((e, i, a) => !a.some(o => o !== e && o.contains(e))), text = body.map(flat).join('\n\n').trim();
    const media = [...root.querySelectorAll('img[src*="pbs.twimg.com/media"]')].filter(own).map(i => { const u = new URL(i.src); u.searchParams.set('name', 'large'); return { url: u.href, alt: /^(image|photo)$/i.test(i.alt) ? '' : i.alt }; });
    for (const v of [...root.querySelectorAll('video[poster]')].filter(own)) if (v.poster.startsWith('https://pbs.twimg.com/')) media.push({ url: v.poster, alt: '', video: id ? `https://x.com/${author?.handle || 'i'}/status/${id}` : '' });
    const more = [...root.querySelectorAll('[data-testid="tweet-text-show-more-link"], button, a')].filter(own).find(b => /^show more$/i.test(b.textContent.trim()));
    return { id, url: id ? `https://x.com/${author?.handle || 'i'}/status/${id}` : '', author, published: time ? Date.parse(time.dateTime) || MT.postDate(id) : id ? MT.postDate(id) : null, text, codes: [...root.querySelectorAll('pre')].filter(own).map(p => p.innerText), media: media.filter((m, i, a) => a.findIndex(o => o.url === m.url) === i), links: [...root.querySelectorAll('a[href^="https://t.co/"]')].filter(own).map(a => a.title || a.textContent.replace('\u2026', '')).map(u => /^https?:/.test(u) ? u : 'https://' + u).filter(u => /^https?:\/\/[^\s]+\.[^\s]+/.test(u)), more };
  }
  async function whole(root) { // open "Show more" in place when X allows it
    const q = quoteIn(root); let p = read(root, q); if (p.more?.tagName === 'BUTTON') { const n = p.text.length; p.more.click(); for (let i = 0; i < 8; i++) { await new Promise(r => setTimeout(r, 90)); if (!root.isConnected) break; const now = read(root, quoteIn(root)); if (now.text.length > n) { p = now; break; } } }
    p.partial = !!p.more; if (q) p.quoted = read(q, null); return p;
  }
  // Posts by the same person, one after another, around this one.
  function thread(root) { const all = posts(), i = all.indexOf(root), who = person(root, quoteIn(root))?.handle; if (i < 0 || !who) return []; const same = a => a && person(a, quoteIn(a))?.handle === who; let a = i, b = i; if (!POST.test(location.pathname)) return []; while (same(all[a - 1])) a--; while (same(all[b + 1])) b++; return all.slice(a, b + 1); }
  K.x = { read: whole, thread, posts, near: () => { const mid = innerHeight / 2; return posts().map(a => [Math.abs(a.getBoundingClientRect().top + a.getBoundingClientRect().height / 2 - mid), a]).sort((a, b) => a[0] - b[0])[0]?.[1]; } };

  const hosts = new WeakMap(), byUrl = new Map(); let due = 0, asked = new Set();
  function moonFor(a) {
    const q = quoteIn(a), bar = [...a.querySelectorAll('[role="group"]')].filter(g => (!q || !q.contains(g)) && g.querySelector('button, [role="button"]')).pop(); if (!bar || !bar.children.length) return; const had = hosts.get(a); if (had && bar.contains(had.host)) return;
    const like = bar.querySelector('button, [role="button"]'), host = document.createElement('div'); host.style.cssText = 'display:flex;align-items:center;justify-content:center;flex:none;width:34px;height:20px;align-self:center'; const m = K.moon(getComputedStyle(like).color, e => K.catchPost(a, m.button, e)); host.append(m.host); bar.append(host); hosts.set(a, { host });
    const l = [...a.querySelectorAll('a[href]')].filter(x => !q || !q.contains(x)).map(x => POST.exec(path(x))).find(Boolean); if (l) { const u = `https://x.com/${l[1]}/status/${l[2]}`; byUrl.set(u, m); if (K.saved.has(u)) m.full(); else if (!asked.has(u)) asked.add(u); }
  }
  const scan = () => { due = 0; for (const a of posts()) moonFor(a); const fresh = [...asked].filter(u => !K.saved.has(u) && byUrl.has(u)); asked = new Set(); if (fresh.length) K.tell({ do: 'known', urls: fresh }).then(r => { for (const u of r?.urls || []) { K.saved.add(u); byUrl.get(u)?.full(); } }); };
  K.markSaved = u => { K.saved.add(u); byUrl.get(u)?.full(); };
  new MutationObserver(() => { if (!due) due = setTimeout(scan, 250); }).observe(document.body, { childList: true, subtree: true }); scan();
})();
