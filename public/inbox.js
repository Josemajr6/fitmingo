/* The character's phone: messages and moods. Both are worked out from the log each time, so nothing is stored
   except what was read and answered. An id never changes, and neither does the text picked for it. */
(function () {
  'use strict';
  const J = JSON.stringify, HOUR = 36e5, DAY = 24 * HOUR;
  const PEOPLE = {
    tito: { name: 'coach', face: null, color: '#f0b13f' },
    boss: { name: 'c_boss', face: { cast: 1, skin: 2, hair: 16, hc: 0, make: 4, glasses: 6, top: 11, tc: 6, neck: 1, ear: 2, mood: 9, brow: 0, bg: 6 }, color: '#8eeec3' },
    charly: { name: 'c_charly', face: { cast: 2, skin: 5, hair: 32, hc: 0, beard: 13, top: 4, tc: 1, mood: 3, brow: 2, build: 3, bg: 10 }, color: '#9bdc86' },
    travis: { name: 'c_travis', face: { cast: 3, skin: 1, hair: 39, hc: 2, beard: 14, mark: 11, top: 0, tc: 1, mood: 2, bg: 1 }, color: '#ff8f6b' },
    goran: { name: 'c_goran', face: { cast: 4, skin: 1, hair: 28, hc: 1, beard: 13, top: 7, tc: 6, mood: 1, build: 3, bg: 8 }, color: '#8fd8f0' },
    tony: { name: 'c_tony', face: { cast: 5, skin: 1, hair: 27, hc: 2, top: 12, tc: 5, mood: 9, neck: 1, bg: 3 }, color: '#5cc4b8' },
    tray: { name: 'c_tray', face: { cast: 6, skin: 5, hair: 1, hc: 0, glasses: 4, beard: 15, top: 2, tc: 3, mood: 4, build: 4, bg: 2 }, color: '#ffb46b' },
    luz: { name: 'c_luz', face: { cast: 7, skin: 3, hair: 43, hc: 0, top: 1, tc: 1, ear: 2, mood: 3, make: 1, lid: 3, bg: 4 }, color: '#c3aeff' },
    desk: { name: 'c_desk', face: { cast: 9, skin: 3, hair: 21, hc: 3, ear: 6, top: 10, tc: 2, beard: 1, mood: 3, glasses: 4, bg: 4 }, color: '#b59cff' },
    gran: { name: 'c_gran', face: { cast: 10, skin: 1, hair: 8, hc: 6, glasses: 2, make: 2, top: 14, tc: 5, neck: 3, ear: 1, mood: 0, brow: 0, shape: 2, bg: 0 }, color: '#ff9dc0' } };
  const ms = s => +new Date(s), end = w => ms(w.end_time || w.start_time);
  const stamp = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  const at = (t, h, m) => new Date(t).setHours(h, m || 0, 0, 0);

  function inbox(now, meal, hungry, missions, said, since) {
    const joined = since || 0; // when they started with the app: nothing is dated before
    /* A workout saved just now may end a minute ahead, because its length is rounded. */
    const W = Bridge.log().filter(w => end(w) <= now + 2 * 60000).sort((a, b) => end(a) - end(b)), last = W[W.length - 1], out = [];
    const add = (id, from, t, key, v, action, answers, turn) => { if (t <= now && t >= joined && t > now - 15 * DAY) out.push({ id, from, t, text: Bridge.line(key, turn == null ? Math.floor(t / DAY) : turn, v), action: action || '', replies: answers ? T('a_' + answers).split('|') : [], retorts: answers ? T('r_' + answers).split('|') : [] }); };
    const mon = Engine.weekStart(now), weeks = [Engine.weekStart(mon - DAY), mon];
    if (missions && W.length) for (const from of weeks) {
      /* The jobs of that week, and the workout that finished each one. */
      const week = W.filter(w => ms(w.start_time) >= from && ms(w.start_time) < from + 7 * DAY), before = W.filter(w => ms(w.start_time) < from), k = stamp(from);
      if (!before.length) continue;
      let early = Math.min(from + 9 * HOUR, Math.max(from + 60000, now)); if (early < joined) early = at(joined + DAY, 9); // never on the first day
      Engine.missions(before, from + 1).forEach((m, i) => {
        if (!i && early < from + 7 * DAY) add(`m${k}${m.key}`, 'boss', early + i * 60000 > now ? early : early + i * 60000, 'i_job', { m: T('m_' + m.key, { n: m.goal }) }, 'missions', 'job', Math.floor(from / DAY / 7) + i);
        for (let n = 1; n <= week.length; n++) { const t = end(week[n - 1]), hit = Engine.missions(before.concat(week.slice(0, n)), Math.min(t, from + 7 * DAY - 1)).find(x => x.key === m.key); if (hit && hit.done) { add(`d${k}${m.key}`, 'boss', t + 60000 > now ? now : t + 60000, 'i_done', { m: T('m_' + m.key, { n: m.goal }) }, 'missions', '', Math.floor(from / DAY / 7) + i); break; } }
      });
    }
    /* On the first day only your trainer writes, to say hello. The others turn up little by little. */
    const mine = Bridge.told(said || ''); if (joined && !mine.some(m => m.id === 'h0')) add('h0', Bridge.trainer(joined), joined, 'i_hello', {}, '', '', 0);
    /* Your trainer: coach.js decides and remembers. */
    out.push(...mine.filter(m => m.t <= now && m.t >= joined));
    /* The front desk writes once, after a week away. Your trainer already did on the fourth day. */
    if (last) for (const [days, n] of [[7, 4]]) { const t = at(end(last) + days * DAY, 12); add(`s${stamp(end(last))}${days}`, 'desk', t, 'i_gone' + n, { d: days }, 'train', 'desk'); }
    /* Grandma only cares about food. */
    if (hungry && W.length) { if (!meal) add('g0', 'gran', joined ? at(joined + 2 * DAY, 14) : at(end(last), 14) <= now ? at(end(last), 14) : at(end(last) - DAY, 14), 'i_never', {}, 'food', 'gran'); else add(`g${Math.round(meal / 60000)}h6`, 'gran', Bridge.remindAt(meal), 'n_hungry', {}, 'food', 'gran'); }
    for (const m of Bridge.questMail()) if (m.t <= now && m.t >= joined && m.t > now - 15 * DAY) out.push({ ...m, replies: [], retorts: [] });
    return J(out.sort((a, b) => a.t - b.t || (a.id < b.id ? -1 : 1)));
  }
  const people = () => J(Object.keys(PEOPLE).map(k => ({ key: k, name: T(PEOPLE[k].name), face: PEOPLE[k].face && Face.fix(PEOPLE[k].face), color: PEOPLE[k].color, about: T('ab_' + k) })));

  /* What the character feels now, the strongest two. mood is the face it makes, -1 keeps the person's own. */
  function moods(now, hunger, meal, sex) {
    const W = Bridge.log(), out = [], g = k => T(k + (sex === 'f' && T(k + 'f') !== k + 'f' ? 'f' : '')), add = (key, icon, mood) => out.push({ key, text: g(key), icon, mood });
    if (hunger) add('hungry' + hunger, 'fork.knife', hunger > 1 ? 5 : 2);
    const past = W.map(w => ({ h: (now - end(w)) / HOUR, s: Engine.sets([w], 0, now) })).filter(x => x.h > -.05 && x.h < 60);
    if (past.some(x => x.h < 3 && x.s.legs + x.s.upper >= 6)) add('md_pump', 'bolt.fill', 1);
    else { const sore = past.filter(x => x.h >= 18 && (x.s.legs >= 8 || x.s.legs + x.s.upper >= 18)); if (sore.length) add(sore.some(x => x.s.legs >= 8) ? 'md_legs' : 'md_sore', 'bandage.fill', 9); }
    if (new Date(now).getHours() < 5) add('md_late', 'moon.zzz.fill', 9);
    if (!hunger && meal && now - meal < 3 * HOUR) add('md_fed', 'fork.knife', -1);
    if (W.length && Bridge.state().cardio.weekly < 10) add('md_wind', 'lungs.fill', -1);
    return J(out.slice(0, 2));
  }
  /* Which messages may ring: your trainer, a mission finished and its trainer. The week's verdict has its own notification. The rest wait in the app with the number on top. */
  const rings = (id, training) => training ? id[0] === 'l' : !/^[gmslhk]/.test(id);
  Object.assign(Bridge, { rings, inbox, people, moods });
})();
