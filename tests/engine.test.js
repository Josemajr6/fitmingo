/* Run on a Mac with no installs:
   /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc public/engine.js public/demo.js tests/engine.test.js */
const E = globalThis.Engine, NOW = new Date(2026, 11, 30, 18).getTime(), P = { bw: 80, scale: 1 };
let failed = 0;
const ok = (name, cond, got) => { if (!cond) { failed++; print('FAIL ' + name + ' -> ' + JSON.stringify(got)); } else print('ok   ' + name); };
const W = (daysAgo, title, sets) => ({ start_time: new Date(NOW - daysAgo * E.DAY).toISOString(), exercises: [{ title, sets }] });
const near = (a, b) => Math.abs(a - b) < 0.01;

ok('empty account', E.analyze([], NOW, P).strength.score === 0 && E.analyze([], NOW, P).status === 'new');
ok('epley', near(E.e1rm(100, 1), 100) && near(E.e1rm(90, 10), 120) && E.e1rm(50, 30) === E.e1rm(50, 12));
let a = E.analyze([W(1, 'Bench Press (Barbell)', [{ type: 'normal', weight_kg: 120, reps: 1 }])], NOW, P);
ok('one full lift is a third of the score', near(a.strength.score, 100 / 3), a.strength.score);
a = E.analyze([W(1, 'Bench Press (Barbell)', [{ type: 'warmup', weight_kg: 120, reps: 1 }])], NOW, P);
ok('warmups ignored', a.strength.score === 0);
a = E.analyze([W(91, 'Squat (Barbell)', [{ type: 'normal', weight_kg: 160, reps: 1 }])], NOW, P);
ok('lifts expire after 90 days', a.strength.score === 0);
a = E.analyze([W(-1, 'Squat (Barbell)', [{ type: 'normal', weight_kg: 160, reps: 1 }])], NOW, P);
ok('future workouts ignored', a.strength.score === 0);
const cls = { 'Squat (Barbell)': 'squat', 'Deadlift (Barbell)': 'hinge', 'Romanian Deadlift (Dumbbell)': 'hinge', 'Bench Press (Dumbbell)': 'push', 'Overhead Press (Barbell)': 'overhead', 'Pull Up': 'pull', 'Pull Up (Assisted)': 'pull', 'Lat Pulldown (Cable)': 'pull', 'Bent Over Row (Barbell)': 'pull', 'Leg Press (Machine)': 'squat' };
for (const t in cls) ok('classify ' + t, (E.classify(t) || {}).key === cls[t], E.classify(t));
for (const t of ['Rowing Machine', 'Bicep Curl (Barbell)', 'Triceps Pushdown', 'Single Leg Press (Machine)', 'Upright Row (Barbell)', 'Bulgarian Split Squat', 'Leg Extension (Machine)', 'Push Up'])
  ok('not scored: ' + t, !E.classify(t) || t === 'Single Leg Press (Machine)', E.classify(t));
// Real titles as Hevy sends them to a Spanish account: [movement, factor], or null when it must not score.
const es = { 'Press de Banca (Barra)': ['push', 1], 'Press de Banca Inclinado (Máquina Smith)': ['push', 0.9], 'Press de Banca Inclinado (Mancuerna)': ['push', 2.1], 'Press de Banca en Declive (Máquina)': ['push', 0.8], 'Press de Pecho Inclinado (Máquina)': ['push', 0.8], 'Press en el Suelo (Mancuerna)': ['push', 2.1], 'Incline Bench Press (Smith Machine)': ['push', 0.9],
  'Press de Hombros Sentado (Máquina)': ['overhead', 0.8], 'Press de Hombros (Mancuerna)': ['overhead', 2.1], 'Seated Shoulder Press (Machine)': ['overhead', 0.8],
  'Sentadilla Hack (Máquina)': ['squat', 0.7], 'Hack Squat (Machine)': ['squat', 0.7], 'Sentadilla (Máquina Smith)': ['squat', 0.9], 'Sentadilla (Barra)': ['squat', 1], 'Press de Piernas': ['squat', 0.4], 'Leg Press (Machine)': ['squat', 0.4],
  'Peso Muerto (Barra)': ['hinge', 1], 'Peso Muerto Rumano (Barra)': ['hinge', 1.15],
  'Jalón al Pecho (Cable)': ['pull', 1], 'Jalón al Pecho - Agarre Cerrado (Cable)': ['pull', 1], 'Remo Sentado con Agarre en V (Cable)': ['pull', 1], 'Remo en T con Apoyo de Pecho': ['pull', 1], 'Remo Iso-Lateral': ['pull', 1], 'Remo Bajo Iso-Lateral': ['pull', 1], 'Remo con Mancuerna': ['pull', 2], 'Dumbbell Row': ['pull', 2], 'Chest Supported T Bar Row': ['pull', 1], 'Dominada': ['pull', 'body'] };
for (const x in es) { const c = E.classify(x) || {}; ok('title: ' + x, c.key === es[x][0] && c.f === es[x][1], c); }
for (const x of ['Jalón de tríceps con cuerda', 'Extensión de tríceps en polea', 'Mariposa (Pec Deck)', 'Press JM (Barra)', 'JM Press (Barbell)', 'Press Francés (Mancuerna)', 'Curl predicador (máquina)', 'Curl de Piernas Acostado (Máquina)', 'Extensión de Pierna', 'Vuelos Posteriores (Máquina)', 'Elevación Lateral (Mancuerna)', 'Máquina para Fondos Sentado', 'Flexiones', 'Abdominal Corto en Banco Inclinado', 'Triceps Pressdown', 'Seated Dip Machine', 'Single Arm Cable Row', 'Bicicleta', 'Reverse Fly Single Arm (Cable)'])
  ok('title not scored: ' + x, !E.classify(x), E.classify(x));
