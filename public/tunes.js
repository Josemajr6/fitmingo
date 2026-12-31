/* The music of the videos and the voices of the trainers, made here as plain samples, so they are ours and always land on the cuts.
   Three original loops at 108 beats a minute. Tunes.make(tune, seconds, cuts) gives mono samples at 44100 Hz. */
(function () {
  'use strict';
  const R = 44100, B = 60 / 108, TAU = 2 * Math.PI, hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const SONG = {
    paseo: { roots: [41, 44, 39, 46], bass: [0, 3, 6, 10, 12, 14], cut: 520, lead: [0, 7, 12, 15, 10, 7, 3, 12], every: 2, wave: 'tri', vol: .13, kick: [0, 8], snare: [4, 12], hat: 2 },
    noche: { roots: [45, 41, 36, 43], bass: [0, 1, 8, 11], cut: 300, lead: [12, 0, 7, 3], every: 4, wave: 'sine', vol: .2, kick: [0, 10], snare: [8], hat: 4 },
    calle: { roots: [38, 38, 41, 36], bass: [0, 2, 3, 6, 8, 11, 14], cut: 900, lead: [12, 12, 15, 0, 19, 17, 15, 10], every: 1, wave: 'square', vol: .06, kick: [0, 4, 8, 12], snare: [4, 12], hat: 1 } };
  /* One note: a wave through two soft low-pass steps, with a quick start and a long fall. */
  function note(wave, n, len, vol, cut) {
    const out = new Float32Array(Math.round(len * R)), step = hz(n) / R, k = 1 - Math.exp(-TAU * cut / R); let p = 0, a = 0, b = 0;
    for (let i = 0; i < out.length; i++) { const v = wave === 'saw' ? 2 * p - 1 : wave === 'square' ? (p < .5 ? 1 : -1) : wave === 'tri' ? 4 * Math.abs(p - .5) - 1 : Math.sin(TAU * p), t = i / R; a += k * (v - a); b += k * (a - b); out[i] = b * vol * Math.min(1, t / .008) * Math.pow(.001, t / len); p += step; if (p >= 1) p -= 1; }
    return out;
  }
  function kick() { const out = new Float32Array(R * .28), k = Math.log(42 / 150); let p = 0; for (let i = 0; i < out.length; i++) { const t = i / R; p += 150 * Math.exp(k * Math.min(1, t / .12)) / R; out[i] = Math.sin(TAU * p) * .9 * Math.pow(.001, t / .28); } return out; }
  function hit(len, vol, cut) { const out = new Float32Array(Math.round(len * R)), k = Math.exp(-TAU * cut / R); let x = 0, y = 0, s = 7; for (let i = 0; i < out.length; i++) { s = (s * 16807) % 2147483647; const v = s / 1073741823.5 - 1; y = k * (y + v - x); x = v; out[i] = y * vol * Math.pow(.001, i / R / len); } return out; }
  function make(tune, seconds, cuts) {
    const S = SONG[tune] || SONG.paseo, out = new Float32Array(Math.ceil(seconds * R)), memo = {}, get = (key, f) => memo[key] || (memo[key] = f());
    const add = (clip, t) => { const o = Math.round(t * R), n = Math.min(clip.length, out.length - o); for (let i = 0; i < n; i++) out[o + i] += clip[i]; };
    for (let s = 0; s * B / 4 < seconds - .3; s++) {
      const t = .06 + s * B / 4, bar = s % 16, root = S.roots[Math.floor(s / 16) % 4], full = t > .7;
      if (full && S.kick.includes(bar)) add(get('k', kick), t); if (full && S.snare.includes(bar)) add(get('s', () => hit(.16, .4, 1400)), t); if (full && s % S.hat === 0) add(get('h', () => hit(.04, .14, 7000)), t);
      if (S.bass.includes(bar)) { const n = root - 5 + (bar === 14 ? 12 : 0); add(get('b' + n, () => note('saw', n, .24, .5, S.cut)), t); }
      if (s % S.every === 0) { const n = root + 24 + S.lead[(s / S.every) % S.lead.length]; add(get('l' + n, () => note(S.wave, n, S.every > 2 ? .6 : .3, S.vol * 1.2, 3800)), t); }
    }
    for (const c of cuts) { add(get('x', () => note('sine', 81, .25, .3, 6000)), c + .06); add(get('y', () => note('sine', 88, .35, .3, 6000)), c + .13); }
    const tail = Math.round(.25 * R); for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * .75) * Math.min(1, (out.length - i) / tail); return out;
  }
  /* How each one murmurs: pitch, seconds per syllable, size of the mouth, how much the pitch moves (semitones), and trembling. */
  const VOICE = {
    tito: [122, .125, 1, 5, 0], boss: [205, .13, 1.14, 3, 0], charly: [136, .15, 1.03, 6, 0], travis: [84, .15, .92, 1.5, 0], goran: [70, .19, .86, 1, 0], tony: [150, .105, 1.02, 7, 0],
    tray: [98, .16, .95, 3, 0], luz: [225, .11, 1.18, 6, 0], desk: [186, .14, 1.12, 2, 0], gran: [238, .17, 1.1, 4, .9] };
  const MOUTH = { a: [780, 1280, 2600], e: [480, 1850, 2550], i: [300, 2250, 3000], o: [480, 900, 2500], u: [340, 780, 2400] }, DIGIT = 'eouooieaoe';
  /* The words as syllables: a vowel, how it starts (hiss, stop, hum or nothing) and the silence after it. */
  function syllables(text) {
    const out = []; let on = ''; const s = String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i], v = c in MOUTH ? c : c >= '0' && c <= '9' ? DIGIT[+c] : c === 'y' && !(s[i + 1] in MOUTH) ? 'i' : '', last = out[out.length - 1];
      if (v) { if (v === c && s[i - 1] in MOUTH && last) continue; out.push({ v, on, rest: 0, up: false }); on = ''; }
      else if (/[szfjhxcg]/.test(c)) on = 'hiss'; else if (/[ptkbdqv]/.test(c)) on = 'stop'; else if (/[mnlrw]/.test(c)) on = on || 'hum';
      else if (last && /[.!?:…]/.test(c) && !/\d/.test(s[i + 1])) { last.rest = .22; last.up = c === '?'; } else if (last && c === ',') last.rest = Math.max(last.rest, .11);
    }
    if (out.length) out[out.length - 1].rest = 0; return out;
  }
  /* Somebody says it without words: mono samples that last at most `most` seconds. The same words always sound the same. */
  function talk(who, text, most) {
    const [f0, pace, size, swing, shake] = VOICE[who] || VOICE.tito, S = syllables(text); if (!S.length) return new Float32Array(0);
    const time = l => l.reduce((n, x) => n + pace + x.rest, .06), room = most || 6, fast = Math.max(.68, Math.min(1, room / time(S))); while (S.length > 1 && time(S) * fast > room) S.pop();
    const out = new Float32Array(Math.ceil(time(S) * fast * R)), y = new Float64Array(6), A = new Float64Array(6), G = [1, .55, .22]; let p = 0, seed = 7, at = 0, f = MOUTH[S[0].v].slice(), soft = 0, top = 0;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1; S.forEach((x, k) => {
      const n = Math.round(pace * fast * R), near = S.slice(k, k + 3).some(z => z.rest || z === S[S.length - 1]), tone = swing * (Math.sin(k * 2.4 + 1) * .6 + rnd() * .4) - (near ? 1.5 : 0) + (x.up ? 5 : 0), hz1 = f0 * Math.pow(2, tone / 12), lead = x.on === 'stop' ? .16 : x.on === 'hiss' ? .3 : 0, goal = MOUTH[x.v];
      for (let i = 0; i < n; i++) {
        const u = i / n, v = u < lead ? 0 : (u - lead) / (1 - lead);
        if (!(i & 63)) for (let j = 0; j < 3; j++) { f[j] += (goal[j] - f[j]) * .13; const r1 = Math.exp(-Math.PI * (70 + j * 50) / R); A[j * 2] = 2 * r1 * Math.cos(TAU * f[j] * size / R); A[j * 2 + 1] = -r1 * r1; }
        p += hz1 * (1 + .04 * (1 - u)) * (shake ? 1 + .025 * shake * Math.sin(TAU * 6.5 * (at + i) / R) : 1) / R; if (p >= 1) p--;
        const env = u < lead ? 0 : Math.min(1, v * 9) * Math.min(1, (1 - v) * 5) * (x.on === 'hum' ? Math.min(1, .45 + v * 2) : 1); soft += (((p < .55 ? 1 - Math.cos(TAU * p / 1.1) : 0) - .55) * env - soft) * .6; let o = 0;
        for (let j = 0; j < 3; j++) { const z = A[j * 2] * y[j * 2] + A[j * 2 + 1] * y[j * 2 + 1] + soft * .02; y[j * 2 + 1] = y[j * 2]; y[j * 2] = z; o += z * G[j]; }
        if (u < lead && x.on === 'hiss') o += rnd() * .05 * Math.sin(Math.PI * u / lead); else if (x.on === 'stop' && u >= lead && v < .06) o += rnd() * .12;
        const q = at + i; if (q < out.length) { out[q] = o; if (o > top) top = o; else if (-o > top) top = -o; }
      }
      at += n + Math.round(x.rest * fast * R);
    });
    if (top) for (let i = 0; i < out.length; i++) out[i] *= .8 / top; return out;
  }
  /* The voices over a tune, which steps back while they talk. said: [{ t, room, who, text }] */
  function over(tune, said) {
    for (const x of said) { const v = talk(x.who, x.text, x.room), o = Math.round(x.t * R), n = Math.min(v.length, tune.length - o), edge = .08 * R; for (let i = 0; i < n; i++) tune[o + i] = Math.tanh(tune[o + i] * (1 - .6 * Math.min(1, i / edge, (n - i) / edge)) + v[i] * .85); }
    return tune;
  }
  window.Tunes = { RATE: R, KEYS: Object.keys(SONG), VOICES: Object.keys(VOICE), make, talk, over };
})();
