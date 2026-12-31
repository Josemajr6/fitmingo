/* The two times your trainer takes the whole screen: when you connect Hevy, about what it already says of you,
   and every Monday, about the week that ended. Both come from real sets. The picture to share is drawn in reel.js. */
(function () {
  'use strict';
  const DAY = 864e5, MIN = 6e4, start = w => +new Date(w.start_time), end = w => +new Date(w.end_time || w.start_time), J = JSON.stringify;
  /* {n} and {m} are sets, {q} the number of {m} alone, {d} days, {c} minutes, {k} of {j} workouts, {x} an exercise, {w} a day of the week. Two for each, so two friends rarely read the same. */
  const HI = {
    gone: `{d} sin entrenar. He preguntado por ti en los hospitales. § {d} without training. I have been calling hospitals.
Tu último entreno fue hace {d}. El banco ya sale con otro. § Your last workout was {d} ago. The bench is seeing someone else.`,
    noleg: `{n} de {x} y cero de pierna en 28 días. ¿Tus piernas lo saben? § {n} of {x} and zero for legs in 28 days. Do your legs know?
He buscado tu día de pierna en 28 días de entrenos. He encontrado {n} de {x}. § I looked for leg day in 28 days of workouts. I found {n} of {x}.`,
    flam: `{n} de torso y {q} de pierna en 28 días. Por arriba, portero de discoteca. Por abajo, flamenco. § {n} for upper body and {q} for legs in 28 days. Bouncer on top, flamingo below.
{m} de pierna en 28 días. Para el torso, {n}. Tus piernas han pedido el traslado. § {m} for legs in 28 days. For upper body, {n}. Your legs have asked for a transfer.`,
    horse: `{n} de pierna y cero de torso en 28 días. ¿Te guardo sitio en el establo? § {n} for legs and zero for upper body in 28 days. Shall I book you a stable?
{n} de pierna, cero de torso. Y los botes de pepinillos, ¿quién te los abre? § {n} for legs, zero for upper body. So who opens your pickle jars?`,
    slow: `{c} minutos por entreno para {n}. ¿Qué haces el resto del tiempo? § {c} minutes a workout for {n}. What do you do the rest of the time?
Tu entreno medio: {c} minutos y {n}. El móvil ha entrenado más que tú. § Your average workout: {c} minutes and {n}. Your phone trained harder than you.`,
    same: `{x} en {k} de tus {j} entrenos. ¿Cuándo es la boda? § {x} in {k} of your {j} workouts. When is the wedding?
{k} de tus {j} entrenos llevan {x}. Si te paga comisión, quiero la mitad. § {k} of your {j} workouts include {x}. If it pays you commission, I want half.`,
    day: `{k} de tus {j} entrenos cayeron en {w}. ¿Los demás días no existen? § {k} of your {j} workouts fell on a {w}. Do the other days not exist?
Solo te fías de un día: {w}, {k} de {j} entrenos. Los otros seis están dolidos. § You only trust one day: {w}, {k} of {j} workouts. The other six are hurt.`,
    lots: `{d} de gimnasio en los últimos 28. ¿Te han echado de casa? § {d} at the gym in the last 28. Did they kick you out of your house?
{d} de 28 en el gimnasio. A estas alturas deberías pagar alquiler. § {d} out of 28 at the gym. By now you should be paying rent.`,
    few: `{d} de gimnasio en 28. La cuota te sale a precio de langosta. § {d} at the gym in 28. You are paying lobster prices for that membership.
{d} en 28. El de la foto de la entrada viene más que tú. § {d} in 28. The guy on the poster by the door shows up more than you.`,
    fine: `{d} y {n} en 28 días. No está mal. Tampoco se lo cuentes a tu madre todavía. § {d} and {n} in 28 days. Not bad. Do not call your mom just yet.
He leído tus últimos 28 días: {d}, {n}. He visto cosas peores. También mejores. § I read your last 28 days: {d}, {n}. I have seen worse. Also better.` };
  const L = Object.fromEntries(Object.entries(HI).map(([k, v]) => [k, v.split('\n').map(l => l.split(' § '))]));
  const real = e => (e.sets || []).filter(s => s.type !== 'warmup'), count = w => (w.exercises || []).reduce((n, e) => n + real(e).length, 0);
  const days = l => new Set(l.map(w => new Date(start(w)).toDateString())).size, many = (n, one, more) => T(n === 1 ? one : more, { n });

  /* The funniest true thing there is to say, as a kind and its numbers. Nothing without workouts. */
  function opening(now) {
    const W = Bridge.log().filter(w => end(w) <= now + 2 * MIN); if (!W.length) return null;
    const away = Math.floor((now - end(W[0])) / DAY); if (away >= 10) return { k: 'gone', v: { d: away } };
    const near = W.filter(w => start(w) >= now - 28 * DAY), n = days(near), { legs, upper } = Engine.sets(near, 0, 9e15), done = near.reduce((a, w) => a + count(w), 0);
    const times = {}, sets = {}; for (const w of near) for (const e of w.exercises || []) { const c = real(e).length; if (c && Engine.sets([{ ...w, exercises: [e] }], 0, 9e15).upper) sets[e.title] = (sets[e.title] || 0) + c; }
    const top = Object.keys(sets).sort((a, b) => sets[b] - sets[a])[0];
    if (!legs && upper >= 12 && top) return { k: 'noleg', v: { n: sets[top], x: top } };
    if (!upper && legs >= 12) return { k: 'horse', v: { n: legs } };
    if (legs && upper >= 20 && upper >= legs * 5) return { k: 'flam', v: { n: upper, m: legs } };
    if (n >= 18) return { k: 'lots', v: { d: n } };
    if (n <= 3) return { k: 'few', v: { d: n } };
    const lift = near.filter(w => Engine.cardioMinutes(w) < 5 && count(w) >= 4 && end(w) - start(w) < 300 * MIN), mean = f => lift.reduce((a, w) => a + f(w), 0) / lift.length, c = Math.round(mean(w => (end(w) - start(w)) / MIN)), each = Math.round(mean(count));
    if (lift.length >= 3 && c >= 40 && c / each >= 5) return { k: 'slow', v: { c, n: each } };
    for (const w of near) for (const x of new Set((w.exercises || []).map(e => e.title))) times[x] = (times[x] || 0) + 1;
    const pet = Object.keys(times).sort((a, b) => times[b] - times[a])[0]; if (near.length >= 5 && times[pet] >= near.length * .8) return { k: 'same', v: { k: times[pet], j: near.length, x: pet } };
    const long = W.filter(w => start(w) >= now - 90 * DAY), week = [0, 0, 0, 0, 0, 0, 0]; for (const w of long) week[new Date(start(w)).getDay()]++;
    const best = Math.max(...week); if (long.length >= 8 && best >= long.length * .45) return { k: 'day', v: { k: best, j: long.length, w: week.indexOf(best) } };
    return { k: 'fine', v: { d: n, n: done } };
  }
  function phrase(k, i, v) {
    const p = L[k][i % L[k].length], x = { ...v, q: v.m }; for (const s of ['n', 'm']) if (s in x) x[s] = many(x[s], 'pf_set1', 'pf_sets'); if ('d' in x) x.d = many(x.d, 'pf_day1', 'mo_d'); if ('x' in x) x.x = Exercises.name(x.x).replace(/ \([^)]*\)$/, ''); if ('w' in x) x.w = T('days7').split('|')[x.w];
    let t = p[Lang.cur]; for (const s in x) t = t.split('{' + s + '}').join(x[s]); return t;
  }

  const person = key => JSON.parse(Bridge.people()).find(p => p.key === key), row = (name, value, diff) => ({ name: T(name), value: String(value), diff: diff || '' });
  /* What to show now, or null. state is what coach.js keeps, and shown the ids already seen. The demo, without a state of its own, gets only the first. */
  function moment(state, now, shown, demo) {
    const seen = JSON.parse(shown || '[]'), all = Bridge.told(state || ''), monday = 'k' + Math.floor(Engine.weekStart(now) / DAY); let m = demo ? null : all.find(x => x.id === 'h0' || x.id === 'h1');
    if (demo) { const o = opening(now); if (o) m = { id: 'h0', from: Bridge.trainer(now), text: phrase(o.k, 0, o.v) }; }
    if (m && !seen.includes(m.id)) return J(make(m, 'first', now));
    m = demo ? null : all.find(x => x.id === monday); return m && !seen.includes(m.id) ? J(make(m, 'week', now)) : 'null';
  }
  function make(m, kind, now) {
    const p = person(m.from), out = { id: m.id, kind, from: m.from, name: p.name, color: p.color, face: p.face, text: m.text };
    if (kind === 'first') { const l = Bridge.log().filter(w => start(w) >= now - 28 * DAY && start(w) <= now), s = Engine.sets(l, 0, 9e15); return { ...out, title: T('mo_first'), sub: T('mo_28'), rows: [row('mo_days', days(l)), row('upper', s.upper), row('legs', s.legs)] }; }
    const w = Bridge.lastWeek(Engine.weekStart(now) - 1), d = w.n - w.old; return { ...out, title: T('mo_' + m.k), sub: T('mo_week'), rows: [row('mo_days', w.n, d ? T(d > 0 ? 'mo_more' : 'mo_less', { n: Math.abs(d) }) : ''), ...w.rows.slice(0, 2).map(r => ({ name: r.name, value: r.value, diff: r.diff }))] };
  }
  /* A picture of one thing somebody said, to share. */
  const card = (g, json, body, demo) => Reel.card(g, { ...JSON.parse(json), body, demo });
  const message = (from, text) => { const p = person(from); return J({ name: p.name, color: p.color, face: p.face, text, sub: '', rows: [] }); };
  Object.assign(Bridge, { opening, phrase, moment, message, card, hello: k => k.startsWith('hi_') && !!L[k.slice(3)] });
})();
