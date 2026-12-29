// Background music: a hidden YouTube player and the little turntable that shows it is running.
(() => {
  const MT = window.MT, hexes = { base: '#5b479c', base2: '#46357f', rim: '#9a83dc', dark: '#2a2058', vinyl: '#12133a', groove: '#262a66', shine: '#5d6fc4', arm: '#dfe8ff', arm2: '#a9b4ea' };
  const W = 40, H = 30, CX = 15, CY = 15, RR = 13;
  let api = null, yt = null, ready = false, track = null, vol = 45, cv, g, label = null, ang = 0, speed = 0, arm = 0, lift = 0, notes = [], raf = 0, prev = 0, watchdog = 0, cb = {}, gen = 0, disc = true;

  MT.parseYT = raw => {
    let u; const s = (raw || '').trim(); if (/^[\w-]{11}$/.test(s)) return { v: s, list: null, t: 0 };
    try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
    const h = u.hostname.replace(/^(www|m|music)\./, ''); if (!['youtube.com', 'youtu.be', 'youtube-nocookie.com'].includes(h)) return null;
    const m = h === 'youtu.be' ? u.pathname.slice(1).split('/')[0] : u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/) || [])[1];
    const v = /^[\w-]{11}$/.test(m || '') ? m : null, l = u.searchParams.get('list'), list = l && /^[\w-]+$/.test(l) ? l : null, q = /(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(u.searchParams.get('t') || '') || [];
    return v || list ? { v, list, t: (+q[1] || 0) * 3600 + (+q[2] || 0) * 60 + (+q[3] || 0) } : null;
  };
  const loadAPI = () => api ||= new Promise((ok, no) => {
    if (window.YT?.Player) return ok(); window.onYouTubeIframeAPIReady = ok; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = null; s.remove(); no(); }; document.head.append(s);
    setTimeout(() => { if (!window.YT?.Player) { api = null; no(); } }, 12000);
  });
  const WHY = { 2: 'That link does not look right to YouTube.', 5: 'YouTube could not play that one here.', 100: 'That video is gone or private.', 101: 'Its owner does not allow playing it outside YouTube. Try another upload of the song.', 150: 'Its owner does not allow playing it outside YouTube. Try another upload of the song.', 153: 'YouTube needs the page to run from the Moontide app or a web address, not from a file.' };
  async function play(link) {
    const my = ++gen; teardown(); track = { ...link, title: 'Finding the song…', state: 'loading' }; disc = true; lift = 1; arm = 0; speed = 0; label = null;
    if (link.v) { const i = new Image(); i.onload = () => { if (my === gen) label = i; }; i.src = `https://i.ytimg.com/vi/${link.v}/default.jpg`; }
    cb.change(track); spin();
    try { await loadAPI(); } catch { if (my === gen) fail('Could not reach YouTube. Check your connection.'); return; }
    if (my !== gen) return;
    const box = document.getElementById('yt'), el = document.createElement('div'); box.replaceChildren(el);
    yt = new YT.Player(el, {
      width: 200, height: 200, ...(link.v ? { videoId: link.v } : {}),
      playerVars: { autoplay: 1, controls: 0, disablekb: 1, playsinline: 1, rel: 0, start: link.t || 0, ...(link.list ? { listType: 'playlist', list: link.list } : {}), ...(location.protocol.startsWith('http') ? { origin: location.origin } : {}) },
      events: {
        onReady() { if (my !== gen) return; ready = true; yt.getIframe().tabIndex = -1; yt.setVolume(vol); if (link.list) yt.setLoop(true); yt.playVideo(); },
        onStateChange(e) { if (my !== gen) return; const st = { 1: 'playing', 2: 'paused', 3: 'loading' }[e.data]; if (e.data === 0 && !link.list) { yt.seekTo(0, true); yt.playVideo(); } if (st) { track.state = st; if (st === 'playing') clearTimeout(watchdog); } const d = yt.getVideoData?.(); if (d?.title && d.title !== track.title) { track.title = d.title; if (d.video_id && d.video_id !== track.v) { const i = new Image(); i.onload = () => { if (my === gen) label = i; }; i.src = `https://i.ytimg.com/vi/${d.video_id}/default.jpg`; } cb.titled(track); } cb.change(track); },
        onError(e) { if (my === gen) fail(WHY[e.data] || 'YouTube could not play that link.'); },
      },
    });
    watchdog = setTimeout(() => { if (my === gen && track && track.state === 'loading') { track.state = 'paused'; if (track.title.startsWith('Finding')) track.title = 'Click the disc to start'; cb.change(track); } }, 9000);
  }
  function teardown() { clearTimeout(watchdog); ready = false; try { yt?.destroy(); } catch {} yt = null; document.getElementById('yt').replaceChildren(); }
  function fail(msg) { gen++; teardown(); track = null; cb.change(null); MT.toast(msg); }
  function toggle() { if (!track || !yt || !ready) return; if (track.state === 'playing') yt.pauseVideo(); else yt.playVideo(); }
  function eject() { // arm lifts, the disc slows and rises, then it is off across the water
    if (!track || track.state === 'ejecting') return; gen++; track.state = 'ejecting'; cb.change(track); MT.sound.lift();
    let v = vol; const y = yt, was = ready, fade = setInterval(() => { v -= vol / 7; if (was && v > 0) try { y.setVolume(v); } catch {} }, 80);
    setTimeout(() => { clearInterval(fade); teardown(); }, 620);
    setTimeout(() => { const r = cv.getBoundingClientRect(); disc = false; notes = []; MT.scene.throwDisc({ x: r.left + r.width * CX / W, y: r.top + 4 }); }, 900);
    setTimeout(() => { if (track?.state === 'ejecting') { track = null; cancelAnimationFrame(raf); raf = 0; cb.change(null); } }, 1500);
  }
  function spin() { if (!raf) { prev = 0; raf = requestAnimationFrame(frame); } }
  function frame(now) {
    raf = requestAnimationFrame(frame); if (now - prev < 70) return; const dt = Math.min(.2, prev ? (now - prev) / 1000 : .07); prev = now; if (!track) return;
    const on = track.state === 'playing', out = track.state === 'ejecting'; speed += ((on ? 1 : 0) - speed) * Math.min(1, dt * 2.6); ang += speed * dt * 3.4; arm += ((on ? 1 : 0) - arm) * Math.min(1, dt * 5); lift = out ? Math.min(1, lift + dt * 1.25) : Math.max(0, lift - dt * 2.2);
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    g.clearRect(0, 0, W, H + 12); g.save(); g.translate(0, 12);
    px(1, 0, W - 2, H, hexes.base); px(0, 1, W, H - 2, hexes.base); px(1, 0, W - 2, 1, hexes.rim); px(0, 1, 1, H - 4, hexes.rim); px(1, H - 3, W - 2, 3, hexes.base2); px(0, H - 3, W, 2, hexes.base2);
    for (let y = -RR; y <= RR; y++) { const w = Math.floor(Math.sqrt((RR + .4) ** 2 - y * y)); px(CX - w, CY - 1 + y, w * 2 + 1, 1, hexes.dark); } px(CX, CY - 1, 1, 1, hexes.arm2);
    if (disc) drawDisc(CX, CY - 1 - Math.round(lift * lift * 11), 1);
    // tonearm: rests on the right, swings in when playing
    const ax = 34, ay = 5, a = 1.62 + arm * .5, len = 17; px(ax - 2, ay - 2, 5, 5, hexes.base2); for (let i = 0; i < len; i++) { const X = Math.round(ax + Math.cos(a) * i), Y = Math.round(ay + Math.sin(a) * i); px(X, Y, 1, 1, i > len - 4 ? hexes.rim : hexes.arm); if (i > len - 4) px(X - 1, Y, 1, 1, hexes.arm2); } px(ax - 1, ay - 1, 3, 3, hexes.arm);
    px(33, 24, 2, 2, on ? '#ffd9a0' : hexes.dark); px(36, 24, 2, 2, on ? '#86e0e6' : hexes.dark); g.restore();
    if (on && Math.random() < dt * .9 && notes.length < 4) notes.push({ x: 6 + Math.random() * 20, t: 0, c: MT.TINTS[Math.random() * 6 | 0] });
    notes = notes.filter(n => { n.t += dt; const x = Math.round(n.x + Math.sin(n.t * 3) * 2), y = Math.round(15 - n.t * 7); g.globalAlpha = Math.min(1, 2.2 - n.t); g.fillStyle = n.c; g.fillRect(x, y + 4, 2, 2); g.fillRect(x + 2, y, 1, 6); g.fillRect(x + 3, y + 1, 1, 2); g.globalAlpha = 1; return n.t < 2.1; });
  }
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = 11; const tg = tmp.getContext('2d');
  function drawDisc(cx, cy) {
    for (let y = -RR; y <= RR; y++) for (let x = -RR; x <= RR; x++) { const d = Math.hypot(x, y); if (d > RR + .3 || d < 5) continue; const a = Math.atan2(y, x), gl = Math.cos(2 * (a - .75)), wob = Math.cos(a - ang); g.fillStyle = gl > .9 ? hexes.shine : wob > .93 && d > 7 && d < 11 ? '#7a59bd' : Math.round(d) % 3 === 0 ? hexes.groove : hexes.vinyl; g.fillRect(cx + x, cy + y, 1, 1); }
    tg.imageSmoothingEnabled = true; tg.clearRect(0, 0, 11, 11); tg.save(); tg.translate(5.5, 5.5); tg.rotate(ang); if (label) { const s = Math.min(label.width, label.height) * .74; tg.drawImage(label, (label.width - s) / 2, (label.height - s) / 2, s, s, -6, -6, 12, 12); } else { tg.fillStyle = '#c3a2ff'; tg.fillRect(-6, -6, 12, 12); tg.fillStyle = '#f2a8dc'; tg.fillRect(-6, -6, 12, 6); } tg.restore();
    for (let y = -5; y <= 5; y++) { const w = Math.floor(Math.sqrt(28 - y * y)); g.drawImage(tmp, 5 - w, y + 5, w * 2 + 1, 1, cx - w, cy + y, w * 2 + 1, 1); } g.fillStyle = '#fff'; g.fillRect(cx, cy, 1, 1);
  }
  MT.disc = { init(canvas, hooks) { cv = canvas; cv.width = W; cv.height = H + 12; g = cv.getContext('2d'); g.imageSmoothingEnabled = false; cb = hooks; }, play, toggle, eject, volume(v) { vol = v; if (ready) try { yt.setVolume(v); } catch {} }, get track() { return track; }, get player() { return yt; } };
})();
