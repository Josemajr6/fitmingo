/* Trainers: goals come from the log, only the log moves them, and every campaign can be finished. */
let bad = 0; const ok = (n, c, x) => { print((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const H = 36e5, DAY = 24 * H, NOW = new Date(2026, 11, 30, 18, 0).getTime(), P = u => JSON.stringify({ bw: 80, scale: 1, unit: u || 'kg', name: '', face: {} });
const S = (n, kg, r) => Array.from({ length: n }, () => ({ type: 'normal', weight_kg: kg, reps: r })), run = m => [{ type: 'normal', duration_seconds: m * 60 }];
const w = (t, ...ex) => ({ id: 'w' + t, title: 'x', start_time: new Date(t).toISOString(), end_time: new Date(t + H).toISOString(), exercises: ex.map(([title, sets]) => ({ title, exercise_template_id: 'id-' + title, sets })) });
const load = (l, now, u) => { const D = Date.now; Date.now = () => now || NOW; Bridge.load(JSON.stringify(l), P(u)); Date.now = D; };
const see = (s, now, f) => JSON.parse(Bridge.quests(s, now || NOW, JSON.stringify(f || null))), act = (s, a, c, now, f) => Bridge.questAct(s, now || NOW, JSON.stringify(f || null), a, c || '');
const upper = [2, 5, 9, 12, 16, 19, 23, 26].map(d => w(NOW - d * DAY, ['Bench Press (Barbell)', S(4, 80, 6)], ['Bent Over Row (Barbell)', S(4, 70, 8)], ['Overhead Press (Barbell)', S(3, 45, 8)]));
const legs = [40, 47].map(d => w(NOW - d * DAY, ['Squat (Barbell)', S(4, 100, 5)], ['Deadlift (Barbell)', S(3, 130, 5)], ['Leg Extension (Machine)', S(3, 40, 12)])), runs = [3, 10, 17].map(d => w(NOW - d * DAY, ['Running', run(20)])), all = [...upper, ...legs, ...runs];
const food = { protein: 150, kcal: 2600, days: Array.from({ length: 20 }, (_, i) => ({ t: new Date(NOW + (i - 3) * DAY).setHours(0, 0, 0, 0), meals: 3, kcal: 2550, protein: 155 })) }, KEYS = ['charly', 'travis', 'goran', 'tony', 'tray', 'luz'];
for (const l of [0, 1]) for (const [name, log] of [['full', all], ['empty', []], ['upper only', upper]]) for (const unit of ['kg', 'lb']) {
  Lang.cur = l; load(log, NOW, unit); let texts = [];
  const v = see(''); ok(`${l} ${name} ${unit}: six trainers, one recommended`, v.coaches.length === 6 && v.coaches.filter(c => c.rec).length === 1 && v.card === null);
  for (const k of KEYS) for (let ch = 0; ch < 7; ch++) for (const f of [food, null]) {
    const s = JSON.stringify({ coach: k, active: null, log: Array.from({ length: ch }, (_, i) => ({ coach: k, ch: i, t0: i, t: i + 1, gold: false })) }), c = see(s, NOW, f).card;
    texts.push(c.title, c.brief, ...c.goals.map(g => g.text)); if (!(c.goals.length > 1 && c.goals.every(g => g.goal > 0 && g.goal <= 240 && g.now === 0) && c.goals.filter(g => g.gold).length === 1)) ok('goals ' + k + ch, false, c);
    if (ch === 6 && !(c.season === 2 && c.number === 1)) ok('second season', false, c);
    const on = act(s, 'accept', '', NOW, f), ss = JSON.parse(Bridge.questSession(on, NOW)); if (ss && !ss.ex.every(e => e.id && e.sets.length && e.sets.every(x => /^\d*(\.\d+)?$/.test(x.a) && /^\d*$/.test(x.b)))) ok('session ' + k + ch, false, ss);
  }
  ok(`${l} ${name} ${unit}: clean text`, texts.every(t => t && !/[{}|]|undefined|NaN|c_/.test(t)), texts.filter(t => !t || /[{}|]|undefined|NaN/.test(t)));
}
Lang.cur = 0; load(all);
ok('no legs lately: the leg coach', see('').coaches.find(c => c.rec).key === 'travis');
/* A whole mission, from hiring to collecting. */
let s = act(act('', 'hire', 'charly'), 'accept'); const before = see(s).card; ok('nothing counts before accepting', before.phase === 'on' && before.goals.every(g => g.now === 0), before);
const t1 = NOW + DAY, t2 = NOW + 3 * DAY, day = t => w(t, ['Bench Press (Barbell)', S(5, 80, 5)], ['Bent Over Row (Barbell)', S(5, 70, 5)]);
load([...all, day(t1)], t1 + H); ok('half way', see(s, t1 + H).card.goals.map(g => g.now).join() !== '0,0,0' && see(s, t1 + H).card.phase === 'on');
load([...all, day(t1), day(t2)], t2 + H); let v = see(s, t2 + H); ok('won', v.card.phase === 'won', v.card); s = v.state;
ok('goals never move', see(s, t2 + H).card.goals.map(g => g.text).join() === before.goals.map(g => g.text).join());
ok('cannot accept over a win', JSON.parse(act(s, 'accept', '', t2 + H)).active.won > 0); s = act(s, 'collect', '', t2 + H); v = see(s, t2 + H); ok('collected once', v.done === 1 && v.card.number === 2 && v.card.phase === 'offer', v); ok('collect twice does nothing', act(s, 'collect', '', t2 + H) === s);
/* Weights stay below the best set, records go just above. */
load(all); const three = see(JSON.stringify({ coach: 'charly', active: null, log: [{ coach: 'charly', ch: 0, t0: 1, t: 2 }] })); print(three.card.goals.map(g => g.text).join(' / ')); const G = ch => JSON.parse(act(JSON.stringify({ coach: 'charly', active: null, log: Array(ch).fill({ coach: 'charly', ch: 0, t0: 1, t: 2 }) }), 'accept')).active.goals;
const est = { push: 96, pull: 70 * (1 + 8 / 30), overhead: 45 * (1 + 8 / 30), squat: 100 * 35 / 30, hinge: 130 * 35 / 30 };
ok('work sets are 70 to 88 per cent', [1, 2, 4].every(c => G(c).filter(g => g.k === 'lift').every(g => { const p = g.kg / est[g.key]; return p > .7 && p < .88; })), G(1)); ok('record is a real step up, not a leap', G(5).filter(g => g.k === 'lift').every(g => { const p = g.kg * 35 / 30 / est[g.key]; return p > 1 && p < 1.09; }), G(5));
const sess = JSON.parse(Bridge.questSession(act(JSON.stringify({ coach: 'travis', active: null, log: [{ coach: 'travis', ch: 0, t0: 1, t: 2 }] }), 'accept'), NOW)); print(JSON.stringify(sess.ex.map(e => [e.title, e.sets.map(x => x.a + 'x' + x.b + (x.type === 'warmup' ? 'w' : '')).join(' ')])));
ok('leg workout: squat, hinge and one more, warm-ups first', sess.ex.length >= 3 && sess.ex[0].sets[0].type === 'warmup');
const cardio = JSON.parse(Bridge.questSession(act(act('', 'hire', 'goran'), 'accept'), NOW)); ok('cardio workout has minutes', cardio.ex.length === 1 && +cardio.ex[0].sets[0].a >= 15, cardio);
/* Time, food, changes of mind. */
s = act(act('', 'hire', 'charly'), 'accept'); ok('last day, then over', see(s, NOW + 7 * DAY).card.left === 'Último día' && see(s, NOW + 8 * DAY).card.phase === 'over', [see(s, NOW + 7 * DAY).card, see(s, NOW + 8 * DAY).card.phase]); ok('try again starts fresh', JSON.parse(act(s, 'accept', '', NOW + 9 * DAY)).active.t0 === NOW + 9 * DAY);
s = act(act('', 'hire', 'tray'), 'accept', '', NOW, food); ok('food mission moves with meals', see(s, NOW + 3 * DAY, food).card.goals[0].now >= 3, see(s, NOW + 3 * DAY, food).card);
s = act(s, 'hire', 'luz'); ok('changing trainer drops only the mission', JSON.parse(s).active === null && JSON.parse(s).coach === 'luz'); ok('broken state is a fresh start', see('{oops').card === null);
Bridge.quests(act(act('', 'hire', 'tony'), 'accept'), NOW, 'null'); ok('the trainer writes', JSON.parse(Bridge.inbox(NOW + 1000, 0, true, true)).some(m => m.from === 'tony')); ok('everyone has a name', JSON.parse(Bridge.people()).every(p => !/^c_|^ab_/.test(p.name + p.about)));
/* Rewards: earned by passing missions, never otherwise. */
for (const l of [0, 1]) { Lang.cur = l; load(all); const none = see('').prizes, logOf = (n, g) => J2({ coach: 'luz', active: null, log: KEYS.flatMap(k => Array.from({ length: n }, (_, i) => ({ coach: k, ch: i, t0: i, t: i + 1, gold: !!g }))) }); function J2(x) { return JSON.stringify(x); }
  ok('101 rewards, fifteen per trainer, none for free', none.length === 101 && KEYS.every(k => none.filter(p => p.coach === k).length === 15) && none.every(p => !p.got && !p.on) && new Set(none.map(p => p.id)).size === 101); ok('rewards read well', none.every(p => [p.name, p.what, p.from].every(x => x && !/[{}|]|undefined|pz_/.test(x))), none.filter(p => /[{}|]|undefined|pz_/.test(p.name + p.what + p.from))); ok('every exclusive item is a reward, no free one is', Object.keys(Face.PARTS).every(k => Array.from({ length: Face.PARTS[k] }, (_, i) => i).every(i => none.some(p => p.part === k && p.value === i) === Face.won(k, i))));
  ok('one mission each', see(logOf(1)).prizes.filter(p => p.got && p.coach).map(p => p.kind).join() === 'hat,hat,hat,hat,hat,hat' && see(logOf(1)).prizes.filter(p => p.got && !p.coach).map(p => p.id).join() === 'total2,total4'); ok('whole campaigns with gold: everything', see(logOf(6, true)).prizes.every(p => p.got)); ok('without gold, only mission rewards', see(logOf(6)).prizes.filter(p => p.got).length === 36 + 18 + 8); ok('gold pays one more', see(logOf(1, true)).prizes.filter(p => p.got && p.id.endsWith('g')).length === 6 && see(logOf(1)).card.extra === 'luz1g');
  { const again = JSON.stringify({ coach: 'luz', active: null, log: [...Array.from({ length: 6 }, (_, i) => ({ coach: 'luz', ch: i, t0: i, t: i + 1, gold: i > 0 })), { coach: 'luz', ch: 6, t0: 8, t: 9, gold: true }] }); ok('second season wins what was missed', see(again).prizes.filter(p => p.coach === 'luz').every(p => p.got) && see(again).card.extra === ''); }
  let q = act(logOf(2), 'wear', 'charly1'); ok('nickname on', see(q).kit === '{"nick":"charly"}' && Bridge.look(JSON.parse(see(q).kit)).nick.length > 3); q = act(q, 'wear', 'charly3'); ok('locked colours stay off', see(q).kit === '{"nick":"charly"}'); ok('off again', see(act(q, 'wear', 'charly1')).kit === '{}'); ok('briefing names its reward', see(logOf(2)).card.prize === 'luz2' && see(logOf(6)).card.prize === ''); ok('even missions pay two things', see(logOf(1)).card.also === 'luz1b' && see(logOf(2)).card.also === '' && see(logOf(6)).card.also === '' && see(logOf(1)).prizes.find(p => p.id === 'luz1b').part === 'bag'); }
let leaked = 0; for (let i = 0; i < 3000; i++) { const f = Face.random(); for (const k in f) if (Face.won(k, f[k])) leaked++; } ok('shuffle never hands out rewards', !leaked, leaked);
Lang.cur = 0;
const d = Demo.make(NOW, true); load(d.workouts); const dm = see(Bridge.questDemo(NOW)); print(JSON.stringify(dm.card)); ok('demo under way', dm.card && dm.done === 2); const ds = JSON.parse(Bridge.questSession(dm.state, NOW)), n = ds.ex.reduce((k, e) => k + e.sets.filter(x => x.type !== 'warmup').length, 0); ok('one workout is enough for the demo mission', n >= dm.card.goals[0].goal, [n, dm.card.goals[0].goal]);
/* Every trainer asks for their own thing. */
const MINE = { charly: ['base', 'lift', 'easy', 'days'], travis: ['legs', 'legdays', 'squat', 'hinge', 'lift'], goran: ['cardio', 'runs', 'long'], tray: ['log', 'prot', 'kcal'] };
for (const [name, log] of [['full', all], ['empty', []]]) { load(log); for (const k in MINE) { const G = Array.from({ length: 6 }, (_, i) => JSON.parse(act(JSON.stringify({ coach: k, active: null, log: Array.from({ length: i }, (_, j) => ({ coach: k, ch: j, t0: j, t: j + 1 })) }), 'accept', '', NOW, food)).active.goals); const n = G.flat().length, own = G.flat().filter(g => MINE[k].includes(g.k) && (k !== 'travis' || g.k !== 'lift' || /squat|hinge/.test(g.key))).length; print(k, own + ' of ' + n); ok(`${name}: ${k} sticks to their subject`, own / n >= .8 && G.every(m => MINE[k].includes(m[0].k)), G.map(m => m.map(g => g.k))); } }
print(bad ? bad + ' FAILED' : 'ALL PASSED');
