/* What Hevy keeps for its paying members is not given away here. */
let bad = 0; const ok = (n, c, x) => { print((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const D = 864e5, now = Date.now(), w = d => ({ id: 'w' + d, title: 'Torso', start_time: new Date(now - d * D).toISOString(), end_time: new Date(now - d * D + 36e5).toISOString(), exercises: [{ title: 'Bench Press (Barbell)', exercise_template_id: 'x', sets: [{ type: 'normal', weight_kg: d === 150 ? 100 : 60, reps: 8 }] }] });
ok('a free account stops at four', !Bridge.full(3, 'free') && Bridge.full(4, 'free') && Bridge.full(9, 'free')); ok('Hevy Pro has no limit', !Bridge.full(4, 'pro') && !Bridge.full(30, 'pro')); ok('Hevy decides when it has not told us', !Bridge.full(4, ''));
Bridge.load(JSON.stringify([w(1), w(30), w(100), w(150)]), JSON.stringify({ bw: 80, scale: 1, unit: 'kg', name: '', face: {} }));
const seen = () => [JSON.parse(Bridge.list(0, 99)).length, JSON.parse(Bridge.detail('Bench Press (Barbell)')).sessions.length, JSON.parse(Bridge.detail('Bench Press (Barbell)')).metrics[0].points.length];
Bridge.plan('free', false); ok('free: three months', seen().join() === '2,2,2', seen()); ok('the all-time record stays', /100/.test(JSON.parse(Bridge.detail('Bench Press (Barbell)')).records[0].value)); ok('an old workout still opens', JSON.parse(Bridge.workout('w150')) !== null);
Bridge.plan('pro', false); ok('Hevy Pro: everything we hold', seen().join() === '4,4,4', seen()); Bridge.plan('', false); ok('unknown: three months', seen()[0] === 2); Bridge.plan('', true); ok('the demo shows everything', seen()[0] === 4);
const mus = () => JSON.parse(Bridge.stats(Date.now(), 90)).muscles[0].text; Bridge.plan('free', false); ok('free: share, no set count', / %$/.test(mus()), mus()); Bridge.plan('pro', false); ok('Hevy Pro: sets per muscle', !/%/.test(mus()), mus());
const have = JSON.parse(Exercises.demo ? JSON.stringify(Exercises.demo()) : '[]').map(x => x.title); ok('the first ideas exist', JSON.parse(Bridge.starters()).every(t => have.includes(t)), JSON.parse(Bridge.starters()).filter(t => !have.includes(t)));
/* Hevy names past workouts in the language of the account, sometimes in two ways, and routines in English. The id is the same. */
const day = (d, title, id, kg) => ({ ...w(d), id: 'n' + d + id, exercises: [{ title, exercise_template_id: id, sets: [{ type: 'normal', weight_kg: kg, reps: 12 }] }] }), prof = JSON.stringify({ bw: 80, scale: 1, unit: 'kg', name: '', face: {} });
const past = [day(2, 'Curl predicador (máquina)', '1E9A6B8E', 35), day(9, 'Curl predicador máquina', '1E9A6B8E', 30), day(12, 'Vuelos Posteriores (Máquina)', 'D8281C62', 20), day(200, 'Aperturas (Máquina)', '78683336', 40)];
const plan1 = [{ id: 'r', title: 'Full', exercises: [{ title: 'Preacher Curl (Machine)', exercise_template_id: '1E9A6B8E', sets: [{ type: 'normal', weight_kg: 35, reps: 12 }] }] }];
const N = t => JSON.parse(Bridge.entitle(JSON.stringify(past), JSON.stringify(plan1), JSON.stringify(t)));
let got = N([]); ok('two ids still lack Hevy\'s own title', got.missing === 2, got.missing);
got = N([{ id: 'D8281C62', title: 'Rear Delt Reverse Fly (Machine)' }, { id: '78683336', title: 'Chest Fly (Machine)' }]); ok('all named', got.missing === 0, got.missing);
Bridge.plan('free', false); Bridge.load(JSON.stringify(got.workouts), prof); let dt = JSON.parse(Bridge.detail('Preacher Curl (Machine)')); ok('both ways of naming it are one exercise', dt.sessions.length === 2 && dt.records.length > 0, dt);
ok('years without it is not never', /3 meses|3 months/.test(JSON.parse(Bridge.detail('Chest Fly (Machine)')).none) && JSON.parse(Bridge.detail('Squat (Barbell)')).none === T('noHist'));
const dr = JSON.parse(Bridge.draft(JSON.stringify(plan1[0]))); dr.ex[0].sets[0] = { ...dr.ex[0].sets[0], a: '40', done: true, own: true }; ok('and beating it is a record', Object.keys(JSON.parse(Bridge.medals(JSON.stringify(dr)))).length === 1);
ok('a workout read again gets the same title', JSON.parse(Bridge.named(JSON.stringify(past[0]))).exercises[0].title === 'Preacher Curl (Machine)');
const uid = 'e887725c-9c4b-4c3e-9a73-3610b16e2d21'; ok('Hevy opens on the very workout', Bridge.place('workout', uid, 'ana') === 'https://hevy.com/workout/' + uid && Bridge.place('routine', uid, '') === 'https://hevy.com/routine/' + uid); ok('without its id, on the profile', Bridge.place('workout', 'local1', 'a b') === 'https://hevy.com/user/a%20b' && Bridge.place('workout', '', '') === 'https://hevy.com/profile');
print(bad ? bad + ' FAILED' : 'ALL PASSED');
