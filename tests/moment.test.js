/* The first message and the Monday verdict: always true, always from the person's own workouts, shown once. */
let bad = 0; const ok = (n, c, x) => { print((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const H = 36e5, D = 24 * H, now = new Date(2026, 11, 30, 18, 0).getTime(), B = 'Bench Press (Barbell)', S = 'Squat (Barbell)', C = 'Preacher Curl (Barbell)', P = 'Lat Pulldown (Cable)';
const w = (d, list, mins) => ({ id: 'w' + d, title: 'Torso', start_time: new Date(now - d * D - (mins || 60) * 6e4).toISOString(), end_time: new Date(now - d * D).toISOString(), exercises: list.map(([title, n]) => ({ title, exercise_template_id: title, sets: Array.from({ length: n }, () => ({ type: 'normal', weight_kg: 60, reps: 8 })) })) });
const load = l => { const n = Date.now; Date.now = () => now; Bridge.load(JSON.stringify(l), JSON.stringify({ bw: 80, scale: 1, unit: 'kg', name: '', face: {} })); Date.now = n; }, is = l => { load(l); return Bridge.opening(now); };
const each = (days, list, mins) => days.map(d => w(d, list, mins)), some = [1, 4, 8, 11, 15];
const cases = { gone: each([12, 20], [[B, 9]]), noleg: each(some, [[C, 8], [B, 3]]), flam: [...each(some, [[B, 9]]), w(3, [[S, 2]])], horse: each(some, [[S, 6]]), slow: each(some, [[B, 4], [S, 4]], 90),
  same: each(some, [[B, 8], [S, 8]]), day: [...each([2, 9, 16, 23, 30, 37], [[B, 8], [S, 8]]), ...each([4, 13, 19], [[P, 8], [S, 8]].reverse().slice(1).concat([['Leg Press (Machine)', 8]]))], lots: each(Array.from({ length: 20 }, (_, i) => i + 1), [[B, 6], [S, 6]]), few: each([2, 40], [[B, 6], [S, 6]]) };
for (const k in cases) { const o = is(cases[k]); ok('says ' + k, o && o.k === k, o); }
{ const o = is(cases.noleg); ok('counts the sets of the favourite exercise', o.v.n === 40 && o.v.x === C, o); } { const o = is(cases.flam); ok('counts both halves', o.v.n === 45 && o.v.m === 2, o); }
{ const o = is([...each([1, 5, 9], [[B, 8], [S, 8]]), ...each([3, 6, 12], [[P, 8], [S, 8]].slice(0, 1).concat([['Leg Press (Machine)', 8]]))]); ok('otherwise the plain numbers', o.k === 'fine' && o.v.d === 6 && o.v.n === 96, o); }
ok('nothing to say without workouts', is([]) === null);
for (const l of [0, 1]) { Lang.cur = l; for (const k in cases) { const o = is(cases[k]); for (const i of [0, 1]) { const t = Bridge.phrase(k, i, o.v); print(t); ok('no gaps', !/[{}§]|undefined|NaN|pf_|mo_/.test(t) && t.length < 130, t); } } ok('one of each', !/\b1 (series|sets|días|days)\b/.test(Bridge.phrase('flam', 0, { n: 30, m: 1 }) + Bridge.phrase('few', 0, { d: 1 }))); }
Lang.cur = 0;
/* it stays the same message for good, and is shown once */
load(cases.noleg); let st = Bridge.tell('', now, '', now - H), m = JSON.parse(Bridge.moment(st, now, '[]', false)); ok('shown on joining', m.id === 'h0' && m.kind === 'first' && m.rows.length === 3 && m.rows[2].value === '0', m);
const chat = (t, s) => JSON.parse(Bridge.inbox(t, 0, false, false, s, now - H)); ok('the same words are the hello in the chat', chat(now, st).filter(x => x.id === 'h0').length === 1 && chat(now, st)[0].text === m.text && chat(now, st)[0].replies.length === 2, chat(now, st)); ok('once', Bridge.moment(st, now, '["h0"]', false) === 'null');
load([w(-.01, [[S, 9]]), ...cases.noleg]); const later = Bridge.tell(st, now + D, '', now - H); ok('it does not change with the next workout', JSON.parse(Bridge.moment(later, now + D, '[]', false)).text === m.text);
load([]); st = Bridge.tell('', now, '', now - H); ok('an empty account gets the plain hello', Bridge.moment(st, now, '[]', false) === 'null' && chat(now, st)[0].id === 'h0'); load(cases.noleg); st = Bridge.tell(st, now, '', now - H); ok('and it stays', !JSON.parse(st).m.some(x => x.id === 'h0'));
st = Bridge.tell('', now, '', now - 9 * D); m = JSON.parse(Bridge.moment(st, now, '[]', false)); ok('whoever was here before gets it today', m.id === 'h1', m); ok('the demo gets it without anything kept', JSON.parse(Bridge.moment('', now, '[]', true)).kind === 'first');
/* Monday 28 December: about the 21st to the 27th */
load([w(3, [[B, 8], [S, 8]]), w(5, [[B, 8], [S, 8]]), w(7, [[B, 8], [S, 8]]), ...each([10, 12, 14, 17, 19, 21, 24, 26, 28], [[B, 8], [S, 8]])]); const mon = new Date(2026, 11, 28, 10, 5).getTime(); st = Bridge.tell('', mon, '', now - 60 * D); m = JSON.parse(Bridge.moment(st, mon, '["h0","h1"]', false));
ok('the week that ended, Monday to Sunday', m && m.kind === 'week' && m.rows.length === 3 && m.rows[0].value === '3' && m.rows[1].value === '48', m); ok('nothing before ten on Monday', Bridge.moment(Bridge.tell('', mon - 2 * H, '', now - 60 * D), mon - 2 * H, '["h0","h1"]', false) === 'null'); ok('the verdict has its own notification', !Bridge.rings(m && m.id, false));
/* the picture: everything inside the frame */
{ const g = { log: [], set font(f) { this.size = +/(\d+)px/.exec(f)[1]; }, measureText(t) { return { width: String(t).length * this.size * .42 }; }, setTransform() {}, fillRect() {}, drawImage(i, x, y, a, h) { this.log.push(['img', x, y, h]); }, fillText(t, x, y) { this.log.push([t, x, y]); } };
  for (const x of [m, JSON.parse(Bridge.message('travis', m.text))]) { g.log = []; Bridge.card(g, JSON.stringify(x), {}, true); ok('picture inside the frame', g.log.length > 4 && g.log.every(l => l[2] > 60 && l[2] < 1910) && g.log.some(l => l[0] === 'Fitmingo for Hevy'), g.log); } }
print(bad ? bad + ' FAILED' : 'ALL PASSED');