ok('Spanish cardio', E.isCardio('Bicicleta') && E.isCardio('Cinta de correr') && !E.isCardio('Jalón de tríceps con cuerda') && !E.isCardio('Remo Iso-Lateral'));
const three = x => W(1, x, Array(3).fill({ type: 'normal', weight_kg: 20, reps: 10 }));
a = E.analyze(['Extensión de Pierna', 'Aducción de Cadera (Máquina)', 'Elevación de Gemelos Sentado', 'Press de Piernas', 'Curl Martillo (Mancuerna)', 'Abdominal Corto con Cable'].map(three), NOW, P).build;
ok('Spanish legs, upper and core split', a.legs === 12 && a.upper === 3, a);
ok('single leg press is not a squat at face value', (E.classify('Single Leg Press (Machine)') || { f: 0 }).f <= 0.4);
ok('cardio detection', E.isCardio('Treadmill') && E.isCardio('Running') && !E.isCardio('Seated Cable Row') && !E.isCardio('Farmers Walk') && !E.isCardio('Bent Over Row (Barbell)') && !E.isCardio('Crunch'));
a = E.analyze([1, 3, 8, 10, 15, 17, 22, 24].map(d => W(d, 'Running', [{ type: 'normal', duration_seconds: 4500 }])), NOW, P);
ok('150 min/week + long session = 100 cardio', near(a.cardio.score, 100) && a.cardio.level === 5, a.cardio);
ok('levels', E.level(0) === 1 && E.level(19.9) === 1 && E.level(20) === 2 && E.level(80) === 5 && E.level(100) === 5);
const L = (k, kg, r) => W(2, { s: 'Squat (Barbell)', b: 'Bench Press (Barbell)', d: 'Deadlift (Barbell)' }[k], [{ type: 'normal', weight_kg: kg, reps: r || 5 }]);
const close = [L('s', 78), L('b', 62.5), L('d', 105)], n1 = E.analyze(close, NOW, P).strength;
ok('single-lift advice levels you up', n1.next.lift && E.analyze(close.concat(W(0, n1.next.lift.title, [{ type: 'normal', weight_kg: n1.next.kg5 + 0.01, reps: 5 }])), NOW, P).strength.level === n1.level + 1, n1);
const base = [L('s', 80), L('b', 60), L('d', 80)]; a = E.analyze(base, NOW, P); const pl = a.strength.next;
ok('three-lift plan levels you up', pl.plan && E.analyze(pl.plan.map(x => W(0, x.lift.title, [{ type: 'normal', weight_kg: x.kg5 + 0.01, reps: 5 }])), NOW, P).strength.level === a.strength.level + 1, a.strength);
ok('missing movements are named', E.analyze([L('s', 80)], NOW, P).strength.next.missing.length === 4);
ok('adding an easy lift never lowers the score', E.analyze(base.concat(W(0, 'Overhead Press (Barbell)', [{ type: 'normal', weight_kg: 10, reps: 5 }])), NOW, P).strength.score >= a.strength.score);
ok('flamingo build', E.analyze([W(1, 'Bicep Curl (Dumbbell)', Array(12).fill({ type: 'normal', weight_kg: 10, reps: 10 }))], NOW, P).build.kind === 'flamingo');
{ // Wednesday 30 Dec: the week started on Monday 28
  const up = d => W(d, 'Bench Press (Barbell)', Array(5).fill({ type: 'normal', weight_kg: 60, reps: 8 })), old = [4, 6, 9, 12, 16].map(up);
  const m0 = E.missions(old, NOW), m1 = E.missions(old.concat(W(1, 'Leg Press (Machine)', Array(8).fill({ type: 'normal', weight_kg: 90, reps: 10 })), W(0, 'Cycling', [{ type: 'normal', duration_seconds: 1500 }])), NOW);
  ok('missions start at zero', m0.map(x => x.key).join() === 'legs,cardio,days' && m0.every(x => x.now === 0 && !x.done), m0);
  ok('missions complete without moving targets', m1[0].done && m1[1].done && m1.every((x, i) => x.goal === m0[i].goal), m1);
  const wk = E.weekly(old.concat(up(1)), NOW); ok('weekly split', wk.length === 12 && wk[11].upper === 5 && wk[10].upper === 15 && wk.reduce((n, x) => n + x.upper, 0) === 30, wk);
}
ok('skip meter', E.analyze([base[0]], NOW + 9 * E.DAY, P).skip === 5);
const demo = Demo.make(NOW), d = E.analyze(demo.workouts, NOW, P), h = E.history(demo.workouts, NOW, P);
ok('history ends at today', near(h[11].strength, d.strength.score) && h.length === 12);
print('demo: ' + JSON.stringify({ s: d.strength.score, c: d.cardio.score, d: d.discipline.score, b: d.build, st: d.status, w: d.strength.window.left }));
print(failed ? failed + ' FAILED' : 'ALL PASSED');
