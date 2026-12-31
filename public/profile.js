/* The profile behind the avatar, laid out like Hevy's: weeks, statistics, exercises, bodyweight, calendar and past workouts. */
(function () {
  'use strict';
  const { S, J, $, esc, icon, pic, figure, meter, note, show, routes, acts, render, go, parse, LB, unit } = App;
  const get = (f, ...a) => JSON.parse(Bridge[f](...a)); let kind = 'dur', days = 30, count = 10, query = '';
  const nums = c => `<div class="nums past">${[['pf_time', c.time], ['volume', c.volume], ['setsN', c.sets]].map(([k, v]) => `<span><small>${T(k)}</small><b>${esc(v)}</b></span>`).join('')}</div>`;
  const chips = (act, list, on) => `<div class="chips">${list.map(([k, t]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${k === on}">${esc(t)}</button>`).join('')}</div>`;
  const head = title => `<div class="wide">${App.back('me')}<h1 class="loud big">${esc(title)}</h1></div>`;
  const card = c => `<div class="pastwrap"><button class="ib" data-act="wmenu" data-id="${esc(c.id)}" aria-label="${esc(c.title)}, ${T('more')}">${icon('more')}</button><a class="card past" href="#/me/workout/${encodeURIComponent(c.id)}"><span><b>${esc(c.title)}</b><small class="dim">${esc(c.date)}</small></span>${nums(c)}${c.lines.map(l => `<span class="line start">${figure(l.title, 44)}<span>${esc(l.name)}</span></span>`).join('')}${c.more ? `<small class="dim">${c.more === 1 ? T('pf_more1') : T('pf_more', { n: c.more })}</small>` : ''}</a></div>`;
  const bars = (list, text, full) => list.map(m => `<div class="job"><div class="line"><span>${esc(m.title)}</span><b>${esc(text(m))}</b></div>${meter(full ? m.share / 100 : m.value / list[0].value, 'var(--strength)')}</div>`).join('');

  let shown = null;
  const read = i => { const l = shown.bars.length - 1, b = shown.bars[i = Math.max(0, Math.min(l, i))]; $('#pv-n').textContent = b.text; $('#pv-w').textContent = i === l ? T('pf_week') : T('pf_weekOf', { d: b.label }); document.querySelectorAll('.weekbars button').forEach((x, j) => x.setAttribute('aria-pressed', i === j)); };
  function main() {
    const d = get('profile', Date.now()), list = get('list', 0, count), c = shown = d.charts.find(x => x.key === kind), top = Math.max(1, ...c.bars.map(b => b.v)), me = S.profile;
    show(`<div class="page cols"><section><div class="line">${App.back('fit')}<span class="line start"><button class="ib" data-act="editme" aria-label="${T('pf_edit')}">${icon('pencil')}</button><button class="ib" data-act="settings" aria-label="${T('settings')}">${icon('gear')}</button></span></div>
      <div class="mehead"><button data-act="editme" aria-label="${T('pf_edit')}">${pic(me.face, 88)}</button><div><h1>${esc(me.name)}${S.demo ? `<i class="tag">${T('demo')}</i>` : ''}</h1><div class="nums past"><span><small>${T('pf_workouts')}</small><b>${d.workouts}</b></span><span><small>${T('pf_time')}</small><b>${d.time}</b></span><span title="${T('pf_streak')}"><small>${T('streak')}</small><b>${d.streak}</b></span></div></div></div>
      <div class="line start base"><b class="loud" id="pv-n"></b><span class="dim" id="pv-w"></span></div>
      <div class="weekbars">${c.bars.map((b, i) => `<button data-act="pweek" data-i="${i}" aria-label="${esc(b.label)}: ${esc(b.text)}"><i style="height:${b.v / top * 100}%"></i><small>${i % 3 === 1 ? esc(b.label) : ''}</small></button>`).join('')}</div>${chips('pkind', d.charts.map(x => [x.key, x.name]), kind)}
      <h2 class="gaptop">${T('pf_info')}</h2><div class="tiles">${[['stats', 'stats', 'pf_stats'], ['exercises', 'train', 'exercises'], ['weight', 'scale', 'pf_body'], ['calendar', 'calendar', 'pf_cal']].map(([to, i, t]) => `<a href="#/me/${to}">${icon(i)}<span>${T(t)}</span></a>`).join('')}</div></section>
      <section><h2>${T('pf_workouts')}</h2>${list.map(card).join('') || `<p class="dim">${T('pf_none')}</p>`}${list.length === count && +d.workouts > count ? `<button class="btn alt" data-act="pmore">${T('pf_load')}</button>` : ''}<small class="dim">${T(Bridge.pays() ? 'pf_span' : 'pf_span3')}</small></section></div>`); read(c.bars.length - 1);
  }
  function stats() {
    const d = get('stats', Date.now(), days), none = !d.muscles.length && d.facts[0].value === '0';
    show(`<div class="page cols">${head(T('pf_stats'))}<div class="wide">${chips('pdays', [7, 30, 90].map(n => [String(n), T('pf_d' + n)]), String(days))}</div>${none ? `<p class="dim">${T('pf_empty')}</p>` : `<section><div class="pair">${d.facts.map(f => `<div class="card"><span class="dim">${esc(f.title)}</span><b class="loud">${esc(f.value)}</b></div>`).join('')}</div>
      ${d.best.length ? `<div class="card"><h3>${T('pf_best')}</h3><small class="dim">${T('pf_bestT')}</small>${d.best.map(b => `<button class="exline" data-act="how" data-title="${esc(b.title)}">${figure(b.title, 44)}<span>${esc(b.name)}</span><b>${esc(b.value)}</b></button>`).join('')}</div>` : ''}</section>
      <section>${d.muscles.length ? `<div class="card"><h3>${T(Bridge.pays() ? 'pf_perM' : 'pf_shareM')}</h3><div class="bodymap" id="pm"></div>${bars(d.muscles, m => m.text)}<small class="dim">${T('muscleHow')}</small></div>` : ''}</section>`}</div>`);
    if ($('#pm')) App.drawBody($('#pm'), Object.fromEntries(d.muscles.map(m => [m.key, m.value])), true);
  }
  function rows() {
    const words = Exercises.norm(query).split(/\s+/).filter(Boolean), list = get('used').filter(x => words.every(w => Exercises.norm(`${x.name} ${x.title} ${x.sub}`).includes(w)));
    $('#pl').innerHTML = list.map(x => `<button class="exline" data-act="how" data-title="${esc(x.title)}">${figure(x.title, 54)}<span><b>${esc(x.name)}</b><small class="dim">${esc(x.sub)}</small></span><span class="end"><b>${esc(x.times)}</b><small class="dim">${esc(x.last)}</small></span></button>`).join('') || `<p class="dim">${T(words.length ? 'noneFound' : 'pf_none')}</p>`; App.watch($('#pl'));
  }
  const used = () => { show(`<div class="page">${head(T('exercises'))}<input class="in" id="pq" type="search" placeholder="${T('searchEx')}" aria-label="${T('searchEx')}" value="${esc(query)}" autocomplete="off"><div id="pl"></div></div>`); rows(); };
  document.addEventListener('input', e => { if (e.target.id === 'pq') { query = e.target.value; rows(); } });
  function calendar() {
    show(`<div class="page wide-page">${head(T('pf_cal'))}<div class="months">${get('calendar', Date.now()).map(m => `<section class="card"><div class="line"><h2>${esc(m.name)}</h2><span class="dim">${esc(m.sub)}</span></div><div class="cal">${T('pf_wd').split('|').map(d => `<small class="dim" aria-hidden="true">${d}</small>`).join('')}${m.days.map((d, i) => `<button ${i ? '' : `style="grid-column-start:${m.lead + 1}"`} ${d.ids.length ? `data-act="pday" data-ids="${esc(J(d.ids))}" class="on ${d.today ? 'today' : ''}" aria-label="${d.n} ${esc(m.name)}, ${T('session')}"` : `disabled class="${d.today ? 'today' : ''} ${d.ahead ? 'ahead' : ''}"`}>${d.n}</button>`).join('')}</div></section>`).join('')}</div></div>`);
  }
  function weight() {
    const l = get('weights', J(S.profile)), k = unit() === 'lb' ? LB : 1, now = App.num(S.profile.bw * k);
    show(`<div class="page">${head(T('pf_body'))}<div class="nowkg"><span class="dim">${T('weight')}</span><p class="loud big">${now} ${unit()}</p></div>${l.length > 1 ? `<div class="card">${App.line('kg', l, 'var(--cardio)', 0, p => p.text, true)}</div>` : ''}
      <form class="card" id="wform"><label class="kv"><span>${T('pf_today')} (${unit()})</span><input class="in num" id="wnew" inputmode="decimal" placeholder="${now}" autocomplete="off"></label><div id="werr"></div><button class="btn" style="background:var(--cardio)">${T('pf_weigh')}</button></form>
      ${l.length ? `<div class="card">${l.slice().reverse().slice(0, 30).map(x => `<div class="kv"><span class="dim">${esc(x.label)}</span><b>${esc(x.text)}</b></div>`).join('')}</div>` : ''}<small class="dim">${T('pf_bodyT')}</small></div>`);
  }
  document.addEventListener('submit', e => {
    if (e.target.id !== 'wform') return; e.preventDefault(); const k = unit() === 'lb' ? LB : 1, kg = (parse($('#wnew').value) || 0) / k;
    if (kg < 35 || kg > 250) { $('#werr').innerHTML = note(T('badWeight', { a: Math.round(35 * k), b: Math.round(250 * k) })); return; }
    App.weigh(kg); App.compute(); render();
  });
  /* Logs today's bodyweight, which is also the one the strength score uses. */
  App.weigh = kg => { S.profile = JSON.parse(Bridge.weigh(J(S.profile), kg, Date.now())); App.keep('sc_profile', S.profile); };
  function workout(id) {
    const w = get('workout', id); if (!w) return go('me');
    show(`<div class="page cols"><div class="wide"><div class="line">${App.back('me')}<button class="ib" data-act="wmenu" data-id="${esc(id)}" aria-label="${esc(w.title)}, ${T('more')}">${icon('more')}</button></div><h1 class="loud big">${esc(w.title)}</h1></div><section><p class="dim">${esc(w.date)}</p>${nums(w)}${w.split.length ? `<div class="card"><h3>${T('pf_split')}</h3>${bars(w.split.slice(0, 6), m => m.share + T('pct'), true)}</div>` : ''}</section>
      <section>${w.ex.map(e => `<div class="ex"><button class="exname" data-act="how" data-title="${esc(e.title)}">${figure(e.title, 48)}<b>${esc(e.name)}</b></button><div class="setlist">${e.sets.map(s => `<div><b>${esc(s.title)}</b><span>${esc(s.value)}</span></div>`).join('')}</div></div>`).join('')}</section></div>`);
  }
  routes.me = (page, id) => page === 'stats' ? stats() : page === 'exercises' ? used() : page === 'calendar' ? calendar() : page === 'weight' ? weight() : page === 'workout' ? workout(id) : main();
  Object.assign(acts, {
    pkind: b => { kind = b.dataset.k; render(); }, pdays: b => { days = +b.dataset.k; render(); }, pweek: b => read(+b.dataset.i), pmore: () => { count += 10; render(); },
    pday: async b => { const ids = JSON.parse(b.dataset.ids), i = ids.length === 1 ? 0 : await App.choose(T('pf_workouts'), ids.map(id => { const w = get('workout', id); return { text: `${w.title}, ${w.time}` }; })); if (i != null) go('me/workout/' + encodeURIComponent(ids[i])); }
  });
})();
