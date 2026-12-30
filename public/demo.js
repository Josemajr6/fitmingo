/* Made-up lifter, so anyone can try the app without a Hevy account. Always labelled DEMO in the UI. */
(function (root) {
  'use strict';
  const T = { bench: ['Bench Press (Barbell)', 'demo-bench', 120], ohp: ['Overhead Press (Barbell)', 'demo-ohp', 120], fly: ['Cable Fly Crossovers', 'demo-fly', 60], tri: ['Triceps Pushdown', 'demo-tri', 60], row: ['Bent Over Row (Barbell)', 'demo-row', 120], lat: ['Lat Pulldown (Cable)', 'demo-lat', 90], curl: ['Bicep Curl (Dumbbell)', 'demo-curl', 60], squat: ['Squat (Barbell)', 'demo-squat', 180], calf: ['Seated Calf Raise', 'demo-calf', 60], run: ['Treadmill', 'demo-run', 0] };
  const S = (kg, reps, n) => Array.from({ length: n }, (_, index) => ({ index, type: 'normal', weight_kg: kg, reps, distance_meters: null, duration_seconds: null, rpe: null }));
  const R = (min, km) => [{ index: 0, type: 'normal', weight_kg: null, reps: null, distance_meters: km * 1000, duration_seconds: min * 60, rpe: null }];
  const ex = (k, sets) => ({ title: T[k][0], exercise_template_id: T[k][1], rest_seconds: T[k][2], superset_id: null, sets });
  const r = v => Math.round(v / 2.5) * 2.5;
  function day(kind, p) {
    if (kind === 'push') return [ex('bench', S(r(46 + 20 * p), 6, 4)), ex('ohp', S(r(28 + 9 * p), 6, 3)), ex('fly', S(15, 12, 3)), ex('tri', S(r(22 + 8 * p), 12, 3))];
    if (kind === 'pull') return [ex('row', S(r(42 + 18 * p), 8, 4)), ex('lat', S(r(42 + 14 * p), 10, 3)), ex('curl', S(12 + Math.round(4 * p), 10, 4))];
    if (kind === 'legs') return [ex('squat', S(r(50 + 24 * p), 5, 2)), ex('calf', S(40, 15, 1))];
    return [ex('run', R(18 + Math.round(16 * p), 3 + 2.4 * p))];
  }
  function make(now, es) {
    const names = es ? { push: 'Empuje', pull: 'Tirón', legs: 'Pierna (si hay tiempo)', run: 'Cardio en el paseo' } : { push: 'Push day', pull: 'Pull day', legs: 'Leg day (if there is time)', run: 'Boardwalk cardio' };
    const workouts = [], plan = [[1, 'push'], [2, 'run'], [3, 'pull'], [5, 'push'], [6, 'pull']];
    for (let w = 0; w < 25; w++) for (const [d, kind] of plan) {
      if (w > 9 && (w * 3 + d) % 4 === 0) continue;
      const kinds = w % 2 === 1 && d === 5 ? 'legs' : kind, ago = w * 7 + d, p = Math.max(0, 1 - ago / 170);
      const s = new Date(now - ago * 86400000); s.setHours(19, 5, 0, 0);
      workouts.push({ id: 'demo-' + w + '-' + d, title: names[kinds], start_time: s.toISOString(), end_time: new Date(s.getTime() + 62 * 60000).toISOString(), exercises: day(kinds, p) });
    }
    workouts.sort((a, b) => b.start_time < a.start_time ? -1 : 1);
    return { workouts, routines: ['push', 'pull', 'legs', 'run'].map(k => ({ id: 'demo-' + k, title: names[k], exercises: day(k, 1) })) };
  }
  root.Demo = { make, ids: Object.fromEntries(Object.values(T).map(t => [t[0], t[1]])) };
})(typeof window !== 'undefined' ? window : globalThis);
