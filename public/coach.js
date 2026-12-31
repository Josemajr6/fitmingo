/* Decides when your trainer writes and what about, from real sets only. Phrases live in voices.js.
   What was said is kept as a small JSON text, so a message never changes and phrases go round before one repeats:
   { r, m: [{ id, from, t, k, i, v }], n: { "charly.down": 3 } } */
(function () {
  'use strict';
  const J = JSON.stringify, MIN = 6e4, DAY = 864e5, ms = s => +new Date(s), start = w => ms(w.start_time), end = w => ms(w.end_time || w.start_time);
  const GOOD = ['pr', 'doneup', 'donepr', 'legs', 'wkgood'], BAD = ['down', 'donedown', 'short', 'wkbad', 'wkzero', 'noleg', 'gone'], GO = ['short', 'wkmid', 'wkbad', 'wkzero', 'noleg', 'gone'];
  const lines = (who, k) => VOICES[who][k].split('\n').map(l => l.split(' § ')), L = p => p[Lang.cur] || p[0];
  const read = s => { try { const o = JSON.parse(s); if (o && Array.isArray(o.m)) return o; } catch (e) { } return { r: Date.now() % 97, m: [], n: {} }; };
  const days = n => n + ' ' + (Lang.cur ? (n === 1 ? 'day' : 'days') : n === 1 ? 'día' : 'días'), dayCount = l => new Set(l.map(w => new Date(start(w)).toDateString())).size;

  /* Lines about one exercise. Each trainer has their own in say-<trainer>.js: three for each exercise, six for the usual ones.
     They all come before one repeats, and then the trainer's general phrases. An exercise nobody wrote about, such as one
     the person made up, takes turns with a line for its muscle. m.o keeps which: 'own' and its number, or the muscle. */
  const OWN = {}, MUSCLE = {}, KIN = { lower_back: 'lats', traps: 'lats', forearms: 'biceps', abductors: 'glutes', adductors: 'glutes' }, SIDE = { pr: 0, donepr: 0, down: 1, donedown: 1 }, row = l => { const p = l.split(' | '); return [p[0], [1, 2].map(i => p[i].split(' / ').map(x => x.split(' § ')))]; };
  MUSCLE_LINES.split('\n').forEach(l => { const [m, both] = row(l); MUSCLE[m] = both; });
  /* Split the first time a trainer speaks: the seven together are over ten thousand phrases. */
  const own = (who, title, side) => { if (!OWN[who] && SAYS[who]) OWN[who] = Object.fromEntries(SAYS[who].split('\n').map(l => [l.slice(0, l.indexOf(' | ')), l])); const l = (OWN[who] || {})[title]; return l ? row(l)[1][side] : []; };
  function pick(s, k, title, who) {
    const side = SIDE[k]; if (side == null || !title) return ''; const n = own(who, title, side).length, key = (n ? who + '.' : '') + title + '.' + side, c = s.n[key] || 0; s.n[key] = c + 1;
    const turn = c % (n + lines(who, k).length); if (n) return turn < n ? 'own.' + turn : ''; if (c % 2) return '';
    const main = Exercises.muscles(title).main[0], m = MUSCLE[main] ? main : MUSCLE[KIN[main]] ? KIN[main] : 'other', g = m + '.' + side, i = s.n[g] || 0; s.n[g] = i + 1; return m + '.' + (s.r + i) % MUSCLE[m][side].length;
  }
  const special = m => { const o = (m.o || '').split('.'), l = o[0] === 'own' ? own(m.from, m.v.x, SIDE[m.k])[o[1] || 0] : ((MUSCLE[o[0]] || [])[SIDE[m.k]] || [])[o[1]]; return l && T(SIDE[m.k] ? 'co_down' : 'co_pr') + ' ' + L(l); };

  /* The best set of an exercise: with weight by estimated maximum, without it by reps, then by distance or by time. Assistance machines are left alone. */
  function best(sets, by) {
    if (by) { const top = Math.max(0, ...(sets || []).filter(s => s.type !== 'warmup').map(s => s[by] || 0)); return top ? { w: 0, r: top, v: top } : null; }
    const real = (sets || []).filter(s => s.type !== 'warmup' && s.reps > 0), heavy = real.some(s => s.weight_kg > 0);
    return real.filter(s => !heavy || s.weight_kg > 0).map(s => ({ w: heavy ? s.weight_kg : 0, r: s.reps, v: heavy ? Engine.e1rm(s.weight_kg, s.reps) : s.reps })).sort((a, b) => b.v - a.v)[0] || null;
  }
  const helped = title => /assist|asistid/i.test(title), setsOf = (w, e) => (w.exercises || []).filter(x => x.title === e.title).flatMap(x => x.sets || []);
  /* pr: the best ever, after at least three sessions. up and down: against the last session. before: older workouts, newest first. */
  function compare(e, before) {
    if (helped(e.title || '')) return null; const by = Bridge.kit.timed(e) ? ((e.sets || []).some(s => s.distance_meters > 0) ? 'distance_meters' : 'duration_seconds') : '', a = best(e.sets, by), old = before.map(w => best(setsOf(w, e), by)).filter(b => a && b && !!b.w === !!a.w), b = old[0];
    if (!a || !b) return null; const top = Math.max(...old.map(x => x.v)), kind = old.length >= 3 && a.v > top * 1.005 && !old.some(x => x.w >= a.w && x.r >= a.r) ? 'pr' : a.v > b.v * 1.005 && a.w >= b.w ? 'up' : a.v < b.v * (by ? .8 : .98) && a.w <= b.w ? 'down' : 'same';
    return { kind, v: { x: e.title, a: [a.w, a.r], b: [b.w, b.r], ...(by ? { by } : {}) }, fall: a.v / b.v };
  }

  function tell(state, now, draft, joined) { // nothing about what happened before they joined
    const s = read(state), has = id => s.m.some(m => m.id === id), W = Bridge.log().filter(w => end(w) <= now + 2 * MIN), soft = Bridge.easyWeek();
    const say = (id, t, k, v) => {
      if (has(id) || t > now || t < (joined || 0) || t < now - 15 * DAY) return false; const from = Bridge.trainer(t), o = pick(s, k, v && v.x, from), key = from + '.' + k, n = lines(from, k).length, c = s.n[key] || 0; if (!o) s.n[key] = c + 1; s.m.push({ id, from, t, k, i: (s.r + c) % n, v: v || {}, ...(o ? { o } : {}) }); return true;
    };
    /* Once: something true about them from what Hevy already had. It is their hello, and whoever was here before gets it too. */
    if (joined && !s.h) { s.h = 1; const o = Bridge.opening(now), first = now - joined < DAY; if (o) s.m.push({ id: first ? 'h0' : 'h1', from: Bridge.trainer(first ? joined : now), t: first ? joined : now, k: 'hi_' + o.k, i: s.r, v: o.v }); }
    /* After each workout. */
    for (const w of W.slice(0, 4).reverse()) {
      const sum = Engine.sets([w], 0, 9e15), n = sum.legs + sum.upper, c = Math.round(Engine.cardioMinutes(w)), before = W.filter(x => start(x) < start(w)), v = { n, c, t: (w.title || '').trim().replace(/[.\s]+$/, '') }, seen = new Set();
      const all = (w.exercises || []).filter(e => !seen.has(e.title) && seen.add(e.title)).map(e => compare({ title: e.title, sets: setsOf(w, e) }, before)).filter(Boolean), of = k => all.filter(x => x.kind === k), pr = of('pr')[0], down = of('down').sort((a, b) => a.fall - b.fall), up = of('up').length + of('pr').length;
      const id = 'w' + Math.floor(start(w) / MIN), t = Math.min(now, end(w) + 5 * MIN);
      if (s.m.some(m => m.id.startsWith('l' + id.slice(1)))) continue; // already spoke during it
      if (n < 6) say(id, t, c >= 10 ? 'run' : 'short', v); else if (pr) say(id, t, 'donepr', { ...v, ...pr.v }); else if (down.length > up && !soft) say(id, t, 'donedown', { ...v, ...down[0].v }); else if (sum.legs >= 6) say(id, t, 'legs', { ...v, n: sum.legs }); else say(id, t, up ? 'doneup' : 'done', up ? { ...v, n: up } : v);
    }
    /* On Monday, about the week that ended. */
    const mon = Engine.weekStart(now), from = Engine.weekStart(mon - DAY), past = W.filter(w => start(w) < from && start(w) >= from - 28 * DAY), week = W.filter(w => start(w) >= from && start(w) < mon);
    if (past.length) {
      const span = Math.min(4, Math.max(1, Math.ceil((from - Math.min(...past.map(start))) / (7 * DAY)))), usual = Math.round(dayCount(past) / span), n = dayCount(week), last = s.m.filter(m => m.id[0] === 'k').pop();
      const k = !n ? 'wkzero' : n <= usual - 2 || n < usual * .6 ? 'wkbad' : n >= 2 && !Engine.sets(week, 0, 9e15).legs && !(last && last.k === 'noleg') ? 'noleg' : n >= 3 && n >= usual ? 'wkgood' : 'wkmid';
      say('k' + Math.floor(mon / DAY), new Date(mon).setHours(10, 0, 0, 0), k, { dn: n, dm: usual });
    }
    if (W.length) { const d = new Date(end(W[0])); d.setDate(d.getDate() + 4); say('z' + Math.floor(end(W[0]) / MIN), d.setHours(18, 0, 0, 0), 'gone', { dd: 4 }); }
    if (draft) live(s, now, JSON.parse(draft), W, soft, say, has);
    s.m = s.m.filter(m => m.t > now - 15 * DAY).slice(-80); return J(s);
  }

  /* While training, sparingly: at most two a workout and ten minutes apart. A record, an exercise that went worse than last time,
     or, when there was nothing to say by halfway, a word of encouragement. What is not said then is never said late. */
  const MOST = 2, GAP = 10 * MIN;
  function live(s, now, d, W, soft, say, has) {
    const id = 'l' + Math.floor(d.start / MIN), mine = () => s.m.filter(m => m.id.startsWith(id)), done = x => x.done && x.type !== 'warmup', free = () => mine().length < MOST && !mine().some(m => now - m.t < GAP);
    s.q = (s.q || []).filter(x => x.startsWith(id));
    const sent = JSON.parse(Bridge.payload(J(d), '', false, now)).keep.exercises, ex = d.ex.filter(e => e.sets.some(x => x.done));
    sent.forEach((e, i) => {
      const c = compare(e, W), whole = ex[i].sets.filter(x => x.type !== 'warmup').every(x => x.done), at = id + e.title; if (!c || has(at) || s.q.includes(at)) return;
      const k = c.kind === 'pr' ? 'pr' : whole && c.kind === 'down' && !soft && !mine().some(m => m.k === 'down') ? 'down' : ''; if (!k) return;
      if (free()) say(at, now, k, c.v); else s.q.push(at);
    });
    const all = d.ex.flatMap(e => e.sets.filter(x => x.type !== 'warmup')), n = all.filter(done).length;
    if (all.length >= 8 && n >= all.length / 2 && n < all.length * .8 && !mine().length) say(id + '#half', now, 'half');
  }

  /* The kept messages in today's language and units, ready for the inbox. */
  function told(state) {
    const set = (x, by, title) => by === 'distance_meters' ? Bridge.kit.num2(x[1] / 1000) + ' km' : by ? Bridge.kit.setText({ duration_seconds: x[1] }, true, Exercises.kind(title) === 'time' ? 'a' : null) : Bridge.kit.setText({ weight_kg: x[0], reps: x[1] }, false, null);
    return read(state).m.filter(m => VOICES[m.from] && (VOICES[m.from][m.k] || Bridge.hello(m.k))).map(m => {
      if (Bridge.hello(m.k)) return { id: m.id, k: m.k, from: m.from, t: m.t, text: Bridge.phrase(m.k.slice(3), m.i, m.v), action: '', share: true, replies: T('a_first').split('|'), retorts: T('r_first').split('|') };
      const v = { ...m.v, x: m.v.x && Exercises.name(m.v.x), t: m.v.t || T('freeName') }; for (const k of ['a', 'b']) if (v[k]) v[k] = set(v[k], v.by, m.v.x); if (v.dn != null) { v.n = days(v.dn); v.m = days(v.dm); } if (v.dd) v.d = days(v.dd);
      const list = lines(m.from, m.k); let text = special(m) || L(list[m.i % list.length]); for (const k in v) text = text.split('{' + k + '}').join(v[k]);
      const talk = GOOD.includes(m.k) ? 'yes' : BAD.includes(m.k) ? 'no' : '', pairs = talk ? lines(m.from, talk).map(p => L(p).split(' > ')) : [];
      return { id: m.id, k: m.k, share: true, from: m.from, t: m.t, text, action: GO.includes(m.k) ? 'train' : '', replies: pairs.map(p => p[0]), retorts: pairs.map(p => p[1]) };
    });
  }
  /* ---------- for the videos ---------- */
  /* The best set of each exercise whose record fell in the last 90 days, newest first. Without any, the strongest lifts. */
  function records(now) {
    const W = Bridge.log(), seen = new Set(), out = [];
    W.forEach((w, i) => { if (start(w) < now - 90 * DAY) return; for (const e of w.exercises || []) { if (seen.has(e.title)) continue; const c = compare({ title: e.title, sets: setsOf(w, e) }, W.slice(i + 1)); if (!c || c.kind !== 'pr' || c.v.by) continue; seen.add(e.title);
      const old = W.slice(i + 1).map(x => best(setsOf(x, e))).filter(b => b && !!b.w === !!c.v.a[0]).sort((a, b) => b.v - a.v)[0]; out.push({ x: e.title, a: c.v.a, old: [old.w, old.r], day: Bridge.kit.day(start(w)) }); } });
    return out.length ? out.slice(0, 5) : Bridge.state().strength.lifts.slice(0, 3).map(l => ({ x: l.title, a: [l.f === 'assist' ? 0 : l.kg, l.reps], old: null, day: '' }));
  }
  /* The last seven days, today included, next to the seven before. */
  function lastWeek(now) {
    const K = Bridge.kit, today = new Date(now).setHours(0, 0, 0, 0), at = n => { const d = new Date(today); d.setDate(d.getDate() + n); return +d; }, W = Bridge.log(), a = W.filter(w => start(w) >= at(-6) && start(w) <= now), b = W.filter(w => start(w) >= at(-13) && start(w) < at(-6)), sum = (l, f) => l.reduce((n, w) => n + f(w), 0);
    const real = w => (w.exercises || []).flatMap(e => (e.sets || []).filter(s => s.type !== 'warmup')), minutes = w => Math.min(300, Math.max(0, (end(w) - start(w)) / MIN)), mus = {}, hm = m => m < 60 ? Math.round(m) + ' min' : Math.floor(m / 60) + ' h' + (Math.round(m) % 60 ? ' ' + Math.round(m) % 60 + ' min' : ''), whole = v => Math.round(v).toLocaleString(Lang.cur ? 'en-GB' : 'de-DE');
    for (const w of a) for (const e of w.exercises || []) { const n = (e.sets || []).filter(s => s.type !== 'warmup' && s.reps).length; for (const m of Exercises.muscles(e.title).main) mus[m] = (mus[m] || 0) + n; }
    const row = (name, f, show, kilos) => { const x = sum(a, f), y = sum(b, f), p = y ? Math.round((x / y - 1) * 100) : 0; return { name: T(name), value: show(x), diff: x && y && p ? T(p > 0 ? 'v_up' : 'v_down', { p: Math.abs(p) }) : '', kilos: !!kilos }; };
    return { n: dayCount(a), old: dayCount(b), days: Array.from({ length: 7 }, (_, i) => { const t = at(i - 6); return { label: T('v_abc').split('|')[new Date(t).getDay()], on: a.some(w => new Date(start(w)).toDateString() === new Date(t).toDateString()) }; }),
      rows: [row('v_sets', w => real(w).length, whole), row('v_time', minutes, hm), row('v_vol', w => sum([w], () => real(w).reduce((n, s) => n + K.shown(s.weight_kg || 0) * (s.reps || 0), 0)), v => whole(v) + ' ' + (Bridge.tools().lb ? 'lb' : 'kg'), true)],
      muscles: Object.keys(mus).filter(k => mus[k]).sort((x, y) => mus[y] - mus[x]).slice(0, 4).map(k => ({ name: Exercises.muscleName(k), n: mus[k] })) };
  }
  /* The last things whoever trains you said about your workouts, and their face. */
  const worth = s => { const l = told(s).filter(m => m.replies.length).reverse(); return l.filter(m => m.from === l[0].from); };
  const quotes = s => { const l = worth(s).slice(0, 3).map(m => m.text); return l.length ? l : coachLines(Bridge.state()).slice(0, 3); };
  const speaker = s => { const m = worth(s)[0], p = m && JSON.parse(Bridge.people()).find(x => x.key === m.from); return p && p.face ? J(p.face) : ''; };
  Object.assign(Bridge, { tell, told, records, lastWeek, quotes, speaker });
})();
