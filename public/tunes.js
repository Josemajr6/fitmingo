/* The music of the videos, made here note by note as plain samples, so it is ours and always lands on the cuts.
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
  window.Tunes = { RATE: R, KEYS: Object.keys(SONG), make };
})();
