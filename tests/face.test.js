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
ok('the beard keeps its own colour', Art.avatar({ ...Face.base, beard: 4, bc: 7 }) !== Art.avatar({ ...Face.base, beard: 4 }) && !Face.groups(Face.base).some(g => g.parts.includes('bc')) && Face.groups(Face.base).every(g => Face.tabs(g).length));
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
/* Accessibility: every option has its own name, prizes included, and a character can be told in words. */
for (const l of [0, 1]) { Lang.cur = l; const ps = JSON.parse(Bridge.options()).parts, off = ps.flatMap(p => p.names.map((n, i) => !n || /\d$|undefined/.test(n) || p.names.indexOf(n) !== i ? p.key + i + ' ' + n : '').filter(Boolean)); ok('names of all options in language ' + l + ' ' + off, !off.length && keys.every(k => ps.find(p => p.key === k).names.length === Face.PARTS[k])); print(Names.tell(Face.LOOKS[2])); ok('told in words', !/undefined/.test(Names.tell(Face.LOOKS[2]))); }
for (const k in Names.ALL) if (k !== 'look') { const w = Names.ALL[k].map((n, i) => (n.length === 2) === Face.won(k, i) ? i : '').filter(x => x !== ''); if (w.length || Names.ALL[k].length > Face.PARTS[k]) print('names of ' + k + ': ' + w + ' / ' + Names.ALL[k].length + ' of ' + Face.PARTS[k]); }
ok('names match their lists', Object.keys(Names.ALL).every(k => k === 'look' || (Names.ALL[k].length <= Face.PARTS[k] && Names.ALL[k].every((n, i) => (n.length === 2) !== Face.won(k, i)))));
ok('touch opens what is under the finger', [[49, 25, 'hair'], [40, 48, 'lid'], [49, 55, 'nose'], [49, 63, 'mood'], [49, 95, 'top'], [3, 10, 'bg'], [49, 72, 'shape']].every(([x, y, k]) => Face.at(x, y, Face.fix({ hair: 2 })) === k) && Face.at(49, 72, Face.fix({ beard: 4 })) === 'beard' && Face.at(49, 25, Face.fix({ hat: 2 })) === 'hat');
ok('colours sit over what they paint', Face.tintOf(Face.fix({ top: 0 }), 'top') === 'tc' && Face.tintOf(Face.fix({ top: 33 }), 'top') === '' && Face.tintOf(Face.fix({ beard: 0 }), 'beard') === '');
/* A photo: words win over colours, odd answers change nothing, and prizes are never given away. */
const W = { length: ['bald', 'shaved', 'short', 'chin', 'shoulder', 'long'], texture: ['straight', 'wavy', 'curly', 'coily'], style: ['plain', 'side part', 'middle part', 'swept up', 'slicked back', 'spiky', 'faded sides', 'receding', 'bald on top', 'bun', 'two buns', 'ponytail', 'pigtails', 'two braids', 'many braids', 'dreadlocks', 'afro', 'mohawk', 'flat top'], fringe: ['yes', 'no'] };
let odd = 0, cuts = new Set(); for (const length of W.length) for (const texture of W.texture) for (const style of W.style) for (const fringe of W.fringe) { const f = Face.like({ length, texture, style, fringe }, {}, Face.base); cuts.add(f.hair); if (keys.some(k => Face.won(k, f[k])) || JSON.stringify(Face.fix(f)) !== JSON.stringify(f) || (length === 'bald') !== (f.hair === 0)) odd++; }
ok('every description gives a free haircut, ' + cuts.size + ' of them', !odd && cuts.size > 30);
{ const f = Face.like({ length: 'long', texture: 'curly', style: 'plain', color: 'red', beard: 'none', glasses: 'round glasses', hat: 'none', mood: 'big smile', top: 'hoodie', eyes: 'green', face: 'round', brows: 'thick', lips: 'yes', ear: 'yes', freckles: 'yes' }, { face: 2.5, chin: 1.6 }, { ...Face.base, skin: 4, beard: 4 }); ok('a photo becomes that person', f.hair === 46 && f.hc === 7 && f.beard === 0 && f.glasses === 2 && f.mood === 1 && f.top === 2 && f.eyes === 3 && f.skin === 4 && f.make === 1 && f.mwide > 10 && f.mlong < 10); }
ok('without words the colours stand', JSON.stringify(Face.like({}, {}, { ...Face.base, hair: 7, beard: 3 })) === JSON.stringify(Face.fix({ hair: 7, beard: 3 }))); ok('wild measures are ignored', Face.like({}, { face: 99, chin: 0 }, Face.base).mwide === 10);
ok('the phone gets the face functions', Bridge.faceAt(49, 25, '{}') === 'hair' && /:/.test(Bridge.faceWords('{}')) && JSON.parse(Bridge.faceLike('{"words":{},"shape":{}}', '{}')).build === 1);
print(bad ? bad + ' FAILED' : 'ALL PASSED');
