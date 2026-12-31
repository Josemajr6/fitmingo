/* Every option of the character creator draws, has a name in both languages and survives being saved. */
let bad = 0; const ok = (n, c) => { print((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
const keys = Object.keys(Face.PARTS), wrong = [];
for (const k of keys) for (let i = 0; i < Face.PARTS[k]; i++) for (const more of [{}, { hat: 3 }, { top: 1, build: 4 }]) { const f = { ...Face.base, ...more, [k]: i }, a = Art.avatar(f); if (/undefined|NaN/.test(a) || Face.fix(f)[k] !== i) wrong.push(k + i); }
ok('all ' + keys.reduce((n, k) => n + Face.PARTS[k], 0) + ' options draw ' + wrong, !wrong.length);
ok('every part has a default', keys.every(k => k in Face.base) && Object.keys(Face.base).every(k => k in Face.PARTS));
const same = [], old = Art.avatar(Face.base); for (const k of keys) for (let i = 1; i < Face.PARTS[k]; i++) if (!['htc', 'bc'].includes(k) && Art.avatar({ ...Face.base, [k]: i }) === old && Face.base[k] !== i) same.push(k + i);
ok('every option changes the drawing ' + same, !same.length);
for (const l of [0, 1]) { Lang.cur = l; const n = JSON.parse(Bridge.options()).parts.map(p => p.name); print(n.join(' · ')); ok('names in language ' + l, n.every(x => x && !x.startsWith('f_')) && new Set(n).size === n.length); }
ok('every part is in one group', JSON.stringify(Object.values(Face.GROUPS).flat().sort()) === JSON.stringify(keys.slice().sort()));
ok('the beard keeps its own colour', Art.avatar({ ...Face.base, beard: 4, bc: 7 }) !== Art.avatar({ ...Face.base, beard: 4 }) && !Face.groups(Face.base).some(g => g.parts.includes('bc')));
ok('an old saved face keeps its look', JSON.stringify(Face.fix({ hair: 12, hat: 5, bg: 7, tc: 6 })).includes('"hair":12') && Face.fix({ hair: 12 }).neck === 0);
print(bad ? bad + ' FAILED' : 'ALL PASSED');
