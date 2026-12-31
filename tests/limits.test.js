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
print(bad ? bad + ' FAILED' : 'ALL PASSED');
