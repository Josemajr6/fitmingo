/* Every option of the character creator draws, has a name in both languages and survives being saved. */
let bad = 0; const ok = (n, c) => { print((c ? 'ok   ' : 'FAIL ') + n); if (!c) bad++; };
const keys = Object.keys(Face.PARTS), wrong = [];
for (const k of keys) for (let i = 0; i < Face.PARTS[k]; i++) for (const more of [{}, { hat: 3 }, { top: 1, build: 4 }]) { const f = { ...Face.base, ...more, [k]: i }, a = Art.avatar(f); if (/undefined|NaN/.test(a) || Face.fix(f)[k] !== i) wrong.push(k + i); }
ok('all ' + keys.reduce((n, k) => n + Face.PARTS[k], 0) + ' options draw ' + wrong, !wrong.length);
ok('every part has a default', keys.every(k => k in Face.base) && Object.keys(Face.base).every(k => k in Face.PARTS || Face.MOLDS.includes(k)));
const same = [], old = Art.avatar(Face.base); for (const k of keys) for (let i = 1; i < Face.PARTS[k]; i++) if (!['htc', 'bc', 'hz'].includes(k) && Art.avatar({ ...Face.base, [k]: i }) === old && Face.base[k] !== i) same.push(k + i);
ok('every option changes the drawing ' + same, !same.length);
for (const l of [0, 1]) { Lang.cur = l; const n = JSON.parse(Bridge.options()).parts.map(p => p.name); print(n.join(' · ')); ok('names in language ' + l, n.every(x => x && !x.startsWith('f_')) && new Set(n).size === n.length); }
ok('every part is in one group', JSON.stringify(Object.values(Face.GROUPS).flat().sort()) === JSON.stringify(keys.slice().sort()));
ok('the beard keeps its own colour', Art.avatar({ ...Face.base, beard: 4, bc: 7 }) !== Art.avatar({ ...Face.base, beard: 4 }) && !Face.groups(Face.base).some(g => g.parts.includes('bc')));
ok('an old saved face keeps its look', JSON.stringify(Face.fix({ hair: 12, hat: 5, bg: 7, tc: 6 })).includes('"hair":12') && Face.fix({ hair: 12 }).neck === 0);
/* What a slider does is seen only in the model: every one moves its numbers, both ways, and nothing at rest. */
const solid = f => Head.numbers(Art.avatar(Face.fix(f), false, '', true), .2), on = { hair: 7, beard: 4, glasses: 4, hat: 2 }, rest = JSON.stringify(solid(on));
ok('sliders at rest change nothing', rest === JSON.stringify(solid({ ...on, ...Object.fromEntries(Face.MOLDS.map(k => [k, Face.MID])) })) && solid(on).length === 80);
const stuck = Face.MOLDS.filter(k => [0, 20].some(v => { const n = solid({ ...on, [k]: v }); return JSON.stringify(n) === rest || n.some(x => !isFinite(x)); })); ok('every slider reshapes the head ' + stuck, !stuck.length);
ok('hair textures reach the model', new Set([0, 1, 2, 3].map(hz => JSON.stringify(solid({ hair: 5, hz })))).size >= 3);
ok('broken sliders stay in range', [-5, 99, 'x', null].every(v => { const n = Face.fix({ mjaw: v }).mjaw; return n >= 0 && n <= 20; }));
ok('starting characters are different and wear no reward', new Set(Face.LOOKS.map(f => JSON.stringify(f))).size === 16 && Face.LOOKS.every(f => keys.every(k => !Face.won(k, f[k]))));
ok('every option is offered once', keys.every(k => Face.order(k).length === Face.PARTS[k] && new Set(Face.order(k)).size === Face.PARTS[k]));
const names = Face.MOLDS.map(k => 'f_' + k); for (const l of [0, 1]) { Lang.cur = l; ok('slider names in language ' + l, JSON.parse(Bridge.options()).parts.flatMap(p => p.molds).every(m => m.name && !names.includes(m.name))); }
print(bad ? bad + ' FAILED' : 'ALL PASSED');
