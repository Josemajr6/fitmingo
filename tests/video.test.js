/* Every kind of video, in both languages and both lengths, has scenes that fit and a tune that matches. */
let bad = 0; const ok = (name, v, more) => { if (!v) { bad++; print('FAIL ' + name + ' ' + (more || '')); } };
const demo = JSON.parse(Bridge.demo());
const seen = []; const g = new Proxy({ measureText: s => ({ width: String(s).length * 20 }), fillText: s => seen.push(String(s)) }, { get: (o, k) => k in o ? o[k] : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
for (const es of [true, false]) for (const full of [true, false]) {
  Bridge.setLang ? Bridge.setLang(es ? 'es' : 'en') : (Lang.cur = es ? 0 : 1);
  Bridge.load(JSON.stringify(full ? demo.workouts : []), JSON.stringify(demo.profile || {}));
  const said = Bridge.tell('', Date.now(), '');
  for (const kind of Reel.KINDS) {
    const menu = JSON.parse(Bridge.reelMenu(kind, '{}')); ok('menu ' + kind, menu.hooks.length === 4 && menu.hooks.every(h => h && h.length <= 70 && !h.includes('undefined')), JSON.stringify(menu.hooks));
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
print(bad ? bad + ' FAILED' : 'ALL PASSED');
