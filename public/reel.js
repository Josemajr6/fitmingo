/* 9:16 videos for TikTok, drawn on a canvas and recorded in the browser. Nothing is uploaded. */
(function () {
  'use strict';
  const W = 1080, H = 1920, BEAT = 60 / 108, INK = '#0b0a10', PAPER = '#f6f1f4';
  const FONT = '"Avenir Next Condensed","Roboto Condensed","sans-serif-condensed","Arial Narrow",Impact,sans-serif';
  let C = Art.C; // colours won in missions replace these while a video is drawn
  const KEYS = ['strength', 'cardio', 'discipline'], L = 70, MAX = 880; // text stays clear of the buttons TikTok draws on the right
  /* The scenes of each video and how many beats they last. Every one starts on a beat, with a hard cut. */
  const PLAN = { start: [['day', 4], ['from', 5], ['back', 4]], char: [['strength', 3], ['cardio', 3], ['discipline', 3], ['build', 4]], time: [['weeks', 13]], roast: [['roast0', 5], ['roast1', 4], ['roast2', 4]], week: [['wdays', 4], ['wnums', 5], ['wmus', 4]], pr: [['before', 4], ['after', 5], ['more', 4]], coach: [['said0', 5], ['said1', 4], ['said2', 4]] };
  const HIDE = { char: ['strength', 'cardio', 'discipline', 'build', 'kilos'], week: ['wdays', 'wnums', 'wmus', 'kilos'] }; // what each one lets you leave out
  const PALETTE = { club: null, neon: ['#ff4fa3', '#2ee6c5', '#ffe14a', '#ff8a2a'], playa: ['#ffd36b', '#5cc4e8', '#ff8f7a', '#8eeec3'], noche: ['#a693ff', '#4fd6ff', '#ff6fb1', '#c9f25c'], hierro: ['#ff6a4d', '#d9d4c7', '#ffb02e', '#8fd0a0'], mono: ['#f6f1f4', '#cfcbd6', '#b3aebd', '#f6f1f4'] };
  const has = (d, k) => k === 'more' ? d.records.length > 1 : k === 'before' ? !!(d.records[0] && d.records[0].old) : k.startsWith('said') ? !!d.said[+k[4]] : k === 'wmus' ? d.week.muscles.length > 0 : true;
  function plan(d) {
    const all = PLAN[d.kind].filter(([k]) => has(d, k)), kept = all.filter(([k]) => !d.hide.includes(k)), out = [['hook', d.short ? 2 : 3], ...(kept.length ? kept : all).map(([k, b]) => [k, k === 'weeks' ? d.span + 1 : b]).map(([k, b]) => [k, d.short ? (b > 9 ? 8 : b - 1) : b]), ['end', d.short ? 3 : 4]]; let at = 0;
    return out.map(([k, b]) => { const x = { k, b, t: at * BEAT }; at += b; return x; });
  }
  const len = d => { const p = plan(d), l = p[p.length - 1]; return l.t + l.b * BEAT; }, cuts = d => plan(d).slice(1).map(x => x.t);
  /* Who talks in each scene, and for how long there is. */
  const talks = d => plan(d).filter(x => /^(roast|said)/.test(x.k)).map(x => ({ t: x.t + .1, room: x.b * BEAT - .3, who: d.who, text: (d.kind === 'coach' ? d.said : d.lines)[+x.k.slice(-1)] || '' })), track = d => Tunes.over(Tunes.make(d.tune, len(d), cuts(d)), talks(d));
  const clamp = v => Math.max(0, Math.min(1, v)), ease = v => 1 - Math.pow(1 - clamp(v), 3);
  const font = (g, size, weight) => { g.font = `${weight || 800} ${size}px ${FONT}`; };
  const fill = (g, color) => { g.fillStyle = color; g.fillRect(0, 0, W, H); };
  function lines(g, text, max) {
    const out = []; let line = '';
    for (const word of String(text).split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && g.measureText(next).width > max) { out.push(line); line = word; } else line = next; }
    if (line) out.push(line); return out;
  }
  /* One line, shrunk until it fits. */
  function put(g, text, x, y, size, color, max, weight, align) { do { font(g, size, weight); size -= 4; } while (size > 24 && g.measureText(text).width > max); g.textAlign = align || 'left'; g.fillStyle = color; g.fillText(text, x, y); }
  /* A paragraph from the top down. shown limits how many words are visible. Returns the y below it. */
  function say(g, text, y, size, color, rows, shown, lead = 1.02) {
    font(g, size, 800); let l = lines(g, text, MAX); while ((l.length > rows || l.some(x => g.measureText(x).width > MAX)) && size > 60) { size -= 6; font(g, size, 800); l = lines(g, text, MAX); }
    g.textAlign = 'left'; g.fillStyle = color; let n = shown == null ? 1e3 : shown;
    l.forEach((x, i) => { const w = x.split(' '), part = w.slice(0, Math.max(0, n)).join(' '); n -= w.length; g.fillText(part, L, y + size * .8 + i * size * lead); }); return y + l.length * size * lead;
  }
  const person = (g, img, size, x, t) => { if (img) g.drawImage(img, x, H - size + Math.abs(Math.sin(t / BEAT * Math.PI)) * 16, size, size); };
  const load = (d, l) => (l.kg && !d.hide.includes('kilos') ? `${Math.round(l.kg * (d.unit === 'lb' ? 2.20462 : 1) * 10) / 10} ${d.unit} × ${l.reps}` : `× ${l.reps}`).replace('.', Lang.cur ? '.' : ',');

  function score(g, d, key, t, ink, size) { put(g, T(key), L, 330, 130, ink, MAX); put(g, String(Math.round(d.a[key].score * ease(t / .6))), L - 14, 960, size || 760, ink, MAX + 60, 900); }
  function hook(g, d, t, body, color) { fill(g, color); if (d.duo && !['roast', 'coach'].includes(d.kind)) { person(g, d.duo, 860, 330, t + BEAT / 2); person(g, body, 1000, -190, t); } else person(g, body, 1130, -25, t); say(g, d.hook, 190, 172, INK, 4); if (d.demo) put(g, 'DEMO', L, 160, 54, INK, 300); }
  function strength(g, d, t) {
    fill(g, INK); score(g, d, 'strength', t, C.strength);
    d.a.strength.lifts.slice(0, 3).forEach((l, i) => { if (t < .35 + i * BEAT / 2) return; const y = 1130 + i * 185; put(g, Exercises.name(l.title), L, y, 66, PAPER, MAX, 500); put(g, load(d, l), L, y + 84, 92, C.strength, MAX); });
  }
  function cardio(g, d, t) {
    fill(g, C.cardio); score(g, d, 'cardio', t, INK); const m = Math.round(d.a.cardio.weekly);
    if (t > .35) say(g, T(m === 1 ? 'rMin1' : 'rMin', { n: m }), 1070, 100, INK, 2); if (t > BEAT * 1.500 && m < 10) say(g, T('rRemote'), 1310, 84, INK, 3);
  }
  function discipline(g, d, t) {
    fill(g, C.discipline); score(g, d, 'discipline', t, INK, 620); const q = 112, gap = 13, n = Math.floor(t / .03);
    d.days.forEach((on, i) => { const x = L + (i % 7) * (q + gap), y = 1040 + Math.floor(i / 7) * (q + gap); g.fillStyle = INK; g.globalAlpha = on && i < n ? 1 : .16; g.fillRect(x, y, q, q); }); g.globalAlpha = 1;
    const n28 = d.days.filter(Boolean).length; put(g, T(n28 === 1 ? 'rDays1' : 'rDays', { n: n28 }), L, 1650, 84, INK, MAX);
  }
  /* Upper body up, legs down, one bar a week, one shared scale. */
  function bars(g, weeks, base, up, shown, top, low) {
    const unit = up / Math.max(10, ...weeks.map(w => Math.max(w.upper, w.legs))), bw = MAX / weeks.length;
    weeks.forEach((w, i) => { const k = clamp(shown - i); if (!k) return; g.fillStyle = top; g.fillRect(L + i * bw, base - w.upper * unit * k, bw - 12, w.upper * unit * k); g.fillStyle = low; g.fillRect(L + i * bw, base + 8, bw - 12, w.legs * unit * k); });
    g.fillStyle = top; g.fillRect(L, base, MAX - 12, 8);
  }
  function build(g, d, t) {
    const b = d.a.build, bird = b.kind === 'flamingo'; fill(g, C.sun); say(g, T('b_' + b.kind), 200, 230, INK, 1); say(g, T('bd_' + b.kind), 440, 88, INK, 2);
    bars(g, d.split, 1010, 330, t / BEAT * 8, INK, '#c8432f'); put(g, T('rSplit', { u: b.upper, l: b.legs }), L, bird ? 1180 : 1430, 66, INK, MAX, 700);
    if (bird) Art.flamingo(g, 620, H + 20, 6.200, '#d3326f');
  }
  function weeks(g, d, t, b) {
    t *= (d.span + 1) / b; const n = d.span, split = d.split.slice(-n), p = Math.min(n - 1, Math.floor(t / BEAT)), w = split[p], h = d.hist.slice(-n)[p]; fill(g, INK);
    put(g, p === n - 1 ? T('now') : T('weekN', { n: p + 1 }), L, 330, 190, PAPER, MAX, 900); put(g, `${T('upper')} ${w.upper}`, L, 440, 76, C.strength, 420); put(g, `${T('legs')} ${w.legs}`, 520, 440, 76, C.cardio, 420);
    bars(g, split, 920, 400, t / BEAT + 1, C.strength, C.cardio);
    KEYS.forEach((k, i) => { put(g, String(Math.round(h[k])), L + i * 300, 1570, 185, C[k], 280, 900); put(g, T(k), L + i * 300, 1640, 52, PAPER, 280, 500); });
  }
  /* Whoever is just starting: which day it is, the three scores as they are today, and a date to compare. */
  function day(g, d, t) { fill(g, C.sun); put(g, T('v_day'), L, 420, 300, INK, MAX, 900); const s = String(d.day), size = s.length > 1 ? 1150 : 1500; put(g, s, W / 2 - 60, 1560 - (1 - ease(t / .3)) * 120, size, INK, MAX + 60, 900, 'center'); }
  function from(g, d, t) {
    fill(g, INK); KEYS.forEach((k, i) => { if (t < i * BEAT * .75) return; const y = i ? 240 + i * 560 : 0, h = i ? 560 : 800; g.fillStyle = C[k]; g.fillRect(0, y, W, h); put(g, String(Math.round(d.a[k].score)), L - 8, y + h - 90, 470, INK, 460, 900); put(g, T(k), L + MAX, y + h - 90, 120, INK, 440, 800, 'right'); }); put(g, T('v_from'), L, 260, 150, INK, MAX, 900);
  }
  function back(g, d, t) { fill(g, C.discipline); person(g, d.body, 1180, -50, t); say(g, T('v_back'), 190, 190, INK, 3, 1 + Math.floor(t / .15)); }
  function roast(g, d, t, i) { const big = [1380, 1480, 1240][i], line = d.kind === 'coach' ? d.said[i] : d.lines[i] || ''; fill(g, [C.cardio, C.sun, C.discipline][i]); person(g, d.kind === 'roast' && d.duo || d.coachBody, big, [-90, -200, -80][i], t); say(g, line, 180, 128, INK, 5, 1 + Math.floor(t / .11)); }
  /* The last seven days: which ones, how much against the seven before, and the muscles that worked most. */
  function wdays(g, d, t) {
    const w = d.week; fill(g, C.discipline); put(g, T('v_days'), L, 330, 130, INK, MAX); put(g, String(Math.round(w.n * ease(t / .5))), L - 14, 960, 760, INK, MAX, 900);
    w.days.forEach((x, i) => { const y = L + i * 126; g.globalAlpha = x.on && t > .2 + i * .08 ? 1 : .16; g.fillStyle = INK; g.fillRect(y, 1120, 112, 112); g.globalAlpha = 1; put(g, x.label, y + 56, 1310, 64, INK, 110, 700, 'center'); });
    put(g, T(w.n > w.old ? 'v_more' : w.n < w.old ? 'v_less' : 'v_same', { n: Math.abs(w.n - w.old) }), L, 1470, 84, INK, MAX);
  }
  function wnums(g, d, t) {
    fill(g, INK); d.week.rows.filter(r => !(r.kilos && d.hide.includes('kilos'))).forEach((r, i) => { if (t < i * BEAT) return; const y = 330 + i * 430, c = [C.strength, C.cardio, C.sun][i]; put(g, r.name, L, y, 84, PAPER, MAX, 600); put(g, r.value, L - 4, y + 210, 240, c, MAX, 900); if (r.diff) put(g, r.diff, L, y + 290, 62, PAPER, MAX, 500); });
  }
  function wmus(g, d, t) {
    const m = d.week.muscles, top = m[0].n; fill(g, C.cardio); put(g, T('v_mus'), L, 330, 130, INK, MAX);
    m.forEach((x, i) => { const y = 480 + i * 300, k = ease((t - i * .15) / .5); put(g, x.name, L, y + 60, 110, INK, 620, 900); put(g, String(x.n), L + MAX, y + 60, 110, INK, 220, 900, 'right'); g.fillStyle = INK; g.fillRect(L, y + 100, MAX * x.n / top * k, 90); });
  }
  /* A record: what it was, what it is now, and the ones that came earlier. */
  const kilos = (d, s) => load({ ...d, hide: [] }, { kg: s[0], reps: s[1] }).split(' × ');
  function mark(g, d, s, y, ink) { const [w, r] = kilos(d, s); if (w) { put(g, w, L - 6, y, 400, ink, MAX, 900); put(g, '× ' + r, L, y + 290, 280, ink, MAX, 900); } else put(g, '× ' + r, L, y + 140, 460, ink, MAX, 900); }
  function before(g, d) { const r = d.records[0]; fill(g, INK); put(g, T('v_before'), L, 330, 130, PAPER, MAX); const y = say(g, Exercises.name(r.x), 400, 96, PAPER, 2); mark(g, d, r.old, y + 460, C.discipline); }
  function after(g, d, t) { const r = d.records[0]; fill(g, C.strength); if (!r) { say(g, T('v_nopr'), 240, 200, INK, 5); return; } put(g, T(r.old ? 'v_now' : 'v_best'), L, 330, 170, INK, MAX, 900); const y = say(g, Exercises.name(r.x), 400, 96, INK, 2); if (t > BEAT / 2) mark(g, d, r.a, y + 460, INK); if (t > BEAT * 2) put(g, r.day, L, y + 900, 84, INK, MAX, 600); }
  function more(g, d, t) { fill(g, C.sun); put(g, T('v_also'), L, 330, 130, INK, MAX); d.records.slice(1, 5).forEach((r, i) => { if (t < i * BEAT / 2) return; const y = 520 + i * 270; put(g, Exercises.name(r.x), L, y, 76, INK, MAX, 600); put(g, kilos(d, r.a).filter(Boolean).join(' × '), L, y + 110, 124, INK, MAX, 900); }); }
  function end(g, d, t) {
    fill(g, PAPER); if (d.duo) { person(g, d.duo, 760, 420, t + BEAT / 2); person(g, d.body, 900, -70, t); } else person(g, d.body, 1020, 130, t); put(g, d.name.slice(0, 22), L, 290, 130, INK, MAX, 900); put(g, (d.nick || T('st_' + d.a.status)) + (d.demo ? ' (DEMO)' : ''), L, 375, 68, INK, MAX, 600);
    KEYS.forEach((k, i) => { const x = L + i * 300; g.fillStyle = C[k]; g.fillRect(x, 430, 284, 290); put(g, String(Math.round(d.a[k].score)), x + 18, 635, 210, INK, 250, 900); put(g, T(k), x + 18, 695, 50, INK, 250, 600); });
    say(g, T('cta'), 770, 104, INK, 1); put(g, 'Fitmingo for Hevy', L, 940, 56, INK, MAX, 600);
  }
  function draw(g, t, d) {
    C = d.colors ? { ...Art.C, strength: d.colors[0], cardio: d.colors[1], discipline: d.colors[2], sun: d.colors[3] } : Art.C;
    const list = plan(d); let i = list.length - 1; while (i && t < list[i].t) i--; const { k, b } = list[i], s = t - list[i].t, z = 1 + .05 * (1 - ease(s / .25)), i3 = +k.slice(-1);
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setTransform(z, 0, 0, z, W / 2 * (1 - z), H / 2 * (1 - z));
    if (k === 'hook') hook(g, d, s, d.kind === 'roast' ? d.duo || d.coachBody : d.kind === 'coach' ? d.coachBody : d.body, C[{ time: 'discipline', week: 'cardio', pr: 'sun', coach: 'cardio' }[d.kind] || 'strength']);
    else if (/^(roast|said)/.test(k)) roast(g, d, s, i3); else ({ day, from, back, strength, cardio, discipline, build, weeks, wdays, wnums, wmus, before, after, more, end })[k](g, d, s, b);
  }
  /* A still picture of what somebody said, with the numbers it comes from when there are any. */
  function card(g, d) {
    const F = 1500, n = d.rows.length, foot = n ? F : 1770; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; fill(g, d.color); put(g, d.name, L, 150, 64, INK, d.demo ? 700 : W - 2 * L, 600); if (d.demo) put(g, 'DEMO', W - L, 150, 54, INK, 200, 800, 'right');
    const low = say(g, d.text, 205, 124, INK, 6, null, 1.1), h = Math.min(1150, foot - low + 90); if (d.body && h > 200) g.drawImage(d.body, (W - h) / 2, foot - h, h, h);
    g.fillStyle = INK; g.fillRect(0, foot, W, H - foot); const w = (W - 2 * L) / Math.max(1, n); d.rows.forEach((r, i) => { put(g, r.value, L + i * w, F + 150, 130, d.color, w - 30, 900); put(g, r.name, L + i * w, F + 215, 50, PAPER, w - 30, 600); });
    if (d.sub) put(g, d.sub, L, H - 70, 46, '#b9b6c0', 520, 500); put(g, 'Fitmingo for Hevy', d.sub ? W - L : L, H - 70 + (n ? 0 : 10), 52, PAPER, 460, 700, d.sub ? 'right' : 'left');
  }
  const image = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const quiet = d => d.tune === 'none', canRecord = () => !!(window.MediaRecorder && HTMLCanvasElement.prototype.captureStream && window.AudioContext);

  function record(d, onProgress) {
    const type = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.4d0028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
    if (!type) return Promise.reject(new Error('unsupported'));
    const ctx = new AudioContext();
    return ctx.resume().then(() => new Promise((resolve, reject) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { alpha: false }); draw(g, 0, d);
      const dest = ctx.createMediaStreamDestination(), stream = cv.captureStream(30), LEN = len(d); if (!quiet(d)) stream.addTrack(dest.stream.getAudioTracks()[0]);
      const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 }), chunks = []; let bad = null;
      const hide = () => { if (document.hidden) { bad = 'hidden'; stop(); } }, stop = () => { if (rec.state !== 'inactive') rec.stop(); };
      document.addEventListener('visibilitychange', hide);
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; rec.onerror = () => { bad = 'error'; stop(); };
      rec.onstop = () => { document.removeEventListener('visibilitychange', hide); stream.getTracks().forEach(x => x.stop()); ctx.close(); if (bad || !chunks.length) return reject(new Error(bad || 'empty')); const mime = type.split(';')[0]; resolve(new File(chunks, 'fitmingo.' + (mime === 'video/mp4' ? 'mp4' : 'webm'), { type: mime })); };
      rec.start(500); if (!quiet(d)) { const clip = track(d), buf = ctx.createBuffer(1, clip.length, Tunes.RATE), n = ctx.createBufferSource(); buf.copyToChannel(clip, 0); n.buffer = buf; n.connect(dest); n.start(); } const t0 = performance.now();
      (function tick() { if (rec.state === 'inactive') return; const t = (performance.now() - t0) / 1000; draw(g, Math.min(t, LEN), d); onProgress(Math.min(1, t / LEN)); if (t >= LEN) stop(); else requestAnimationFrame(tick); })();
    }));
  }
  function still(d) { return new Promise(r => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; draw(cv.getContext('2d'), len(d) - .1, d); cv.toBlob(b => r(new File([b], 'fitmingo.png', { type: 'image/png' })), 'image/png'); }); }
  window.Reel = { W, H, KINDS: Object.keys(PLAN), HIDE, PALETTE, len, cuts, track, draw, record, still, image, canRecord, card };
})();
