/* The profile, the way Hevy lays it out: weeks, statistics, exercises, calendar, bodyweight and past workouts.
   Everything comes from the workouts we hold, about the last 25 weeks. With a free Hevy account it goes back three months, as Hevy does. */
(function () {
  'use strict';
  const J = JSON.stringify, K = Bridge.kit, DAY = 864e5, ALL = () => Bridge.log(), W = () => ALL().filter(w => Bridge.shows(+new Date(w.start_time))), t0 = w => +new Date(w.start_time), real = s => s.type !== 'warmup', sum = (l, f) => l.reduce((n, x) => n + f(x), 0);
  const big = v => { const s = String(Math.round(v)); return s.length < 5 && !Lang.cur ? s : s.replace(/\B(?=(\d{3})+$)/g, Lang.cur ? ',' : '.'); }, unit = () => Bridge.tools().lb ? 'lb' : 'kg';
  const minutes = w => Math.max(0, Math.round((+new Date(w.end_time) - t0(w)) / 6e4)) || 0, span = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
  const total = m => m < 600 ? span(m) : big(m / 60) + ' h'; // long totals in whole hours
  const sets = w => w.exercises.flatMap(e => e.sets.filter(real)), kilos = w => sum(sets(w), s => (s.weight_kg || 0) * (s.reps || 0)), mass = w => big(K.shown(kilos(w))) + ' ' + unit();
  const date = t => { const d = new Date(t), y = d.getFullYear() === new Date().getFullYear() ? '' : ' ' + d.getFullYear(); return T('days7').split('|')[d.getDay()] + (Lang.cur ? ' ' : ', ') + K.day(t) + y; };
  const setsText = n => n === 1 ? T('pf_set1') : T('pf_sets', { n });
  const monday = t => { const d = new Date(t); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); };
  const card = w => ({ id: String(w.id), title: w.title || T('freeName'), date: date(t0(w)), time: span(minutes(w)), volume: mass(w), sets: String(sets(w).length), lines: w.exercises.slice(0, 3).map(e => ({ title: e.title || '', name: `${setsText(e.sets.filter(real).length)} · ${Exercises.name(e.title)}` })), more: Math.max(0, w.exercises.length - 3) });

  /* The last twelve weeks, this one included, for each of the three things the chart can show. */
  function profile(now) {
    const n = 12, first = new Date(monday(now)), starts = Array.from({ length: n }, (_, i) => +new Date(first.getFullYear(), first.getMonth(), first.getDate() - 7 * (n - 1 - i))), of = i => W().filter(w => t0(w) >= starts[i] && t0(w) < (starts[i + 1] || Infinity));
    const make = (key, name, f, show) => ({ key, name, bars: starts.map((t, i) => { const v = f(of(i)); return { label: K.day(t), v, text: show(v) }; }) });
    return J({ workouts: String(ALL().length), time: total(sum(ALL(), minutes)), streak: T('pf_wk', { n: Bridge.state().discipline.streak }), charts: [
      make('dur', T('dur'), l => sum(l, minutes) / 60, v => span(Math.round(v * 60))), make('volume', T('volume'), l => K.shown(sum(l, kilos)), v => big(v) + ' ' + unit()), make('reps', T('pf_reps'), l => sum(l.flatMap(sets), s => s.reps || 0), v => big(v))] });
  }
  const list = (from, count) => J(W().slice(from, from + count).map(card));

  /* Sets per muscle; a helping muscle gets half a set. */
  function muscles(exercises) {
    const n = {}; for (const e of exercises) { const k = e.sets.filter(real).length, m = Exercises.muscles(e.title); if (!k) continue; for (const x of m.main) n[x] = (n[x] || 0) + k; for (const x of m.help) n[x] = (n[x] || 0) + k / 2; }
    return Object.keys(n).sort((a, b) => n[b] - n[a]).map(k => ({ key: k, title: Exercises.muscleName(k), value: n[k] }));
  }
  function stats(now, days) {
    const l = W().filter(w => t0(w) > now - days * DAY && t0(w) <= now), best = {};
    for (const w of l) for (const e of w.exercises) for (const s of e.sets.filter(real)) if (s.weight_kg && s.reps && !(best[e.title] && best[e.title].weight_kg >= s.weight_kg)) best[e.title] = s;
    const times = {}; for (const w of l) for (const e of new Set(w.exercises.map(e => e.title))) times[e] = (times[e] || 0) + 1;
    return J({ facts: [[T('pf_workouts'), String(l.length)], [T('pf_time'), total(sum(l, minutes))], [T('volume'), big(K.shown(sum(l, kilos))) + ' ' + unit()], [T('setsN'), big(sum(l, w => sets(w).length))]].map(([title, value]) => ({ title, value })), muscles: Bridge.counted(muscles(l.flatMap(w => w.exercises))),
      best: Object.keys(best).sort((a, b) => times[b] - times[a]).slice(0, 5).map(k => ({ title: k, name: Exercises.name(k), value: K.setText(best[k], false, null) })) });
  }
  /* Every exercise done, the most frequent first. */
  function used() {
    const n = new Map(); for (const w of W()) for (const title of new Set(w.exercises.map(e => e.title || ''))) { const x = n.get(title) || { title, name: Exercises.name(title), muscle: Exercises.muscleName(Exercises.muscle(title)), n: 0, last: K.day(t0(w)) }; x.n++; n.set(title, x); }
    return J([...n.values()].sort((a, b) => b.n - a.n || (a.name < b.name ? -1 : 1)).map(x => ({ title: x.title, name: x.name, sub: x.muscle, times: x.n === 1 ? T('pf_time1') : T('pf_times', { n: x.n }), last: x.last })));
  }
  /* Months, newest first, back to the first workout we hold. ids are that day's workouts. */
  function calendar(now) {
    const on = {}, today = new Date(now), key = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`, out = []; for (const w of W()) (on[key(new Date(w.start_time))] = on[key(new Date(w.start_time))] || []).push(String(w.id));
    const first = W().length ? new Date(Math.min(...W().map(t0))) : today, names = T('pf_months').split('|');
    for (let y = today.getFullYear(), m = today.getMonth(); y > first.getFullYear() || y === first.getFullYear() && m >= first.getMonth(); m--) { if (m < 0) { m = 12; y--; continue; }
      const len = new Date(y, m + 1, 0).getDate(), days = Array.from({ length: len }, (_, i) => { const d = new Date(y, m, i + 1); return { n: i + 1, ids: on[key(d)] || [], today: key(d) === key(today), ahead: d > today }; }), done = days.filter(d => d.ids.length).length;
      out.push({ key: `${y}-${m + 1}`, name: `${names[m]} ${y}`, sub: done === 1 ? T('pf_day1') : T('pf_days', { n: done }), lead: (new Date(y, m, 1).getDay() + 6) % 7, days }); }
    return J(out);
  }
  function workout(id) {
    const w = ALL().find(x => String(x.id) === id); if (!w) return 'null'; const m = muscles(w.exercises), all = sum(m, x => x.value) || 1, d = new Date(w.start_time);
    return J({ ...card(w), date: `${date(t0(w))}, ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`, split: m.map(x => ({ ...x, share: Math.round(x.value / all * 100) })),
      ex: w.exercises.map(e => { const c = K.timed(e), o = K.only(e.title, c, e.sets); let n = 0; return { title: e.title || '', name: Exercises.name(e.title), sets: e.sets.map(s => ({ title: s.type && s.type !== 'normal' && T('tl_' + s.type) || String(++n), value: K.setText(s, c, o) })) }; }) });
  }
  /* Bodyweight. One entry a day; the last one is what the strength score uses. */
  function weigh(json, kg, now) { const p = JSON.parse(json), same = t => new Date(t).toDateString() === new Date(now).toDateString(); return J({ ...p, bw: kg, log: [...(p.log || []).filter(x => !same(x[0])), [now, kg]].slice(-400) }); }
  const weights = json => J((JSON.parse(json).log || []).map(([t, kg]) => ({ t: t / 1000, label: K.day(t), v: K.shown(kg), text: K.num(K.shown(kg)) + ' ' + unit() })));
  Object.assign(Bridge, { profile, list, stats, used, calendar, workout, weigh, weights });
})();
