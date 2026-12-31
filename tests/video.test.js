/* Every kind of video, in both languages and both lengths, has scenes that fit and a tune that matches. */
let bad = 0; const ok = (name, v, more) => { if (!v) { bad++; print('FAIL ' + name + ' ' + (more || '')); } };
const demo = JSON.parse(Bridge.demo());
const J2 = JSON.stringify, seen = []; const g = new Proxy({ measureText: s => ({ width: String(s).length * 20 }), fillText: s => seen.push(String(s)) }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
for (const es of [true, false]) for (const full of [true, false]) {
  Bridge.setLang ? Bridge.setLang(es ? 'es' : 'en') : (Lang.cur = es ? 0 : 1);
  Bridge.load(JSON.stringify(full ? demo.workouts : []), JSON.stringify(demo.profile || {}));
  const said = Bridge.tell('', Date.now(), '');
  for (const kind of Reel.KINDS) {
    const menu = JSON.parse(Bridge.reelMenu(kind, '{}')), offered = menu.kind === kind; if (full) ok('nothing locked with a long log ' + kind, offered || kind === 'start', menu.kind); else ok('only the first day without workouts', menu.kind === 'start' && menu.kinds.filter(k => !k.lock).length === 1 && menu.kinds.length === 7, J2(menu.kinds)); if (!offered && kind !== 'start') continue; ok('menu ' + kind, menu.hooks.length === 4 && menu.hooks.every(h => h && h.length <= 70 && !h.includes('undefined')), JSON.stringify(menu.hooks));
    let last = 0;
    for (const o of [{ short: true }, { short: false }, { hide: menu.hide.map(x => x.key), tune: 'none' }]) {
      const d = Bridge.reel(kind, '', null, null, true, '{}', null, JSON.stringify({ said, ...o })), L = Reel.len(d); seen.length = 0;
      ok('length ' + kind, L > 3 && L < 13, L); if (o.short === false) ok('short is shorter ' + kind, last < L, last + ' ' + L); last = L;
      try { for (let t = 0; t < L; t += .1) Reel.draw(g, t, d); } catch (e) { ok('draws ' + kind + ' ' + es + full, false, e + e.stack); }
      const junk = seen.find(s => /undefined|NaN|null|\bv_|\bvh_|\{/.test(s)); ok('clean words ' + kind + ' ' + es + full, !junk, junk);
      const s = Bridge.sound(); if (o.tune === 'none') ok('silent', s === null); else if (o.short) { ok('tune fits', Math.abs(s.length / 44100 - L) < .01); let top = 0, bad2 = 0; for (const v of s) { if (!(v === v)) bad2++; top = Math.max(top, Math.abs(v)); } ok('tune is clean', !bad2 && top > .2 && top <= 1, top); }
    }
  }
}
/* What is offered grows with the log. */
{ Lang.cur = 0; const D = 864e5, now = Date.now(), w = (d, kg) => ({ id: 'w' + d, title: 'Torso', start_time: new Date(now - d * D - 36e5).toISOString(), end_time: new Date(now - d * D).toISOString(), exercises: [{ title: 'Bench Press (Barbell)', exercise_template_id: 'x', sets: [1, 2, 3].map(() => ({ type: 'normal', weight_kg: kg || 60, reps: 8 })) }] });
  const open = l => { Bridge.load(J2(l), J2({ bw: 80, scale: 1, unit: 'kg', name: 'Ana', face: {} })); const m = JSON.parse(Bridge.reelMenu('char', '{}')); return m.kinds.filter(k => !k.lock).map(k => k.key + (k.key === 'time' ? parseInt(k.name) : '')).join(); };
  const is = (n, l, want) => { const x = open(l); ok(n, x === want, x); };
  is('one workout', [w(0)], 'start,char,roast,week,coach'); ok('weeks fit the log', /time[56]/.test(open([w(12), w(20), w(33)])) && !/week/.test(open([w(12), w(20), w(33)])));
  { const x = open([w(1, 70), w(4), w(6), w(8)]); ok('a record at last', /week,pr,coach/.test(x) && !/start/.test(x), x); }
  Bridge.load(J2([w(12), w(20), w(33)]), J2({ bw: 80, scale: 1, unit: 'kg', name: 'Ana', face: {} })); const d = Bridge.reel('time', '', null, null, false, '{}', null, '{}'); ok('no empty weeks in the video', d.span === 5 || d.span === 6, d.span); for (let x = 0; x < Reel.len(d); x += .1) Reel.draw(g, x, d); }
/* The voices: everybody has one, it fits, it is clean, and it is always the same. */
{ const all = JSON.parse(Bridge.people()).map(p => p.key); ok('a voice for everybody', all.every(k => Tunes.VOICES.includes(k)), all);
  for (const k of all) for (const t of ['166 series de torso y 6 de pierna en 28 días. Por arriba, portero de discoteca. Por abajo, flamenco.', 'Why? Yes, 5!', '...', '']) { const v = Tunes.talk(k, t, 2), top = v.reduce((m, x) => Math.max(m, Math.abs(x)), 0); ok('voice ' + k, v.length <= 2.01 * 44100 && top <= .81 && v.every(x => x === x) && (/[a-z]/i.test(t) ? top > .7 : !v.length), v.length + ' ' + top); }
  const a = Tunes.talk('gran', 'Hola', 6), b = Tunes.talk('gran', 'Hola', 6); ok('the same words sound the same', a.length === b.length && a.every((x, i) => x === b[i])); }
print(bad ? bad + ' FAILED' : 'ALL PASSED');
