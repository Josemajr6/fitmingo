/* Fitmingo scoring engine. Pure functions: same workouts + same date = same result.
   Full method explained in README.md and inside the app. */
(function (root) {
  'use strict';
  const DAY = 86400000, LEVELS = 5, STEP = 100 / LEVELS;

  /* target: estimated 1RM, as a multiple of bodyweight, that is worth 100 points. */
  const PATTERNS = { squat: { target: 2.0 }, hinge: { target: 2.5 }, push: { target: 1.5 }, overhead: { target: 1.0 }, pull: { target: 1.5 } };
  /* Hevy sends titles in the user's language, sometimes mixed, so everything is matched without accents in English and Spanish. */
  const norm = title => String(title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const ISOLATION = /tricep|bicep|curl|\bfly\b|flye|flies|apertura|mariposa|crossover|pec deck|butterfly|vuelo|extension|raise|elevacion|crunch|abdominal|\bjm\b|frances|skull|ad+uc|abduc|face pull|pullover|upright|menton|shrug|encogimiento|wrist|muneca|rear delt|posterior|kickback|patada|\bdips?\b|fondos|straight arm|brazos? rectos?|push ?-?up|flexion/;
  const ERG = /rowing|row(ing)? \(machine\)|maquina de remo|remo \(maquina\)|remoergometro|ergometro/;
  const CARDIO = /running|\brun\b|treadmill|jogging|cycling|\bbike\b|bicicleta|\bbici\b|elliptical|eliptica|stair|escalera|escaladora|swim|natacion|walk|camina|hiking|senderismo|skipping|jump rope|comba|saltar (la )?cuerda|spinning|cardio|hiit|aerobic|\bski|skating|patinaje|correr|carrera|cinta de|climb mill|zumba|boxing|boxeo/;
  const NOT_CARDIO = /farmer|granjero|lunge|zancada|sled|trineo|yoke|plank|plancha|hang|crunch|abdominal/;
  const LEGS = /squat|sentadilla|\blegs?\b|pierna|deadlift|peso muerto|lunge|zancada|calf|calves|gemelo|pantorrilla|\bhips?\b|cadera|glute|gluteo|hamstring|femoral|isquio|quad|cuadriceps|step ?up|good morning|buenos dias|ad+uc|abduc|prensa/;
  const CORE = /plank|plancha|crunch|abdominal|sit ?-?up|(leg|knee|hip) raise|elevacion(es)? de (las )?(piernas?|rodillas?)|\babs?\b|russian|giro ruso|oblique|oblicuo|dead bug|hollow|rueda/;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const done = s => s.type !== 'warmup';
  const time = w => new Date(w.start_time).getTime();
  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  /* Epley, counting at most 12 reps: beyond that the formula flatters you. */
  const e1rm = (kg, reps) => { const r = Math.min(reps, 12); return r <= 1 ? kg : kg * (1 + r / 30); };
  const rowErg = title => ERG.test(norm(title));
  const isCardio = title => { const t = norm(title); return CARDIO.test(t) && !NOT_CARDIO.test(t); };

  /* Which movement a title is, and f: a rough factor to its barbell equivalent (approx = shown as such). */
  const known = new Map();
  function classify(title) {
    if (!known.has(title)) { if (known.size > 2000) known.clear(); known.set(title, sort(title)); }
    return known.get(title);
  }
  function sort(title) {
    const t = norm(title), has = re => re.test(t), out = (key, f, approx) => ({ key, f, approx });
    if (ISOLATION.test(t) || ERG.test(t) || isCardio(title)) return null;
    const dumb = has(/dumbbell|mancuerna|arnold/), smith = has(/smith/), machine = has(/machine|maquina|iso-?lateral/), cable = has(/cable|polea/), single = has(/single|one[ -](arm|leg)|un brazo|una pierna|unilateral/);
    const gear = d => dumb ? d : smith ? 0.9 : machine || cable ? 0.8 : 1, approx = dumb || smith || machine || cable;
    if (has(/squat|sentadilla|leg press|press (de |con )?piernas?|prensa/)) {
      if (single || dumb || has(/goblet|split|bulgar|pistol|sissy|jump|salto|overhead/)) return null;
      return has(/leg press|piernas|pierna|prensa/) ? out('squat', 0.4, true) : has(/hack|belt|cinturon|pendul/) || (machine && !smith) ? out('squat', 0.7, true) : smith ? out('squat', 0.9, true) : out('squat', 1, false);
    }
    if (has(/hip thrust|empuje de cadera/)) return single ? null : out('hinge', 0.7, true);
    if (has(/deadlift|peso muerto/)) { if (single) return null; const rdl = has(/romanian|rumano|stiff|rigid/) ? 1.15 : 1; return out('hinge', rdl * gear(2), approx || rdl > 1); }
    if (has(/(shoulder|overhead|military|arnold|push) press|press (de |con )?(hombros?|militar|arnold|sobre la cabeza|por encima)/)) return single ? null : out('overhead', gear(2.1), approx);
    if (has(/(bench|chest|floor) press|press (de |en |con )?(la |el )?(banca|pecho|suelo)/)) return single ? null : out('push', gear(2.1), approx);
    if (has(/pull ?-?ups?\b|chin ?-?ups?\b|dominada/)) return single ? null : has(/assist|asistid/) ? out('pull', 'assist', false) : out('pull', 'body', false);
    if (has(/\brows?\b|\bremo\b/)) { if (single && !dumb) return null; return dumb ? out('pull', 2, true) : machine || cable || smith || has(/seated|sentado|chest|pecho|t.?bar|en t\b|bajo|low/) ? out('pull', 1, true) : has(/bent|barbell|barra|pendlay|inclinado/) ? out('pull', 1.15, false) : out('pull', 1, true); }
    if (has(/pull ?-?down|jalon/)) return single ? null : out('pull', 1, true);
    return null;
  }
  function loadOf(c, set, bw) {
    const w = set.weight_kg || 0;
    if (c.f === 'body') return bw + w;
    if (c.f === 'assist') return Math.max(0, bw - w);
    return w * c.f;
  }
  const level = score => Math.min(LEVELS, Math.floor(score / STEP + 1e-9) + 1);
  const ring = score => score >= 100 ? 1 : (level(score) === LEVELS ? (score - 80) / 20 : (score % STEP) / STEP);

  function strength(workouts, now, profile) {
    const best = {}, scale = profile.scale || 1;
    for (const w of workouts) {
      const t = time(w); if (t > now || t < now - 90 * DAY) continue;
      for (const ex of w.exercises || []) {
        const c = classify(ex.title || ''); if (!c) continue;
        for (const s of ex.sets || []) {
          if (!done(s) || !(s.reps > 0)) continue;
          const load = loadOf(c, s, profile.bw); if (!(load > 0)) continue;
          const max = e1rm(load, s.reps);
          if (!best[c.key] || max > best[c.key].max) best[c.key] = {
            key: c.key, max, title: ex.title, kg: s.weight_kg || 0, reps: s.reps, f: c.f, approx: c.approx, t,
            template: ex.exercise_template_id,
            points: clamp(max / (PATTERNS[c.key].target * profile.bw * scale) * 100, 0, 100) };
        }
      }
    }
    const lifts = Object.values(best).sort((a, b) => b.points - a.points);
    const score = lifts.slice(0, 3).reduce((n, l) => n + l.points, 0) / 3;
    return { score, lifts };
  }
  const fiveReps = (l, max, bw) => { const at5 = max / (1 + 5 / 30); return l.f === 'body' ? at5 - bw : l.f === 'assist' ? bw - at5 : at5 / l.f; };
  /* The lift that needs the smallest relative jump to reach the next level. */
  function nextStrength(st, profile) {
    const lv = level(st.score); if (lv >= LEVELS || !st.lifts.length) return null;
    if (st.lifts.length < 3) return { missing: Object.keys(PATTERNS).filter(k => !st.lifts.some(l => l.key === k)) };
    const missing = (lv * STEP - st.score) * 3, third = st.lifts[2] ? st.lifts[2].points : 0;
    let pick = null;
    for (const l of st.lifts) {
      const need = Math.max(l.points, third) + missing; if (need > 100) continue;
      const ratio = need / l.points, max = l.max * ratio;
      if (!pick || ratio < pick.ratio) pick = { lift: l, ratio, kg5: fiveReps(l, max, profile.bw) };
    }
    if (pick && pick.ratio <= 1.12) return pick;
    /* One lift alone would need a huge jump: spread it over the three that count. */
    const ratio = lv * STEP / st.score;
    return { ratio, plan: st.lifts.slice(0, 3).map(l => ({ lift: l, kg5: fiveReps(l, l.max * ratio, profile.bw) })) };
  }
  const cardioMinutes = w => (w.exercises || []).reduce((n, ex) => isCardio(ex.title || '') || rowErg(ex.title || '')
    ? n + (ex.sets || []).reduce((m, s) => m + (done(s) ? (s.duration_seconds || 0) / 60 : 0), 0) : n, 0);

  function cardio(workouts, now) {
    let total = 0, longest = 0;
    for (const w of workouts) {
      const t = time(w); if (t > now || t < now - 28 * DAY) continue;
      const m = cardioMinutes(w); total += m; longest = Math.max(longest, m);
    }
    const weekly = total / 4;
    return { score: Math.min(70, weekly / 150 * 70) + Math.min(30, longest / 60 * 30), weekly, longest };
  }
  function discipline(workouts, now) {
    const days = new Set();
    for (const w of workouts) { const t = time(w); if (t <= now && t >= now - 28 * DAY) days.add(dayKey(t)); }
    return { score: clamp(days.size / 16 * 100, 0, 100), days: days.size };
  }
  function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
  function weekStreak(workouts, now) {
    const weeks = new Set(workouts.filter(w => time(w) <= now).map(w => weekStart(time(w))));
    let cur = weekStart(now), n = 0;
    if (!weeks.has(cur)) cur = weekStart(cur - DAY);
    while (weeks.has(cur)) { n++; cur = weekStart(cur - DAY); }
    return n;
  }
  const hasLifting = w => (w.exercises || []).some(ex => !isCardio(ex.title || '') && !rowErg(ex.title || '') && (ex.sets || []).some(s => done(s) && s.reps > 0));
  function windowLeft(workouts, now, days, test) {
    let last = 0; for (const w of workouts) { const t = time(w); if (t <= now && t > last && test(w)) last = t; }
    return { last, left: last ? clamp(1 - (now - last) / (days * DAY), 0, 1) : 0, days };
  }
  function sets(workouts, from, to) {
    let legs = 0, upper = 0;
    for (const w of workouts) {
      const t = time(w); if (t > to || t < from) continue;
      for (const ex of w.exercises || []) {
        const title = norm(ex.title); if (isCardio(title) || rowErg(title) || CORE.test(title)) continue;
        const n = (ex.sets || []).filter(s => done(s) && s.reps > 0).length;
        if (LEGS.test(title)) legs += n; else upper += n;
      }
    }
    return { legs, upper };
  }
  function build(workouts, now) {
    const { legs, upper } = sets(workouts, now - 28 * DAY, now), total = legs + upper, share = total ? legs / total : 0;
    return { legs, upper, share, kind: total < 10 ? 'npc' : share < 0.2 ? 'flamingo' : share > 0.6 ? 'centaur' : 'statue' };
  }
  function analyze(workouts, now, profile) {
    const st = strength(workouts, now, profile), ca = cardio(workouts, now), di = discipline(workouts, now);
    const any = windowLeft(workouts, now, 4, () => true);
    const idle = any.last ? Math.floor((now - any.last) / DAY) : 99;
    const skip = idle >= 10 ? 5 : idle >= 7 ? 4 : idle >= 5 ? 3 : idle >= 4 ? 2 : idle >= 3 ? 1 : 0;
    let run = 0; const days = new Set(workouts.filter(w => time(w) <= now).map(w => dayKey(time(w))));
    for (let t = days.has(dayKey(now)) ? now : now - DAY; days.has(dayKey(t)); t -= DAY) run++;
    return {
      strength: { ...st, level: level(st.score), ring: ring(st.score), next: nextStrength(st, profile), window: windowLeft(workouts, now, 7, hasLifting) },
      cardio: { ...ca, level: level(ca.score), ring: ring(ca.score), window: windowLeft(workouts, now, 7, w => cardioMinutes(w) > 0) },
      discipline: { ...di, level: level(di.score), ring: ring(di.score), window: any, streak: weekStreak(workouts, now) },
      build: build(workouts, now), idle, skip, run,
      status: !any.last ? 'new' : run >= 6 ? 'cooked' : idle >= 7 ? 'rusty' : di.score >= 75 ? 'fire' : 'fit'
    };
  }
  /* Upper and leg sets per calendar week, oldest first. The last week is still running. */
  function weekly(workouts, now, weeks) {
    const out = []; let start = weekStart(now), end = now;
    for (let i = 0; i < (weeks || 12); i++) { out.unshift({ t: start, ...sets(workouts, start, end) }); end = start - 1; start = weekStart(start - DAY); }
    return out;
  }
  /* This week's missions. Targets come from the 28 days before Monday, so they never move during the week. */
  function missions(workouts, now) {
    const from = weekStart(now), before = from - 1, week = workouts.filter(w => time(w) >= from && time(w) <= now);
    const b = build(workouts, before), c = cardio(workouts, before), d = discipline(workouts, before), done = sets(workouts, from, now), list = [];
    if (b.kind === 'flamingo') list.push({ key: 'legs', goal: 8, now: done.legs, why: [b.upper, b.legs] });
    else if (b.kind === 'centaur') list.push({ key: 'upper', goal: 8, now: done.upper, why: [b.upper, b.legs] });
    const goal = clamp(Math.ceil(c.weekly * 1.15 / 5) * 5, 20, 150);
    list.push({ key: 'cardio', goal, now: Math.round(week.reduce((n, w) => n + cardioMinutes(w), 0)), why: [Math.round(c.weekly)] });
    list.push({ key: 'days', goal: clamp(Math.round(d.days / 4) + (d.days < 12 ? 1 : 0), 2, 4), now: new Set(week.map(w => dayKey(time(w)))).size, why: [d.days] });
    return list.map(m => ({ ...m, done: m.now >= m.goal }));
  }
  /* 12 weekly snapshots, oldest first. Each one only sees the workouts that existed back then. */
  function history(workouts, now, profile, weeks) {
    const out = [];
    for (let i = (weeks || 12) - 1; i >= 0; i--) {
      const t = now - i * 7 * DAY;
      out.push({ t, strength: strength(workouts, t, profile).score, cardio: cardio(workouts, t).score, discipline: discipline(workouts, t).score });
    }
    return out;
  }
  root.Engine = { load: loadOf, sets, DAY, LEVELS, STEP, PATTERNS, analyze, missions, weekly, weekStart, history, classify, e1rm, level, ring, isCardio, rowErg, cardioMinutes };
})(typeof window !== 'undefined' ? window : globalThis);
