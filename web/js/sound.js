// The tide: one clock that moves the water, the moon's glow and the sound of the waves together.
(() => {
  const MT = window.MT = window.MT || {};
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const tide = MT.tide = {
    phase: .1, n: 0, pull: .8, pan: 0, light: 1, last: performance.now(), reach: 0, swell: 0, crash: 0, foam: 0, amp: 1,
    advance(t = performance.now()) {
      const dt = Math.min(2, (t - tide.last) / 1000); if (dt <= 0) return; tide.last = t;
      tide.phase += dt / (11.5 - 3 * tide.pull); // a high moon brings waves a little sooner
      while (tide.phase >= 1) { tide.phase -= 1; tide.n++; }
      const p = tide.phase, r = Math.sin(tide.n * 12.9898) * 43758.5453; tide.amp = .72 + .28 * (r - Math.floor(r));
      tide.swell = ss(0, .43, p) * (1 - ss(.46, .72, p));
      tide.crash = ss(.38, .5, p) * (1 - ss(.5, .74, p));
      tide.foam = ss(.45, .58, p) * (1 - ss(.6, .98, p));
      tide.reach = p < .62 ? ss(.4, .62, p) : 1 - ss(.62, 1, p);
    },
  };
  let ctx, g = {}, volume = .6, on = true, none = { sea: 1, wind: 0, fire: 0, fall: 0, creak: 0, bell: 0, chime: 0, night: 0 }, now = { ...none }, goal = { ...none }, wet = 0, rained = 0, damp = 0, pace = 2, sail = 0;
  function noise(kind) {
    const len = ctx.sampleRate * 7, buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, br = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'brown') { br = (br + .02 * w) / 1.02; d[i] = br * 3.2; }
        else if (kind === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .22; }
        else d[i] = w * .5;
      }
      const f = 4000; for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[len - f + i] * (1 - k); } // blend the loop point
    }
    const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = 7 - 4000 / ctx.sampleRate; s.start(); return s;
  }
  function build() {
    const layer = (kind, type, freq, q) => { const f = ctx.createBiquadFilter(), v = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; v.gain.value = 0; noise(kind).connect(f).connect(v).connect(g.pan); return { f, v }; };
    g.master = ctx.createGain(); g.master.gain.value = 0; g.pan = ctx.createStereoPanner(); g.pan.connect(g.master).connect(ctx.destination);
    g.deep = layer('brown', 'lowpass', 180, .4); g.wash = layer('pink', 'lowpass', 500, .2); g.hiss = layer('white', 'highpass', 3600, .3); g.wind = layer('pink', 'bandpass', 380, 1.1); g.high = layer('pink', 'bandpass', 900, 2.6); g.ember = layer('brown', 'lowpass', 240, .3); g.hull = layer('pink', 'bandpass', 620, .8); g.fall = layer('pink', 'bandpass', 1150, .35); g.rain = layer('white', 'bandpass', 2700, .5);
    g.far = ctx.createGain(); const d = ctx.createDelay(1), back = ctx.createGain(), dark = ctx.createBiquadFilter(); d.delayTime.value = .31; back.gain.value = .42; dark.type = 'lowpass'; dark.frequency.value = 1900; g.far.connect(g.master); g.far.connect(d).connect(dark).connect(back).connect(d); dark.connect(g.master); // things heard across water
  }
  function tick() {
    tide.advance();
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, k = (.45 + .55 * tide.pull) * now.sea, T = t, ease = 1 - Math.exp(-.27 / Math.max(.1, pace)), to = (p, v, s = .14) => p.setTargetAtTime(v, t, s);
    to(g.master.gain, on ? volume * 1.1 : 0, .5); to(g.pan.pan, tide.pan * .45, .4);
    to(g.deep.v.gain, k * (.3 + .55 * tide.swell * tide.amp)); to(g.deep.f.frequency, 130 + 170 * tide.swell);
    to(g.wash.v.gain, k * (.07 + .16 * tide.swell + .5 * tide.crash * tide.amp + .16 * tide.foam)); to(g.wash.f.frequency, 380 + 500 * tide.swell + (1300 + 900 * tide.light) * k * tide.crash + 500 * tide.foam);
    to(g.hiss.v.gain, k * (.004 + .035 * tide.crash + .045 * tide.foam)); to(g.hiss.f.frequency, 3000 + 2400 * (1 - tide.foam));
    for (const q in none) now[q] += (goal[q] - now[q]) * ease; // one island's sounds fade into the next one's
    const gust = .5 + .5 * Math.sin(T * .19) * Math.sin(T * .071 + 1), puff = .5 + .5 * Math.sin(T * .43 + 2 * Math.sin(T * .11));
    to(g.wind.v.gain, now.wind * (.1 + .2 * gust), .8); to(g.wind.f.frequency, 260 + 240 * gust + 60 * puff, .9); to(g.high.v.gain, now.wind * .035 * gust * puff, .9); to(g.high.f.frequency, 760 + 420 * puff, .8);
    to(g.ember.v.gain, now.fire * .16, .5); if (now.fire > .04 && Math.random() < .34 * now.fire + .05) snap(now.fire);
    to(g.fall.v.gain, now.fall * (.2 + .025 * Math.sin(T * .7)), .6); to(g.fall.f.frequency, 1050 + 160 * Math.sin(T * .31), .8); if (!document.hidden && performance.now() - rained > 1500) wet = 0; damp += (wet - damp) * .05; to(g.rain.v.gain, damp * (.12 + .03 * gust), .5); if (on) little(T);
    to(g.hull.v.gain, sail * (.05 + .07 * Math.max(0, Math.sin(T * 2.1)) + .03 * Math.sin(T * 5.3)), .2); to(g.hull.f.frequency, 480 + 260 * Math.max(0, Math.sin(T * 2.1)), .2); if (sail > .5 && Math.random() < .012) blip([[92, 0, .22, 74], [118, .2, .16, 88]], 'triangle', .02);
  }
  setInterval(tick, 90);
  // Small sounds that belong to one island. Each comes when it likes, so nothing ever falls into a rhythm.
  const say = (f, at, len, vol, o = {}) => { const s = ctx.createOscillator(), v = ctx.createGain(), p = ctx.createStereoPanner(), t = ctx.currentTime + at; s.type = o.type || 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + len); p.pan.value = o.pan || 0; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + (o.soft || .006)); v.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(v).connect(p).connect(o.near ? g.master : g.far); s.start(t); s.stop(t + len + .02); };
  function little() {
    const now1 = q => now[q] > .03, about = secs => Math.random() < .09 / secs, side = () => Math.random() * 1.4 - .7;
    if (now1('bell') && about(24)) { const f = [392, 440, 523][Math.floor(Math.random() * 3)], p = side(), n = Math.random() < .4 ? 2 : 1; for (let k = 0; k < n; k++) for (const [m, a, l] of [[1, 1, 4], [2.76, .34, 2.2], [5.4, .12, 1]]) say(f * m, k * 1.7, l, now.bell * .055 * a * (k ? .6 : 1), { pan: p }); }
    if (now1('creak') && about(8)) { const f = 74 + Math.random() * 50, l = .25 + Math.random() * .4; say(f, 0, l, now.creak * .035, { type: 'sawtooth', to: f * (Math.random() < .5 ? .76 : 1.24), soft: l * .4, pan: side(), near: true }); if (Math.random() < .4) say(f * 1.5, l * .8, l * .6, now.creak * .02, { type: 'triangle', to: f, soft: .06, near: true }); }
    if (now1('chime') && about(13)) { const N = [1047, 1175, 1319, 1568, 1760, 2093], p = side(), n = 1 + Math.floor(Math.random() * 3); let at = 0; for (let k = 0; k < n; k++) { say(N[Math.floor(Math.random() * 6)], at, 2.4, now.chime * .022, { pan: p }); at += .14 + Math.random() * .4; } }
    if (now1('night')) { if (about(2.6)) { const f = 3900 + Math.random() * 700, p = side(), n = 2 + Math.floor(Math.random() * 3); for (let k = 0; k < n; k++) say(f, k * .062, .045, now.night * .009, { pan: p }); } if (about(17)) { const p = side(); for (let k = 0; k < 2; k++) say(410, k * .21, .13, now.night * .022, { type: 'triangle', to: 300, pan: p }); } if (now.night > .55 && about(75)) { const p = side(); for (const [k, l] of [[0, .3], [.55, .18], [.8, .55]]) say(345, k, l, now.night * .06, { to: 318, soft: .07, pan: p }); } }
  }
  // A crackle from the fireplace: a few milliseconds of bright noise, never twice the same.
  function snap(a) { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { const len = Math.floor(ctx.sampleRate * (.004 + Math.random() * .014)), b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); for (let j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 2600; f.Q.value = .9; v.gain.value = a * (.05 + Math.random() * Math.random() * .3); s.connect(f).connect(v).connect(g.master); s.start(ctx.currentTime + Math.random() * .09); } }
  const blip = (seq, type = 'triangle', vol = .06) => { if (!ctx || ctx.state !== 'running' || !on) return; seq.forEach(([f, at, len, to]) => { const o = ctx.createOscillator(), v = ctx.createGain(), t = ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol * volume * 1.6, t + .008); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + len + .02); }); };
  MT.sound = {
    start() { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ctx = new A(); build(); } if (ctx.state !== 'running') ctx.resume().catch(() => {}); },
    set(o) { if ('volume' in o) volume = o.volume; if ('on' in o) on = o.on; if (on) MT.sound.start(); tick(); },
    get on() { return on; }, get volume() { return volume; }, get ctx() { return ctx; }, get out() { return g.master; },
    mix(m, secs = 2) { goal = { ...none, ...m }; pace = secs; }, way(v) { sail = v; }, rain(v) { wet = v; rained = performance.now(); }, puff: () => blip([[300, 0, .16, 170], [210, .03, .2, 130]], 'sine', .05), board: () => blip([[150, 0, .1, 82], [420, .1, .12, 180]], 'sine', .07),
    copy: () => blip([[784, 0, .12], [1175, .06, .18]]),
    star: () => blip([[659, 0, .3], [880, .09, .3], [1319, .18, .6]], 'sine', .05),
    plop: () => blip([[520, 0, .13, 170]], 'sine', .1),
    lift: () => blip([[220, 0, .08], [330, .07, .12]], 'square', .015),
    purr: () => blip([[52, 0, .3], [55, .32, .34], [50, .7, .4]], 'sawtooth', .05),
  };
  const wake = () => { if (on) MT.sound.start(); };
  ['pointerdown', 'keydown'].forEach(e => addEventListener(e, wake, { capture: true }));
})();
