/* Runs after the shared web scripts, inside JavaScriptCore. Turns them into plain data for the native screens,
   so scores, wording and drawings are the same everywhere. */
var Bridge = (function () {
  'use strict';
  const KEYS = ['strength', 'cardio', 'discipline'], LB = 2.2046226218, COACH = { skin: 3, hair: 0, beard: 5, glasses: 1, top: 1, bg: 2 };
  let P = { bw: 75, scale: 1, unit: 'kg', name: '', face: {} }, W = [], A = null, H = [], M = [], X = [];
  const J = JSON.stringify, lb = () => P.unit === 'lb', shown = kg => lb() ? kg * LB : kg, comma = s => Lang.cur ? s : s.replace('.', ',');
  const num = v => comma(String(Math.round(v * 10) / 10)), num2 = v => comma(String(Math.round(v * 100) / 100)), kgText = kg => num(shown(kg)) + ' ' + P.unit;
  const parse = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; };
  const plate = (kg, step) => { const s = lb() ? step * 2 : step; return Math.ceil(shown(kg) / s - .001) * s / (lb() ? LB : 1); };
  const day = t => { const d = new Date(t), m = Lang.cur ? 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec' : 'ene feb mar abr may jun jul ago sept oct nov dic'; return d.getDate() + ' ' + m.split(' ')[d.getMonth()]; };
  const weeks = n => n === 1 ? T('week1') : n >= 24 ? T('weeksMax') : T('weeks', { n });
  /* The workout window lasts the whole day, midnight to midnight. Training closes it until the next one. Rest days stay shut.
     hello is when the phone says it is open: the time the person usually trains, nine in the morning until they choose. */
  const hello = () => (P.hour == null ? 540 : P.hour) / 60, HOUR = 36e5, at = (now, n, h) => { const d = new Date(now); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 0, Math.round(h * 60)); }, off = (now, n) => (P.rest || []).includes(new Date(at(now, n, 12)).getDay());
  const trained = (t, now) => !!t && new Date(t).toDateString() === new Date(now).toDateString();
  function windowAt(k, now) {
    const state = trained(A[k].window.last, now) ? 'done' : off(now, 0) ? 'rest' : 'open', shut = at(now, 1, 0); let n = 1; while (n < 8 && off(now, n)) n++;
    const next = n > 7 ? T('w_never') : n === 1 ? T('w_tom') : T('w_day', { d: T('days7').split('|')[new Date(at(now, n, 12)).getDay()] }), left = state === 'open' ? (shut - now) / (shut - at(now, 0, 0)) : 0, hours = shut - now < HOUR ? 0 : Math.round((shut - now) / HOUR);
    const short = state === 'done' ? T('w_done') : state === 'rest' ? T('w_off') : hours > 1 ? T('w_h', { n: hours }) : T(hours ? 'w_h1' : 'w_h0');
    return J({ state, left, short, text: state === 'done' ? T('rested') : state === 'rest' ? short + '.\n' + next + '.' : short });
  }
  /* When to say that it opens and that it has run out, for the next seven days. busy: a workout is under way. */
  function windowPlan(now, busy) {
    const out = [], today = busy || A && trained(A.discipline.window.last, now); if (!A) return '[]';
    for (let n = 0; n < 7; n++) { if (off(now, n) || !n && today) continue; for (const [kind, h] of [['open', hello()], ['gone', 24]]) if (at(now, n, h) > now) out.push({ id: `w_${kind}${n}`, kind, at: at(now, n, h), text: T('w_' + kind) }); }
    return J(out);
  }
  /* Yesterday's window ran out without a workout. */
  const missed = now => !!A && !off(now, -1) && !W.some(w => trained(w.start_time, at(now, -1, 12)));
  /* The three hours after that time, for the web, which can only tell while it is open. */
  const calls = now => now >= at(now, 0, hello()) && now < at(now, 0, hello() + 3);
  const restNote = () => T('restDaysT');
  const setText = l => l.f === 'body' ? (l.kg ? '+' + kgText(l.kg) : 'BW') + ' × ' + l.reps : (l.f === 'assist' ? '-' : '') + kgText(l.kg) + ' × ' + l.reps;
  const target = (l, kg) => l.f === 'body' ? (kg <= 0 ? T('bwOnly') : '+' + kgText(plate(kg, 2.5))) : l.f === 'assist' ? (kg <= 0 ? T('bwOnly') : T('assist', { kg: kgText(kg) })) : kgText(plate(kg, l.f >= 2 ? 1 : 2.5));

  function next(k) {
    const s = A[k], only = text => ({ text, plan: [] }); if (s.level >= Engine.LEVELS) return only(T('topLv')); const goal = s.level * Engine.STEP;
    if (k === 'cardio') return only(T('nx_c', { n: Math.max(5, Math.ceil((goal - s.score) / 70 * 600 / 5) * 5) }));
    if (k === 'discipline') return only(T('nx_d', { n: Math.max(1, Math.ceil(goal / 100 * 16) - s.days) }));
    const n = s.next; if (!n) return only(T('nx_none')); if (n.missing) return only(T('nx_miss', { l: n.missing.map(x => T('p_' + x).toLowerCase()).join(', ') }));
    if (n.plan) return { text: T('nx_plan', { p: Math.ceil((n.ratio - 1) * 100) }), plan: n.plan.map(x => ({ title: Exercises.name(x.lift.title), value: target(x.lift, x.kg5) + ' × 5' })) };
    const l = n.lift, step = l.f >= 2 ? 1 : 2.5, far = n.ratio > 1.050;
    return only(T('nx_s', { ex: Exercises.name(l.title), kg: target(l, n.kg5), best: setText(l) }) + (far && typeof l.f === 'number' ? ' ' + T('nx_far', { kg: `${kgText(plate(l.kg + step, step))} × ${l.reps}` }) : far ? '' : ' ' + T('nx_near')));
  }
  function facts(k) {
    const s = A[k], f = (title, value, sub, off) => ({ title, value: String(value), sub: sub || '', off: !!off });
    return k === 'strength' ? s.lifts.map((l, i) => f(T('p_' + l.key), Math.round(l.points), `${Exercises.name(l.title)}, ${setText(l)}${l.approx ? ` (${T('approx')})` : ''}${i > 2 ? '. ' + T('notTop') : ''}`, i > 2))
      : k === 'cardio' ? [f(T('c_week'), T('min', { n: Math.round(s.weekly) })), f(T('c_long'), T('min', { n: Math.round(s.longest) }))] : [f(T('d_days'), s.days), f(T('streak'), weeks(s.streak))];
  }
  /* Sets in 28 days. Ten a week for legs and twenty for the upper body is a lot. */
  const much = (n, k) => T(n >= 40 * k ? 'a_hi' : n >= 16 * k ? 'a_mid' : 'a_low');
  const stat = k => ({ key: k, name: T(k), last: A[k].window.last || null, score: A[k].score, level: A[k].level, levelText: T('level', { n: A[k].level, m: Engine.LEVELS }), points: T('points', { n: Math.round(A[k].score) }), ring: A[k].ring,
    nextTitle: A[k].level < Engine.LEVELS ? T('nextLv', { n: A[k].level + 1 }) : T('level', { n: A[k].level, m: Engine.LEVELS }), next: next(k), facts: facts(k), how: T('how_' + k[0]), trend: H.map(h => ({ label: day(h.t), value: h[k] })) });
  function days() { const on = new Set(W.map(w => new Date(w.start_time).toDateString())), d = new Date(); return Array.from({ length: 28 }, (_, i) => on.has(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 27 + i).toDateString())); }

  function load(workouts, profile) {
    P = JSON.parse(profile); W = JSON.parse(workouts); W.sort((a, b) => new Date(b.start_time) - new Date(a.start_time)); const now = Date.now(), p = { bw: P.bw, scale: P.scale };
    A = Engine.analyze(W, now, p); H = Engine.history(W, now, p); M = Engine.missions(W, now); X = Engine.weekly(W, now); const b = A.build;
    return J({ status: A.status, statusText: T('st_' + A.status), coach: coachLines(A)[0], stats: KEYS.map(stat), streak: W.length ? weeks(A.discipline.streak) : T('streakNew'), skip: W.length ? A.skip : 0, skipText: T(W.length ? 'skip' + A.skip : 'skipNew'), // nobody is late on their first day
     
      missions: M.map(m => ({ key: m.key, title: T('m_' + m.key, { n: m.goal }), why: T('mw_' + m.key, { a: m.why[0], b: m.why[1] }), now: m.now, goal: m.goal, done: m.done })),
      build: { kind: b.kind, title: T(W.length ? 'b_' + b.kind : 'b_new'), text: T(W.length ? 'bd_' + b.kind : 'bd_new'), split: T('split', { u: b.upper, l: b.legs }), rows: [`${T('upper')} - ${much(b.upper, 2)}`, `${T('legs')} - ${much(b.legs, 1)}`] }, weeks: X.map(w => ({ label: day(w.t), upper: w.upper, legs: w.legs })), days: days() });
  }

  /* ---------- one name per exercise ----------
     Hevy sends past workouts with titles in the language of the account, and not always the same one, while routines and
     its exercise list are in English. The id never changes, so every exercise takes the title that goes with its id.
     Without this the same exercise counts as two: no history, no records and no medals. */
  let NAME = {};
  function learn(lists) { for (const l of lists) for (const x of l || []) { const id = x.exercise_template_id || x.id; if (id && x.title) NAME[id] = x.title; } }
  const rename = w => { for (const e of w.exercises || []) { const id = e.exercise_template_id; if (id && NAME[id]) e.title = NAME[id]; } return w; };
  /* all: every workout, newest first. templates: Hevy's exercises, as id and title. Returns the workouts, and the ids nobody has named yet. */
  function entitle(all, routines, templates) {
    const list = JSON.parse(all); NAME = {}; for (let i = list.length - 1; i >= 0; i--) learn([list[i].exercises]);
    const seen = new Set(Object.keys(NAME)), known = new Set(); for (const l of [...JSON.parse(routines).map(r => r.exercises), JSON.parse(templates || '[]')]) { learn([l]); for (const x of l || []) known.add(x.exercise_template_id || x.id); }
    return J({ workouts: list.map(rename), missing: [...seen].filter(id => !known.has(id)).length });
  }
  const named = json => J(rename(JSON.parse(json)));

  /* ---------- training ---------- */
  const cardioEx = e => e.sets.some(s => s.duration_seconds != null || s.distance_meters != null) || Engine.isCardio(e.title || '') || Engine.rowErg(e.title || '');
  const timed = e => cardioEx(e) || !e.sets.some(s => s.reps || s.weight_kg) && /time|cardio/.test(Exercises.kind(e.title));
  const lastSets = id => { for (const w of W) for (const e of w.exercises) if (e.exercise_template_id === id) return e.sets.filter(s => s.type !== 'warmup'); return []; };
  const str = v => v == null ? '' : String(v);
  /* only: 'b' when just reps are logged, 'a' when just time is, in seconds. Everything else has two fields. */
  const only = (title, c, sets, type) => c ? (Exercises.kind(title) === 'time' || type === 'duration') && !sets.some(s => s.distance_meters) ? 'a' : null : (type ? /^(reps_only|bodyweight_reps)$/.test(type) : Exercises.kind(title) === 'reps') && !sets.some(s => s.weight_kg) ? 'b' : null;
  const per = o => o === 'a' ? 1 : 60;
  const cell = (s, c, o) => c ? { a: s.duration_seconds ? num2(s.duration_seconds / per(o)) : '', b: s.distance_meters ? num2(s.distance_meters / 1000) : '' } : { a: s.weight_kg != null ? num2(shown(s.weight_kg)) : '', b: s.reps ? str(s.reps) : s.rep_range && s.rep_range.start ? s.rep_range.start + (s.rep_range.end && s.rep_range.end !== s.rep_range.start ? '-' + s.rep_range.end : '') : '' };
  const before = (p, c, o) => !p ? '' : c ? `${num((p.duration_seconds || 0) / per(o))} ${o === 'a' ? 's' : 'min'}` : `${p.weight_kg != null ? num(shown(p.weight_kg)) + ' × ' : ''}${p.reps || 0}`;
  const base = e => ({ title: e.title || '', id: str(e.exercise_template_id), sup: e.superset_id == null ? null : e.superset_id, rest: e.rest_seconds || 0, note: e.notes || '', pinned: (e.pinned_notes || []).map(n => n.content || '').filter(Boolean) });
  /* A workout about to start: numbers come from the last time, or from the routine. */
  function draft(routine) {
    const r = JSON.parse(routine);
    return J({ title: r.title || '', start: Date.now(), ex: r.exercises.map(e => { const c = timed(e), prev = lastSets(e.exercise_template_id), o = only(e.title, c, e.sets.concat(prev)); let n = 0;
      return { ...base(e), c, only: o, sets: (e.sets.length ? e.sets : [{}]).map(s => { const p = s.type === 'warmup' ? null : prev[n++], v = cell(p || s, c, o); return { type: s.type || 'normal', prev: before(p, c, o), a: v.a, b: /-/.test(v.b) ? '' : v.b, done: false }; }) }; }) });
  }
  /* A routine being edited: its own numbers. raw keeps everything we do not show, so saving never loses it. */
  function routineEdit(routine) {
    const r = routine ? JSON.parse(routine) : { title: '', exercises: [] };
    return J({ title: r.title || '', start: 0, raw: routine || null, ex: r.exercises.map(e => { const c = timed(e), o = only(e.title, c, e.sets); return { ...base(e), c, only: o, raw: J({ notes: e.notes, pinned_notes: e.pinned_notes }), sets: e.sets.map(s => ({ type: s.type || 'normal', prev: '', ...cell(s, c, o), done: false, raw: J(s) })) }; }) });
  }
  function added(id, title, type) {
    const prev = lastSets(id), c = type ? /duration/.test(type) : timed({ title, sets: prev }), o = only(title, c, prev, type), sets = prev.length ? prev : c ? [{}] : [{}, {}, {}];
    return J({ title, id, sup: null, rest: c ? 0 : 90, c, only: o, note: '', pinned: [], sets: sets.map(s => ({ type: s.type || 'normal', prev: before(prev.length ? s : null, c, o), ...cell(s, c, o), done: false })) });
  }
  /* The exercises as Hevy wants them. Numbers nobody touched go back exactly as they came.
     past: a workout already done. It has effort, but no rests or rep ranges. */
  function pieces(d, past) {
    const kg = v => { const n = parse(v); return n == null ? null : Math.round((lb() ? n / LB : n) * 100) / 100; };
    return d.ex.map(e => { const raw = e.raw ? JSON.parse(e.raw) : {}, out = { exercise_template_id: e.id, superset_id: e.sup == null ? null : e.sup, ...(past ? {} : { rest_seconds: e.rest || null }) };
      if (raw.pinned_notes && (!past || raw.pinned_notes.length || !e.note)) out.pinned_notes = raw.pinned_notes.map(n => ({ content: n.content })); else if (e.note != null ? e.note : raw.notes) out.notes = e.note != null ? e.note : raw.notes;
      out.sets = e.sets.map(s => { const o = s.raw ? JSON.parse(s.raw) : {}, was = cell(o, e.c, e.only), set = { type: s.type, weight_kg: o.weight_kg == null ? null : o.weight_kg, reps: o.reps == null ? null : o.reps, distance_meters: o.distance_meters == null ? null : o.distance_meters, duration_seconds: o.duration_seconds == null ? null : o.duration_seconds, custom_metric: o.custom_metric == null ? null : o.custom_metric };
        if (past) set.rpe = o.rpe == null ? null : o.rpe; else if (o.rep_range) set.rep_range = { start: o.rep_range.start, end: o.rep_range.end };
        if (s.a !== was.a) { if (e.c) set.duration_seconds = parse(s.a) ? Math.round(parse(s.a) * per(e.only)) : null; else set.weight_kg = kg(s.a); }
        if (s.b !== was.b) { if (e.c) set.distance_meters = parse(s.b) ? Math.round(parse(s.b) * 1000) : null; else { const m = !past && /^\s*(\d+)\s*-\s*(\d+)\s*$/.exec(s.b); set.reps = m ? null : parse(s.b) ? Math.round(parse(s.b)) : null; delete set.rep_range; if (m) set.rep_range = { start: +m[1], end: +m[2] }; } }
        return set; }); return out; });
  }
  function routineBody(json, title) {
    const d = JSON.parse(json), old = d.raw ? JSON.parse(d.raw) : null, ex = pieces(d);
    const send = { title, exercises: ex }; if (!old || old.folder_id !== undefined) send.folder_id = old ? old.folder_id : null;
    return J({ send: { routine: send }, keep: { ...(old || { id: 'new-' + Date.now() }), title, exercises: ex.map((e, i) => ({ ...e, title: d.ex[i].title, ...(d.ex[i].raw ? JSON.parse(d.ex[i].raw) : {}) })) } });
  }
  /* A new routine made from a workout, or from another routine. */
  function fork(json, title) {
    const from = JSON.parse(json), d = JSON.parse(routineEdit(json)); d.raw = null; d.title = title || d.title;
    d.ex.forEach((e, i) => { if (from.exercises[i].rest_seconds === undefined && !e.c) e.rest = 90; }); return J(d);
  }
  /* The same workout once more: its own numbers, and what was lifted last time beside them. */
  function again(json) {
    const from = JSON.parse(json), d = JSON.parse(draft(json));
    d.ex.forEach((e, i) => { e.note = ''; e.sets.forEach((s, k) => { const o = from.exercises[i].sets[k]; if (o) Object.assign(s, cell(o, e.c, e.only)); }); }); return J(d);
  }
  /* A past workout being edited. json: the whole workout, as Hevy keeps it. */
  function workoutEdit(json) {
    const w = JSON.parse(json), start = +new Date(w.start_time); return J({ ...JSON.parse(routineEdit(json)), start, desc: w.description || '', ...(typeof w.is_private === 'boolean' ? { hidden: w.is_private } : {}), mins: Math.max(1, Math.round((new Date(w.end_time) - start) / 60000)) });
  }
  /* Hevy never says whether a workout is private, and takes silence for public: priv always has to be asked. */
  function workoutBody(json, title, priv, start, mins) {
    const d = JSON.parse(json), old = JSON.parse(d.raw), iso = t => new Date(t).toISOString().replace(/\.\d+Z$/, 'Z'), was = JSON.parse(workoutEdit(d.raw)), long = mins === was.mins ? new Date(old.end_time) - new Date(old.start_time) : mins * 60000, used = { ...d, ex: d.ex.map(e => ({ ...e, sets: e.sets.filter(s => s.a || s.b || s.raw) })).filter(e => e.sets.length) }, ex = pieces(used, true);
    const w = { title, description: (d.desc || '').trim() || null, start_time: iso(start), end_time: iso(start + Math.max(long, 60000)) };
    return J({ send: { workout: { ...w, is_private: priv, exercises: ex } }, keep: { ...old, ...w, exercises: ex.map((e, i) => ({ ...e, title: used.ex[i].title })) } });
  }
  /* What is sent to a friend. */
  function shareText(json, past) {
    const r = JSON.parse(json), mins = past ? Math.max(1, Math.round((new Date(r.end_time) - new Date(r.start_time)) / 60000)) : 0;
    return [r.title, past ? `${day(+new Date(r.start_time))}, ${mins >= 60 ? Math.floor(mins / 60) + ' h ' : ''}${mins % 60} min` : '', '', ...r.exercises.map(e => { const c = timed(e), o = only(e.title, c, e.sets), name = Exercises.name(e.title); return past ? `${name}: ${e.sets.map(s => setLine(s, c, o)).join(', ')}` : `${e.sets.length} × ${name}`; }), '', 'Fitmingo for Hevy', 'https://fitmingo.vercel.app'].filter((x, i) => x || i !== 1).join('\n');
  }
  /* Everything that can be added: Hevy's list when we may read it, plus whatever the person already uses. */
  function catalog(templates, routines, isDemo) {
    const all = new Map(), put = (id, title, m) => { if (id && title && !all.has(id)) { const muscle = Exercises.muscle(title, m); all.set(id, muscle); list.push({ id, title, name: Exercises.name(title), muscle, muscleName: Exercises.muscleName(muscle), type: '' }); } }, list = [];
    for (const t of isDemo ? Exercises.demo() : JSON.parse(templates || '[]')) { put(t.id, t.title, t.primary_muscle_group); if (list.length) list[list.length - 1].type = t.type || ''; }
    for (const r of JSON.parse(routines)) for (const e of r.exercises || []) put(e.exercise_template_id, e.title); for (const w of W) for (const e of w.exercises) put(e.exercise_template_id, e.title);
    const seen = {}; for (const w of W) for (const e of w.exercises) seen[e.exercise_template_id] = (seen[e.exercise_template_id] || 0) + 1;
    return J(list.map(x => ({ ...x, used: seen[x.id] || 0 })).sort((a, b) => a.name.localeCompare(b.name, Lang.cur ? 'en' : 'es')));
  }
  const names = list => list.map(Exercises.muscleName).join(', ');
  const about = title => { const r = Exercises.find(title), m = Exercises.muscles(title); return J({ name: Exercises.name(title), muscle: names(m.main), help: names(m.help), steps: Exercises.how(title), art: r && r[2] ? r[2] : null, near: !!(r && r[3]) }); };
  /* One logged set in words. */
  const setLine = (s, c, o) => c ? [s.duration_seconds ? num(s.duration_seconds / per(o)) + (o === 'a' ? ' s' : ' min') : '', s.distance_meters ? num2(s.distance_meters / 1000) + ' km' : ''].filter(Boolean).join(', ') || '–' : `${s.weight_kg ? kgText(s.weight_kg) + ' × ' : ''}${s.reps || 0}${s.weight_kg ? '' : ' reps'}`;
  /* What Hevy keeps for its paying members stays there: a free account holds four routines, shows three months of history,
     and has no set count per muscle and no worked-out warm-ups.
     paid is what Hevy itself says about the account, never the person: 'pro', 'free', or '' when it has not told us.
     With '' the fifth routine is Hevy's to accept or refuse, and history stays at three months. */
  const FREE = { routines: 4, days: 92 }; let since = 0;
  const full = (n, paid) => paid === 'free' && n >= FREE.routines;
  const plan = (paid, demo) => { since = demo || paid === 'pro' ? 0 : FREE.days; };
  const pays = () => !since;
  /* Each muscle's share, which Hevy gives everybody, or its sets, which are Hevy Pro's. */
  const counted = l => { const all = l.reduce((k, m) => k + m.value, 0) || 1; return l.map(m => ({ ...m, text: pays() ? num(m.value) : Math.round(m.value / all * 100) + ' %' })); };
  const shows = t => !since || t > Date.now() - since * 864e5;
  /* What a first routine usually has, for whoever has no favourites yet. */
  const starters = () => J(['Bench Press (Barbell)', 'Squat (Barbell)', 'Lat Pulldown (Cable)', 'Shoulder Press (Dumbbell)', 'Deadlift (Barbell)', 'Bicep Curl (Dumbbell)']);
  /* Everything the exercise page shows, from the workouts we hold: one point per session, records, and each session's sets. */
  function detail(title) {
    const list = [];
    for (let i = W.length - 1; i >= 0; i--) { const sets = []; for (const e of W[i].exercises) if (e.title === title) sets.push(...e.sets); if (sets.length) list.push({ t: +new Date(W[i].start_time), title: W[i].title || '', all: sets, sets: sets.filter(s => s.type !== 'warmup') }); }
    const every = list.flatMap(x => x.sets), c = every.length ? timed({ title, sets: every }) : /time|cardio/.test(Exercises.kind(title)), o = only(title, c, every), w = !c && every.some(s => s.weight_kg), U = ' ' + P.unit, big = v => comma(String(Math.round(v))), top = (l, f) => Math.max(0, ...l.map(f)), sum = (l, f) => l.reduce((n, s) => n + f(s), 0);
    const kg = s => shown(s.weight_kg || 0), vol = s => kg(s) * (s.reps || 0), min = s => (s.duration_seconds || 0) / per(o), km = s => (s.distance_meters || 0) / 1000, rm = s => shown(Bridge.kit.orm(s.weight_kg, s.reps));
    const text = s => setLine(s, c, o);
    const defs = c ? [['longest', l => top(l, min), v => num(v) + (o === 'a' ? ' s' : ' min')], ['far', l => sum(l, km), v => num2(v) + ' km']] : w ? [['heavy', l => top(l, kg), v => num(v) + U], ['orm', l => top(l, rm), v => num(v) + U], ['setVol', l => top(l, vol), v => big(v) + U], ['sesVol', l => sum(l, vol), v => big(v) + U]] : [['mostReps', l => top(l, s => s.reps || 0), v => big(v) + ' reps'], ['sesReps', l => sum(l, s => s.reps || 0), v => big(v) + ' reps']];
    const metrics = defs.map(([k, f, show]) => ({ key: k, name: T('x_' + k), points: list.map(x => ({ t: x.t / 1000, label: day(x.t), v: f(x.sets) })).filter(p => p.v > 0).map(p => ({ ...p, text: show(p.v) })) })).filter(m => m.points.length);
    const records = metrics.map(m => { const p = m.points.reduce((a, b) => b.v > a.v ? b : a); let value = p.text; if (m.key === 'setVol') { const s = every.reduce((a, b) => vol(b) > vol(a) ? b : a); value = text(s); } return { title: m.name, value, sub: p.label }; });
    const best = {}; if (w) for (const x of list) for (const s of x.sets) if (s.reps && s.weight_kg && !(best[s.reps] && best[s.reps].kg >= s.weight_kg)) best[s.reps] = { kg: s.weight_kg, t: x.t };
    for (const m of metrics) m.points = m.points.filter(p => shows(p.t * 1000));
    return J({ none: T(list.length ? 'oldHist' : 'noHist'), metrics: metrics.filter(m => m.points.length), records, sets: Object.keys(best).map(Number).sort((a, b) => a - b).map(r => ({ title: String(r), value: num(shown(best[r].kg)) + U, sub: day(best[r].t) })),
      sessions: list.filter(x => shows(x.t)).reverse().map(x => { let n = 0; return { title: x.title, date: day(x.t), sets: x.all.map(s => ({ title: s.type && s.type !== 'normal' && T('tl_' + s.type) || String(++n), value: text(s), sub: '' })) }; }) });
  }
  /* Ticked sets per muscle in the workout under way. A helping muscle gets half a set. */
  function split(json) {
    const n = {}; for (const e of JSON.parse(json).ex) { const k = e.sets.filter(s => s.done && s.type !== 'warmup').length, m = Exercises.muscles(e.title); if (!k) continue; for (const x of m.main) n[x] = (n[x] || 0) + k; for (const x of m.help) n[x] = (n[x] || 0) + k / 2; }
    return J(counted(Object.keys(n).sort((a, b) => n[b] - n[a]).map(k => ({ key: k, title: Exercises.muscleName(k), value: n[k] }))));
  }
  /* Hours trained per week over the last 28 days, or since the first workout if that is sooner. */
  function hours(now) { let h = 0, first = now, n = 0; for (const w of W) { const a = +new Date(w.start_time), b = +new Date(w.end_time); if (now - a > 28 * 864e5 || a > now) continue; n++; first = Math.min(first, a); h += Math.min(3, Math.max(0, b - a) / 36e5); } const wk = Math.min(4, Math.max(1, (now - first) / 6048e5)); return J({ hours: n ? h / wk : 0, sessions: n ? n / wk : 0 }); }
  const ready = (c, a, b) => !!(c ? parse(a) || parse(b) : parse(b));
  /* The exact body Hevy expects. Only ticked sets are sent. names is for our own copy. */
  function payload(json, title, priv, end, start) {
    const d = JSON.parse(json), kg = v => { const n = parse(v); return n == null ? null : Math.round((lb() ? n / LB : n) * 100) / 100; }, iso = t => new Date(t).toISOString().replace(/\.\d+Z$/, 'Z');
    const all = d.ex.map(e => ({ title: e.title, body: { exercise_template_id: e.id, superset_id: e.sup == null ? null : e.sup, ...(e.note && e.note.trim() ? { notes: e.note.trim() } : {}), sets: e.sets.filter(s => s.done).map(s => ({ type: s.type, weight_kg: e.c ? null : kg(s.a), reps: e.c || !parse(s.b) ? null : Math.round(parse(s.b)), distance_meters: e.c && parse(s.b) ? Math.round(parse(s.b) * 1000) : null, duration_seconds: e.c && parse(s.a) ? Math.round(parse(s.a) * per(e.only)) : null, custom_metric: null, rpe: null })) } })).filter(e => e.body.sets.length);
    const from = start || d.start, desc = (d.desc || '').trim(), w = { title, ...(desc ? { description: desc } : {}), start_time: iso(from), end_time: iso(Math.max(end, from + 60000)), is_private: priv };
    return J({ send: { workout: { ...w, exercises: all.map(e => e.body) } }, keep: { id: 'new-' + d.start, ...w, exercises: all.map(e => ({ ...e.body, title: e.title })) } });
  }

  /* Is the workout really in Hevy? reply: what the save answered. page: the newest workouts, asked for afterwards.
     'unsure' when the workout is older than that page, so it could be further down. */
  const idOf = reply => { const got = JSON.parse(reply || 'null'), w = got && (got.workout || got); return (Array.isArray(w) ? w[0] : w || {}).id || ''; };
  /* Hevy's address for one workout or routine. On a phone it opens that very one in Hevy's app, even if its lists are not up to date. */
  const place = (kind, id, user) => 'https://hevy.com/' + (/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id || '') ? kind + '/' + id : user ? 'user/' + encodeURIComponent(user) : 'profile');
  function landed(reply, page, start) {
    const id = idOf(reply), list = (JSON.parse(page || 'null') || {}).workouts || [], at = Math.floor(start / 1000), when = x => Math.floor(new Date(x.start_time) / 1000);
    if (list.some(x => (id && x.id === id) || when(x) === at)) return 'yes';
    return list.length >= 10 && list.every(x => when(x) > at) ? 'unsure' : 'no';
  }

  /* What Hevy holds of that workout, counted in the same page: its id, its sets and the ones sent. Nothing when it is not there. */
  function held(reply, page, start, sent) {
    const id = idOf(reply), list = (JSON.parse(page || 'null') || {}).workouts || [], sets = w => (w.exercises || []).reduce((n, e) => n + (e.sets || []).length, 0);
    const it = list.find(x => id && x.id === id) || list.find(x => Math.floor(new Date(x.start_time) / 1000) === Math.floor(start / 1000)); if (!it) return J({ id, text: '' });
    const n = sets(it), of = sets(JSON.parse(sent)); return J({ id: it.id || id, text: T(n < of ? 'savedPart' : 'savedSets', { n, of }) });
  }

  /* ---------- character ---------- */
  const readFace = (px, edge) => J(Face.fix(Face.read({ getContext: () => ({ getImageData: () => ({ data: px }) }), ...Face.edges(edge) })));
  const svg = (json, bare) => Art.avatar(json ? JSON.parse(json) : COACH, bare);
  const options = () => J({ parts: Object.keys(Face.GROUPS).flatMap(g => Face.GROUPS[g].map(k => [g, k])).map(([g, k]) => ({ key: k, name: T('f_' + k), group: g, groupName: T('fg_' + g), needs: Face.NEEDS[k] || null, count: Face.PARTS[k], colors: { skin: Face.SKIN, hc: Face.HAIR, hx: ['', ...Face.HAIR], bc: ['', ...Face.HAIR], tc: Face.CLOTH, eyes: Face.EYE }[k] || [] })), icons: Art.ICON });

  /* ---------- video ---------- */
  let R = null;
  const VIDEO = { short: false, hide: [], tune: 'paseo', color: '', said: '' };
  /* How far along they are: day counts from the first workout, span is how many weeks a video can tell. */
  function journey(now) {
    const past = (W || []).map(w => +new Date(w.start_time)).filter(t => t <= now), first = past.length ? Math.min(...past) : now, mid = t => new Date(t).setHours(0, 0, 0, 0);
    return { n: past.length, day: Math.round((mid(now) - mid(first)) / 864e5) + 1, span: Math.min(12, Math.round((Engine.weekStart(now) - Engine.weekStart(first)) / 6048e5) + 1), week: past.some(t => t >= mid(now) - 6 * 864e5) };
  }
  /* What a video still needs, or nothing when it can be made. Nobody is offered weeks or records they do not have. */
  const needs = (k, j) => k === 'start' ? '' : !j.n ? 'vl_first' : k === 'time' && j.span < 3 ? 'vl_time' : k === 'week' && !j.week ? 'vl_week' : k === 'pr' && !(Bridge.records(Date.now())[0] || {}).old ? 'vl_pr' : '';
  /* What can be chosen for each kind of video. Colours won in missions come first. */
  const reelMenu = (kind, kit) => { const won = Bridge.look(JSON.parse(kit || '{}')).colors, A0 = Art.C, own = [A0.strength, A0.cardio, A0.discipline, A0.sun];
    const j = journey(Date.now()), v = { n: j.span < 3 ? 12 : j.span, d: j.day }, kinds = Reel.KINDS.filter(k => k !== 'start' || j.n < 4 && j.day <= 14).map(k => ({ key: k, name: T('tp_' + k, v), lock: needs(k, j) && T(needs(k, j)) })).sort((a, b) => !!a.lock - !!b.lock);
    if (!kinds.some(k => k.key === kind && !k.lock)) kind = kinds.find(k => !k.lock).key;
    return J({ kind, kinds, hooks: [T('hk_' + kind, v), ...T('hm_' + kind, v).split('|')], hide: (Reel.HIDE[kind] || []).map(k => ({ key: k, name: T('vh_' + k) })),
      colors: [...(won ? [{ key: '', name: T('v_won'), colors: won }] : []), ...Object.keys(Reel.PALETTE).map(k => ({ key: k, name: T('vc_' + k), colors: Reel.PALETTE[k] || own }))], tunes: [...Tunes.KEYS, 'none'].map(k => ({ key: k, name: T('vt_' + k) })) }); };
  const reel = (kind, hook, body, coachBody, demo, kit, duo, opts) => { const o = { ...VIDEO, ...JSON.parse(opts || '{}') }, look = Bridge.look ? Bridge.look(JSON.parse(kit || '{}')) : {}; return (R = { ...look, ...(o.color && o.color in Reel.PALETTE ? { colors: Reel.PALETTE[o.color] } : {}), short: o.short, hide: o.hide, tune: o.tune, week: Bridge.lastWeek(Date.now()), records: Bridge.records(Date.now()), said: Bridge.quotes(o.said), duo: duo || null,  kind, span: Math.max(1, journey(Date.now()).span), day: journey(Date.now()).day, hook: hook || T('hk_' + kind, { n: journey(Date.now()).span }), name: P.name, a: A, hist: H, split: X, unit: P.unit, days: days(), lines: coachLines(A), demo, body, coachBody }); };
  const sound = () => R.tune === 'none' ? null : Tunes.make(R.tune, Reel.len(R), Reel.cuts(R));
  const frame = (g, t) => Reel.draw(g, t, R);
  const demo = () => { const d = Demo.make(Date.now(), Lang.cur === 0);
    if (Lang.cur) for (const w of d.workouts.concat(d.routines)) for (const e of w.exercises) for (const s of e.sets) if (s.weight_kg) s.weight_kg = Math.round(s.weight_kg * LB / 5) * 5 / LB; // plates in pounds
    return J({ workouts: d.workouts, routines: d.routines, profile: { name: Lang.cur ? 'Chad Flamingo' : 'Paco Flamenco', bw: 80, log: [82.4, 82, 81.3, 81.5, 80.9, 80.6, 80.2, 80].map((kg, i) => [Date.now() - (7 - i) * 12 * 864e5, kg]), scale: 1, unit: Lang.cur ? 'lb' : 'kg', face: Face.fix([1, 3, 1, 1, 2]) } }); };
  /* What the trainers need to write a workout. */
  const tools = () => ({ bw: P.bw, lb: lb(), kg: kgText, num: kg => String(Math.round(shown(kg) * 100) / 100), last: lastSets, before });
  return { entitle, named, idOf, held, place, landed, fork, again, workoutEdit, workoutBody, shareText, full, plan, pays, counted, shows, starters, windowAt, windowPlan, calls, missed, restNote, tools, kit: { timed, only, num, num2, day, shown, setText: setLine }, log: () => W || [], state: () => A, load, hours, draft, routineEdit, added, routineBody, catalog, about, detail, split, ready, payload, readFace, svg, options, reel, reelMenu, sound, frame, demo, fix: f => J(Face.fix(JSON.parse(f))), random: () => J(Face.random()), matrix: p => Face.matrix(p), text: (k, v) => T(k, v), lang: n => { Lang.cur = n; }, length: () => Reel.len(R) };
})();
