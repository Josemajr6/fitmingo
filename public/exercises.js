/* Finds an exercise in the library from the title Hevy sends, in English or Spanish, and names it in the language the person chose. */
(function () {
  'use strict';
  const MUSCLE = { chest: ['Pecho', 'Chest'], shoulders: ['Hombros', 'Shoulders'], traps: ['Trapecio', 'Traps'], upper_back: ['Espalda alta', 'Upper back'], lats: ['Dorsales', 'Lats'], lower_back: ['Lumbares', 'Lower back'], biceps: ['Bíceps', 'Biceps'], triceps: ['Tríceps', 'Triceps'], forearms: ['Antebrazo', 'Forearms'], quadriceps: ['Cuádriceps', 'Quads'], hamstrings: ['Femoral', 'Hamstrings'], glutes: ['Glúteo', 'Glutes'], abductors: ['Abductores', 'Abductors'], adductors: ['Aductores', 'Adductors'], calves: ['Gemelos', 'Calves'], abdominals: ['Abdominales', 'Abs'], cardio: ['Cardio', 'Cardio'], neck: ['Cuello', 'Neck'], full_body: ['Cuerpo entero', 'Full body'], other: ['Otros', 'Other'] };
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  /* Hevy's Spanish wording, where it differs from ours. */
  const SAME = [[/maquina smith|smith machine/g, 'smith'], [/multipower/g, 'smith'], [/cables cruzados/g, 'cruce poleas'], [/abdominal(es)? cortos? con cable/g, 'crunch polea'], [/iso-?lateral/g, 'isolateral'], [/t-bar/g, 't bar'], [/con peso/g, 'con lastre'], [/(pull|chin|push|sit|step)-?ups?\b/g, '$1 up'], [/\bcable\b/g, 'polea']];
  const SKIP = new Set('de del la el los las en con a al un una y the to with'.split(' '));
  const key = s => { let t = norm(s); for (const [a, b] of SAME) t = t.replace(a, b); return (t.match(/[a-z0-9]+/g) || []).filter(w => !SKIP.has(w)).map(w => w.replace(/([aeiou][lnrd])es$/, '$1').replace(/([^s]{2}[^s])s$/, '$1')).sort().join(' '); };
  /* The exact title first, then the same words in any order, then without the equipment if that leaves only one. */
  const exact = {}, index = {}, bare = {}, memo = {}, short = n => key(n.replace(/\([^)]*\)/g, ''));
  for (const r of Library.rows) for (const n of [r[0], r[1]]) { exact[norm(n)] = r; const k = key(n), b = short(n); if (!index[k]) index[k] = r; bare[b] = b in bare && bare[b] !== r ? null : r; }
  const find = title => title in memo ? memo[title] : memo[title] = exact[norm(title)] || index[key(title)] || bare[key(title)] || null;
  const name = title => { const r = find(title); return r ? r[1 - Lang.cur] : title || ''; };
  const muscle = (title, given) => { const r = find(title); return given && MUSCLE[given] && given !== 'other' ? given : r ? r[4] : Engine.isCardio(title) ? 'cardio' : 'other'; };
  const muscles = title => { const r = find(title); return r ? { main: r[6].length ? r[6] : [r[4]], help: r[7] } : { main: [muscle(title)], help: [] }; };
  const how = title => { const r = find(title); return r && r[2] ? Library.steps[r[2]][Lang.cur] : []; };
  /* What the demo can add to a workout. */
  const demo = () => Library.rows.map(r => ({ id: Demo.ids[r[0]] || 'demo-' + r[0].toLowerCase().replace(/\W+/g, '-'), title: r[0], primary_muscle_group: r[4], type: { weight: 'weight_reps', reps: 'reps_only', time: 'duration', cardio: 'distance_duration' }[r[5]] }));
  window.Exercises = { norm, find, name, muscle, muscles, muscleName: m => (MUSCLE[m] || MUSCLE.other)[Lang.cur], how, kind: title => (find(title) || [])[5] || '', demo, MUSCLE };
})();
