/* Gold medals: a set you tick that beats everything held for that exercise, as Hevy counts records.
   Bridge.medals(draft) gives { "exercise.set": [{ key, title, name, text, up }] } with the best kind first. */
(function () {
  'use strict';
  /* Share of the maximum that each number of reps stands for; the one-rep figures in the Hevy app follow this scale. */
  const SHARE = [100, 97, 94, 92, 89, 86, 83, 81, 78, 75, 73, 71, 70, 68, 67, 65, 64, 63, 61, 60, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50];
  const orm = (kg, reps) => kg && reps ? kg * 100 / SHARE[Math.min(SHARE.length, Math.max(1, Math.round(reps))) - 1] : 0;
  const top = (l, f) => l.reduce((m, s) => Math.max(m, f(s) || 0), 0), real = s => s.type !== 'warmup';
  function medals(json) {
    const d = JSON.parse(json), out = {}, K = Bridge.kit, lb = Bridge.tools().lb, unit = lb ? ' lb' : ' kg', fine = lb ? K.num : K.num2, seen = {};
    d.ex.forEach((e, i) => {
      if (/assist|asistid/i.test(e.title) || !e.sets.some(s => s.done)) return;
      const past = seen[e.title] || (seen[e.title] = Bridge.log().flatMap(w => (w.exercises || []).filter(x => x.title === e.title).flatMap(x => x.sets || [])).filter(real)); if (!past.length) return;
      const now = JSON.parse(Bridge.payload(JSON.stringify({ title: '', start: d.start, ex: [e] }), '', false, d.start)).keep.exercises[0].sets, at = e.sets.map((s, n) => s.done ? n : -1).filter(n => n >= 0), heavy = past.some(s => s.weight_kg > 0);
      const kinds = e.c ? [['time', s => s.duration_seconds, v => K.setText({ duration_seconds: v }, true, e.only)], ['far', s => s.distance_meters, v => K.num2(v / 1000) + ' km']]
        : heavy ? [['kg', s => s.reps ? s.weight_kg : 0, v => fine(K.shown(v)) + unit], ['vol', s => (s.weight_kg || 0) * (s.reps || 0), v => (lb ? Math.round(K.shown(v)).toLocaleString(Lang.cur ? 'en' : 'es') : K.num(K.shown(v))) + unit], ['orm', s => orm(s.weight_kg, s.reps), v => fine(K.shown(v)) + unit]]
        : [['reps', s => s.weight_kg ? 0 : s.reps, v => v + ' reps']];
      for (const [key, f, show] of kinds) {
        const old = top(past, f); if (!old) continue; let best = old;
        now.forEach((s, n) => { const v = real(s) ? f(s) || 0 : 0; if (v <= best * 1.0005) return; best = v; (out[i + '.' + at[n]] = out[i + '.' + at[n]] || []).push({ key, title: e.title, name: T('md_' + key), text: show(v), up: show(v - old) }); });
      }
      past.push(...now); // the same exercise again later in this workout starts from here
    });
    return JSON.stringify(out);
  }
  Bridge.kit.orm = orm; Object.assign(Bridge, { medals });
})();
