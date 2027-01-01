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
ok('the beard keeps its own colour', Art.avatar({ ...Face.base, beard: 4, bc: 7 }) !== Art.avatar({ ...Face.base, beard: 4 }) && !Face.groups(Face.base).some(g => g.parts.includes('bc')) && Face.groups(Face.base).every(g => Face.tabs(g).length));
ok('an old saved face keeps its look', JSON.stringify(Face.fix({ hair: 12, hat: 5, bg: 7, tc: 6 })).includes('"hair":12') && Face.fix({ hair: 12 }).neck === 0);
ok('what older versions saved is dropped', JSON.stringify(Face.fix({ hair: 5, mjaw: 16, hz: 2 })) === JSON.stringify(Face.fix({ hair: 5 })));
ok('starting characters are different and wear no reward', new Set(Face.LOOKS.map(f => JSON.stringify(f))).size === 24 && Face.LOOKS.every(f => keys.every(k => !Face.won(k, f[k]))));
const many = (sex, f) => [...Array(300)].every(() => f(Face.random(sex)));
ok('chance respects the body chosen', many('f', f => !f.beard) && many('m', f => !f.make && f.top < 35) && many('', f => !Face.won('top', f.top)));
ok('prizes keep their place', Face.won('hat', 47) && !Face.won('hat', 48) && Face.won('neck', 19) && !Face.won('neck', 20) && Face.won('ear', 12) && !Face.won('ear', 13) && !Face.won('top', 35) && Face.order('top').indexOf(35) === 1 && Face.won('beard', 40) && !Face.won('beard', 41) && Face.order('beard').indexOf(41) === 1 && Face.order('hair').indexOf(61) === 1);
ok('every option is offered once', keys.every(k => Face.order(k).length === Face.PARTS[k] && new Set(Face.order(k)).size === Face.PARTS[k]));
/* Accessibility: every option has its own name, prizes included, and a character can be told in words. */
for (const l of [0, 1]) { Lang.cur = l; const ps = JSON.parse(Bridge.options()).parts, off = ps.flatMap(p => p.names.map((n, i) => !n || /\d$|undefined/.test(n) || p.names.indexOf(n) !== i ? p.key + i + ' ' + n : '').filter(Boolean)); ok('names of all options in language ' + l + ' ' + off, !off.length && keys.every(k => ps.find(p => p.key === k).names.length === Face.PARTS[k])); print(Names.tell(Face.LOOKS[2])); ok('told in words', !/undefined/.test(Names.tell(Face.LOOKS[2]))); }
for (const k in Names.ALL) if (k !== 'look') { const w = Names.ALL[k].map((n, i) => (n.length === 2) === Face.won(k, i) ? i : '').filter(x => x !== ''); if (w.length || Names.ALL[k].length > Face.PARTS[k]) print('names of ' + k + ': ' + w + ' / ' + Names.ALL[k].length + ' of ' + Face.PARTS[k]); }
ok('names match their lists', Object.keys(Names.ALL).every(k => k === 'look' || (Names.ALL[k].length <= Face.PARTS[k] && Names.ALL[k].every((n, i) => (n.length === 2) !== Face.won(k, i)))));
ok('touch opens what is under the finger', [[49, 15, 'hair'], [50, 37, 'lid'], [65, 48, 'nose'], [59, 55, 'mood'], [50, 90, 'top'], [3, 10, 'bg'], [55, 64, 'shape']].every(([x, y, k]) => Face.at(x, y, Face.fix({ hair: 2 })) === k) && Face.at(55, 64, Face.fix({ beard: 4 })) === 'beard' && Face.at(49, 18, Face.fix({ hat: 2 })) === 'hat');
ok('colours sit over what they paint', Face.tintOf(Face.fix({ top: 0 }), 'top') === 'tc' && Face.tintOf(Face.fix({ top: 33 }), 'top') === '' && Face.tintOf(Face.fix({ beard: 0 }), 'beard') === '');
ok('the phone gets the face functions', Bridge.faceAt(49, 25, '{}') === 'hair' && /:/.test(Bridge.faceWords('{}')));
print(bad ? bad + ' FAILED' : 'ALL PASSED');
