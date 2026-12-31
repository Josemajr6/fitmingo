/* Training: routines, the workout under way, exercise pages and saving to Hevy. */
(function () {
  'use strict';
  const { S, J, $, esc, icon, ring, meter, n, unit, parse, load, keep, store, show, routes, acts, go, render, sheet, heading: bar, note, up, choose, figure, about, clock, sound, api } = App, CH = { pink: 'var(--strength)' };
  let rest = null, first = '', templates = null, listNote = '', list = [], picked = [], place = null, end = 0, before = null, said = '', kept = '';
  const live = () => App.path()[1] !== 'edit', cur = () => live() ? S.draft : S.editing;
  const saveDraft = () => { if (S.draft) S.draft.touched = Date.now(); keep('sc_draft', S.draft); }, touch = () => { if (live()) saveDraft(); };
  const ticked = d => d.ex.reduce((k, e) => k + e.sets.filter(s => s.done).length, 0), volume = d => n(d.ex.filter(e => !e.c).flatMap(e => e.sets).filter(s => s.done && s.type !== 'warmup').reduce((k, s) => k + (parse(s.a) || 0) * (parse(s.b) || 0), 0));
  const pause = s => s === 0 ? T('restOff') : s < 60 ? `${s} s` : s % 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s / 60} min`;

  /* The way Hevy writes a length of time: 13s, 2min 30s, 1h 3min 5s. */
  const span = (ms, exact = true) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return [h ? `${h}h` : '', m || h || !exact ? `${m}min` : '', exact ? `${s % 60}s` : ''].filter(Boolean).join(' '); };

  /* ---------- routines ---------- */
  function pick() {
    show(`<div class="page wide-page"><div class="line"><h1 class="loud big">${T('train')}</h1>${S.demo ? `<i class="tag">${T('demo')}</i>` : `<button class="ib" data-act="refresh" aria-label="${T('refresh')}">${icon('sync')}</button>`}</div>${S.notice ? note(S.notice) : ''}<div class="twotiles"><button data-act="empty" style="background:var(--discipline)">${icon('train')}<strong class="loud">${T('emptyW')}</strong></button><button data-act="newroutine" style="background:var(--cardio)">${icon('plus')}<strong class="loud">${T('newRoutine')}</strong></button></div><h2>${T('myRoutines')}</h2>
      <div class="routines">${S.routines.map((r, i) => `<div class="card"><div class="line top-line"><button data-act="routine" data-i="${i}"><strong class="loud">${esc(r.title)}</strong><span class="dim two-lines">${esc(r.exercises.map(e => Exercises.name(e.title)).join(', '))}</span></button><button class="ib" data-act="rmenu" data-i="${i}" aria-label="${esc(r.title)}, ${T('more')}">${icon('more')}</button></div><div class="figs">${r.exercises.slice(0, 4).map(e => figure(e.title, 58)).join('')}</div><button class="btn" style="background:${CH.pink}" data-act="start" data-i="${i}">${T('startRoutine')}</button></div>`).join('')}</div>${S.routines.length ? '' : `<p class="dim">${T('noRoutines')}</p>`}</div>`);
  }
  function routinePage(i) {
    const r = S.routines[i], d = JSON.parse(Bridge.routineEdit(J(r))), line = (s, x) => [s.a ? `${s.a} ${x.c ? (x.only === 'a' ? 's' : 'min') : unit()}` : '', s.b ? (x.c ? `${s.b} km` : x.only === 'b' ? `${s.b} reps` : s.b) : ''].filter(Boolean).join(x.c ? ', ' : ' × ') || '–';
    sheet(`${bar(r.title, `<button class="ib" data-act="rmenu" data-i="${i}" aria-label="${T('more')}">${icon('more')}</button>`)}<button class="btn" style="background:${CH.pink}" data-act="start" data-i="${i}">${T('startRoutine')}</button>${d.ex.map(x => `<button class="exline" data-act="how" data-title="${esc(x.title)}">${figure(x.title, 60)}<span><b>${esc(Exercises.name(x.title))}</b>${x.sets.map((s, k) => `<small class="dim">${k + 1}.  ${esc(line(s, x))}</small>`).join('')}</span></button>`).join('')}`);
  }

  /* ---------- the exercise block, in a live workout and in the routine editor ---------- */
  /* Gold medals, worked out from the ticked sets each time. */
  let won = {}, fresh = '', turn = null;
  const MEDAL = '<img class="medal" src="/medal.svg" alt="">', count = () => { won = S.draft ? JSON.parse(Bridge.medals(J(S.draft))) : {}; return won; }, medalText = k => T(k === 1 ? 'md_n1' : 'md_n', { n: k });
  function kind(x, e, s, i, on) {
    const label = `${Exercises.name(x.title)}, ${T('set')} ${i + 1}`, m = on && won[e + '.' + i], k = x.sets.slice(0, i + 1).filter(y => y.type !== 'warmup').length;
    return m ? `<button class="kind gold ${fresh === e + '.' + i ? 'new' : ''}" data-act="medal" data-e="${e}" data-s="${i}" aria-label="${esc(label)}, ${T('md_new')}">${MEDAL}</button>` : `<button class="kind ${s.type}" data-act="setmenu" data-e="${e}" data-s="${i}" aria-label="${esc(label)}, ${T('t_' + s.type)}">${s.type === 'normal' ? k : T('tl_' + s.type)}</button>`;
  }
  function paint() { count(); document.querySelectorAll('.live .kind').forEach(b => { const { e, s } = b.dataset, x = S.draft.ex[e]; if (x && x.sets[s]) b.outerHTML = kind(x, e, x.sets[s], +s, true); }); fresh = ''; }
  /* As in Hevy: the exercise on top, and each record it broke in turn. */
  function boast(list) {
    clearInterval(turn); if ($('#won')) $('#won').remove(); let i = 0; const d = document.createElement('div'), put = () => { d.querySelector('strong').innerHTML = `${MEDAL}${esc(list[i].name)} - ${esc(list[i].text)}`; };
    d.id = 'won'; d.setAttribute('role', 'status'); d.innerHTML = `${figure(list[0].title, 44)}<span><b>${esc(Exercises.name(list[0].title))}</b><strong></strong></span>`; document.body.append(d); put();
    turn = setInterval(() => { if (++i < list.length && S.draft && !S.folded) put(); else { clearInterval(turn); d.remove(); } }, 1700);
  }
  const goldSheet = (list, title) => sheet(`${bar(T('md_new'))}<p class="dim">${esc(title)}</p>${list.map(m => `<div class="goldrow">${MEDAL}<span>${esc(m.name)}</span><b>${esc(m.text)}</b><em>↑ ${esc(m.up)}</em></div>`).join('')}<small class="dim">${T('recNote')}</small>`);
  function block(x, e, on) {
    const name = Exercises.name(x.title), A = x.only !== 'b', B = x.only !== 'a', la = x.c ? T(x.only === 'a' ? 'secs' : 'minutes') : unit(), lb = x.c ? T('km') : T('reps'), notes = on || !(x.pinned || []).length; let k = 0;
    return `<section class="ex ${on ? 'live' : ''}"><div class="line"><button class="exname" data-act="how" data-title="${esc(x.title)}">${figure(x.title, 48)}<b>${esc(name)}</b></button><button class="ib" data-act="exmenu" data-e="${e}" aria-label="${esc(name)}, ${T('more')}">${icon('more')}</button></div>
      <div class="chips">${!on && S.editing && S.editing.past ? '' : `<button data-act="exrest" data-e="${e}">${icon('clock')}${x.rest ? T('restOf', { t: pause(x.rest) }) : T('restOff')}</button>`}${notes && x.note == null || notes && x.note === '' && !x.noting ? `<button data-act="exnote" data-e="${e}">${icon('pencil')}${T('note')}</button>` : ''}</div>${(x.pinned || []).map(p => `<p class="dim">${esc(p)}</p>`).join('')}${notes && (x.note || x.noting) ? `<textarea class="in" rows="2" maxlength="500" data-e="${e}" data-f="note" placeholder="${T('notePh')}" aria-label="${T('note')}">${esc(x.note)}</textarea>` : ''}
      <div class="row h" aria-hidden="true"><span>${T('set')}</span>${on ? `<span>${T('prev')}</span>` : '<span></span>'}${A ? `<span>${la}</span>` : ''}${B ? `<span>${lb}</span>` : ''}${on ? '<span></span>' : ''}</div>${x.sets.map((s, i) => { if (s.type !== 'warmup') k++; const label = `${name}, ${T('set')} ${i + 1}`, f = (key, l) => `<input class="in num" inputmode="decimal" maxlength="7" data-e="${e}" data-s="${i}" data-f="${key}" value="${esc(s[key])}" ${on && !s.done && !s.own ? 'data-ghost' : ''} aria-label="${esc(label)}, ${l}">`; return `<div class="row ${s.done ? 'done' : ''}">${kind(x, e, s, i, on)}<span class="prev">${on ? esc(s.prev || '–') : ''}</span>${A ? f('a', la) : ''}${B ? f('b', lb) : ''}${on ? `<button class="tick" data-act="tick" data-e="${e}" data-s="${i}" aria-pressed="${s.done}" aria-label="${esc(label)}">${icon('check')}</button>` : ''}</div>`; }).join('')}
      <button class="btn thin alt" data-act="addset" data-e="${e}">${icon('plus')}${T('addSet')}</button></section>`;
  }
  const blocks = (d, on) => { if (on) count(); return d.ex.map((x, e) => block(x, e, on)).join(''); };
  function active() {
    const d = S.draft;
    show(`<div class="page slim"><div class="livehead"><div class="livetop"><button class="ib disk" data-act="fold" aria-label="${T('fold')}">${icon('down')}</button><b class="grow">${T('session')}</b><span id="talk">${App.chatButton(true)}</span><button class="ib disk" data-act="timer" aria-label="${T('timerT')}">${icon('clock')}</button><button class="btn thin" style="background:${CH.pink}" data-act="finish">${T('finish')}</button></div><div class="nums"><button data-act="duration" aria-label="${T('editDur')}"><small>${T('dur')}</small><b id="clock" style="color:var(--cardio)">${span(Date.now() - d.start)}</b></button><span><small>${T('volume')}</small><b id="vol">${volume(d)} ${unit()}</b></span><span><small>${T('setsN')}</small><b id="cnt">${ticked(d)}</b></span><button class="thumb" data-act="muscles" aria-label="${T('muscleT')}" id="thumb"></button></div></div><div id="warn"></div><h1 class="loud">${esc(d.title)}</h1>${blocks(d, true)}<button class="btn" style="background:${CH.pink}" data-act="addex">${icon('plus')}${T('addEx')}</button><button class="btn ghost bad" data-act="discard">${T('discard')}</button></div>`, 'training'); thumb();
  }
  /* The favourites that are not in yet, or a few classics for whoever has none: one tap adds them. */
  function offers(d) {
    if (d.raw) return ''; if (!list.length) catalog(); const taken = new Set(d.ex.map(x => x.title)), used = list.filter(x => x.used).sort((a, b) => b.used - a.used), show6 = (used.length ? used : JSON.parse(Bridge.starters()).map(t => list.find(x => x.title === t)).filter(Boolean)).filter(x => !taken.has(x.title)).slice(0, 6);
    return show6.length ? `<section class="offers"><h2>${T(used.length ? 'oftenEx' : 'startEx')}</h2>${show6.map(x => `<button class="exline" data-act="offer" data-id="${esc(x.id)}">${figure(x.title, 56)}<span><b>${esc(x.name)}</b><small class="dim">${esc(x.muscleName)}</small></span><i class="plus">${icon('plus')}</i></button>`).join('')}</section>` : '';
  }
  /* When, how long, who sees it and the notes of a past workout. */
  const facts = d => `<textarea class="in" id="pd" rows="2" maxlength="1000" placeholder="${T('descHint')}" aria-label="${T('descName')}">${esc(d.desc || '')}</textarea><div class="card"><label class="kv"><span>${T('whenT')}</span><input class="in" id="ps" type="datetime-local" max="${App.local(Date.now())}" value="${App.local(d.start)}"></label><button class="kv" data-act="pastdur"><span>${T('dur')}</span><b style="color:var(--cardio)">${span(d.mins * 60000, false)}</b></button>${S.demo ? '' : `<label class="kv"><span>${T('visT')}</span><select class="in" id="pv">${d.hidden == null ? `<option value="" selected>${T('visPick')}</option>` : ''}<option value="0" ${d.hidden === false ? 'selected' : ''}>${T('visAll')}</option><option value="1" ${d.hidden ? 'selected' : ''}>${T('visMe')}</option></select></label>`}</div>${d.ask ? `<small class="dim">${T('visWhy')}</small>` : ''}`;
  function editor() {
    const d = S.editing; if (!d) return go('train');
    show(`<div class="page slim"><div class="livetop"><button class="link" data-act="leaveedit">${T('cancel')}</button><h1>${T(d.past ? 'editW' : d.raw ? 'editRoutine' : 'newRoutine')}</h1><button class="btn thin" data-act="saveroutine">${T('save')}</button></div><input class="bigname loud" id="rt" maxlength="80" value="${esc(d.title)}" placeholder="${T(d.past ? 'wname' : 'routineAsk')}" aria-label="${T(d.past ? 'wname' : 'routineName')}">${d.title || d.past ? '' : `<div class="chips" id="names">${T('routineIdeas').split('|').map(n => `<button data-act="named" data-n="${n}">${n}</button>`).join('')}</div>`}<div id="warn"></div>${d.past ? facts(d) : ''}${blocks(d, false)}${offers(d)}<button class="btn" style="background:${CH.pink}" data-act="addex">${icon('plus')}${T(d.raw ? 'addEx' : 'allEx')}</button></div>`);
  }
  routes.train = page => page === 'edit' ? editor() : S.draft && !S.folded ? active() : pick();

  /* The workout under way and the rest timer stay in reach on every screen. */
  App.bar = () => {
    const on = App.tab() === 'train' && live() && S.draft && !S.folded, r = rest && S.draft; $('#bar').innerHTML = (r ? `<div class="restbar"><button data-act="less" aria-label="${T('less15')}">−15</button><span>${T('rest')} <b id="rest">${clock(rest - Date.now() + 999)}</b></span><button data-act="plus" aria-label="${T('more15')}">+15</button><button data-act="skiprest">${T('skipRest')}</button></div>` : '') + (S.draft && !on ? `<div class="under"><button class="back2" data-act="unfold">${icon('up')}<span>${T('inProgress')} <b id="clock2">${span(Date.now() - S.draft.start)}</b><small>${esc(S.draft.title)}</small></span></button><button class="ib" data-act="discard" aria-label="${T('discard')}">${icon('trash')}</button></div>` : '');
  };
  setInterval(() => {
    if (!S.draft) return; const t = span(Date.now() - S.draft.start); for (const x of ['#clock', '#clock2']) if ($(x)) $(x).textContent = t; if (!rest) return;
    if (Date.now() >= rest) { rest = null; sound('rest'); if (navigator.vibrate) navigator.vibrate([120, 60, 120]); App.push('tito', '', `${T('restDone')}. ${T('restNext')}`, 'train'); App.bar(); } else if ($('#rest')) $('#rest').textContent = clock(rest - Date.now() + 999);
  }, 500);
  async function begin(d) { if (S.draft && ticked(S.draft) + S.draft.ex.length > 0) { const x = await choose(T('clashQ'), [{ text: T('backTo') }, { text: T('clashNew'), bad: true }]); if (x == null) return; if (x === 0) { S.folded = false; return go('train'); } } rest = null; S.draft = { ...d, start: Date.now() }; S.folded = false; saveDraft(); App.phone.refresh(); App.nav(); go('train'); }
  App.begin = begin;
  /* Your trainer watches each set. */
  function heard() { App.phone.refresh(); App.nav(); if ($('#talk')) $('#talk').innerHTML = App.chatButton(true); }

  /* ---------- choosing exercises ---------- */
  function catalog() { list = JSON.parse(Bridge.catalog(J(templates || []), J(S.routines), S.demo)); }
  async function loadCatalog() { catalog(); if (S.demo || templates) return; try { templates = await App.pages('exercise_templates', 20); listNote = ''; } catch (e) { listNote = T(e.status === 403 ? 'limited' : 'catFail'); } catalog(); if ($('#xq')) found(); }
  let muscle = '';
  function found() {
    const words = Exercises.norm($('#xq').value).split(/\s+/).filter(Boolean), hit = list.filter(x => (!muscle || x.muscle === muscle) && words.every(w => Exercises.norm(x.name + ' ' + x.title).includes(w))), used = !words.length && !muscle; if (used) hit.sort((a, b) => b.used - a.used);
    $('#xl').innerHTML = `${listNote ? note(listNote) : ''}${hit.slice(0, 150).map(x => `<button class="exline" data-act="pickex" data-id="${esc(x.id)}" aria-pressed="${picked.includes(x.id)}">${figure(x.title, 52)}<span><b>${esc(x.name)}</b><small class="dim">${esc(x.muscleName)}</small></span>${picked.includes(x.id) ? icon('check') : ''}</button>`).join('') || `<p class="dim">${T('noneFound')}</p>`}`; App.watch($('#xl'));
  }
  function picker(at) {
    picked = []; place = at; muscle = ''; if (!list.length) catalog(); const names = [...new Map(list.map(x => [x.muscle, x.muscleName]))].sort((a, b) => a[1].localeCompare(b[1]));
    sheet(`${bar(T(at == null ? 'addEx' : 'replace'))}<input class="in" id="xq" type="search" placeholder="${T('searchEx')}" aria-label="${T('searchEx')}" autocomplete="off"><select class="in" id="xm" aria-label="${T('exercises')}"><option value="">${T('all')}</option>${names.map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select><div id="xl"></div>${at == null ? `<div class="foot"><button class="btn" id="xa" style="background:${CH.pink}" data-act="addpicked" disabled>${T('addEx')}</button></div>` : ''}`, 'tall'); found(); loadCatalog();
  }
  const make = id => { const x = list.find(y => y.id === id); return JSON.parse(Bridge.added(x.id, x.title, x.type || undefined)); };

  /* ---------- one exercise ---------- */
  let page = null;
  function how(title) { const a = about(title), d = JSON.parse(Bridge.detail(title)); page = { a, d, tab: 'tabSum', m: 0 }; sheet('<div id="xp"></div>', 'tall'); exercise(); }
  function exercise() {
    const { a, d, tab } = page, m = d.metrics[page.m], kv = (r) => `<div class="kv"><span>${esc(r.title)}${r.sub ? `<small>${esc(r.sub)}</small>` : ''}</span><b>${esc(r.value)}</b></div>`, stage = a.art && tab !== 'tabHis' ? `<div class="stage"><img src="/moves/${a.art}.webp" alt="${esc(a.name)}"></div>` : '';
    const html = tab === 'tabSum' ? `<p class="dim">${a.muscle ? T('primary', { m: esc(a.muscle) }) : ''}${a.help ? `<br>${T('secondary', { m: esc(a.help) })}` : ''}</p>${m ? `<div class="card">${App.line('exl', m.points.map(p => ({ label: p.label, v: p.v, text: p.text })), 'var(--strength)', 0, p => p.text)}</div><div class="chips">${d.metrics.map((x, i) => `<button data-act="metric" data-i="${i}" aria-pressed="${i === page.m}">${esc(x.name)}</button>`).join('')}</div><div class="card"><h3>${T('records')}</h3>${d.records.map(kv).join('')}</div>${d.sets.length ? `<div class="card"><h3>${T('setRecords')}</h3>${d.sets.map(r => kv({ ...r, title: `${r.title} ${T('reps')}` })).join('')}</div>` : ''}<small class="dim">${T('recNote')}</small>` : `<p class="dim">${d.none}</p>`}`
      : tab === 'tabHis' ? d.sessions.map(s => `<div class="card"><h3>${esc(s.title)}</h3><small class="dim">${esc(s.date)}</small>${s.sets.map(x => `<div class="kv tight"><b>${esc(x.title)}</b><span>${esc(x.value)}</span></div>`).join('')}</div>`).join('') || `<p class="dim">${d.none}</p>` : a.steps.length ? `${a.near ? `<p class="dim">${T('nearNote')}</p>` : ''}<ol class="steps plain">${a.steps.map((s, i) => `<li><span class="loud">${i + 1}</span><span>${esc(s)}</span></li>`).join('')}</ol>` : `<p class="dim">${T('noFigure')}</p>`;
    $('#xp').innerHTML = `${bar(a.name)}<div class="seg">${['tabSum', 'tabHis', 'tabHow'].map(k => `<button data-act="extab" data-k="${k}" aria-pressed="${k === tab}">${T(k)}</button>`).join('')}</div>${stage}${html}`;
  }

  /* ---------- the body ---------- */
  let art = null;
  async function muscles() {
    const v = JSON.parse(Bridge.split(J(S.draft))), top = Math.max(1, ...v.map(x => x.value)), val = Object.fromEntries(v.map(x => [x.key, x.value]));
    sheet(`${bar(T(Bridge.pays() ? 'muscleT' : 'pf_shareM'))}<div class="bodymap" id="bm"></div>${v.map(x => `<div class="job"><div class="line"><b>${esc(x.title)}</b><b>${esc(x.text)}</b></div>${meter(x.value / top, CH.pink)}</div>`).join('') || `<p>${T('muscleNone')}</p>`}<small class="dim">${T('muscleHow')}</small>`);
    draw($('#bm'), val, true);
  }
  async function draw(el, val, names) {
    try { art = art || await (await fetch('/body.json')).json(); } catch (e) { return; } const me = art[S.profile.sex === 'f' ? 'f' : 'm'], top = Math.max(1, ...Object.values(val)); if (!el || !el.isConnected) return;
    el.innerHTML = [['front', 'front'], ['back', 'back2']].map(([k, l]) => `<figure><svg aria-hidden="true"><path d="${me[k].outline}" ${names ? 'fill="none" stroke="#a9a2b1" stroke-width="2"' : 'fill="#5d596b"'}/>${me[k].parts.map(([keys, d]) => { const w = keys ? Math.max(val.full_body || 0, ...keys.split(' ').map(x => val[x] || 0)) : 0; return `<path d="${d}" fill="${names ? '#3b384a' : '#8d8899'}"/>${w ? `<path d="${d}" fill="var(--strength)" fill-opacity="${.3 + .7 * w / top}"/>` : ''}`; }).join('')}</svg>${names ? `<figcaption class="dim">${T(l)}</figcaption>` : ''}</figure>`).join('');
    /* Both views share one scale and stand on the same line. */
    const box = [...el.querySelectorAll('svg')].map(s => s.getBBox()), w = Math.max(...box.map(b => b.width)) + 8, h = Math.max(...box.map(b => b.height)) + 8; el.querySelectorAll('svg').forEach((s, i) => s.setAttribute('viewBox', `${box[i].x - (w - box[i].width) / 2} ${box[i].y + box[i].height + 4 - h} ${w} ${h}`));
  }
  App.drawBody = draw;
  const thumb = () => draw($('#thumb'), Object.fromEntries(JSON.parse(Bridge.split(J(S.draft))).map(x => [x.key, x.value])));

  /* ---------- the session's time ---------- */
  function wheel(min, live, set) {
    const v = Math.min(599, Math.max(live ? 0 : 1, min)), opts = (n, u, on) => Array.from({ length: n }, (_, i) => `<option value="${i}" ${i === on ? 'selected' : ''}>${i} ${u}</option>`).join('');
    const d = sheet(`${bar(T('editDur'))}<div class="two"><label><small class="dim">${T('hoursN')}</small><select class="in" data-h>${opts(10, 'h', Math.floor(v / 60))}</select></label><label><small class="dim">${T('minsN')}</small><select class="in" data-m>${opts(60, 'min', v % 60)}</select></label></div>${live ? '<p class="dim" data-at></p>' : ''}<button class="btn" style="background:var(--cardio)">${T('done')}</button>`, 'small');
    const now = () => +d.querySelector('[data-h]').value * 60 + +d.querySelector('[data-m]').value, say = () => { if (!live) return; const at = new Date(Date.now() - now() * 60000), today = at.toDateString() === new Date().toDateString(); d.querySelector('[data-at]').textContent = `${T(today ? 'began' : 'beganDay', { t: today ? App.hour(+at) : at.toLocaleString(App.locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) })}. ${T('durNote')}`; };
    d.addEventListener('change', say); say(); d.querySelector('.btn').onclick = () => { const x = now(); d.close(); if (x !== v) set(live ? x : Math.max(1, x)); };
  }

  /* ---------- saving, the way Hevy asks ---------- */
  function finish() {
    const d = S.draft, k = ticked(d); if (!k) { $('#warn').innerHTML = note(T('noSets')); scrollTo(0, 0); return; } end = Date.now(); const all = Object.values(count()).flat(), gold = all.filter((x, i) => !all.slice(i + 1).some(y => y.title === x.title && y.key === x.key)), m = Math.min(600, Math.max(1, Math.round((end - d.start) / 60000)));
    sheet(`${bar(T('saveT'))}<input class="in title" id="wt" maxlength="80" value="${esc(d.title)}" aria-label="${T('wname')}"><div class="nums"><span><small>${T('dur')}</small><b id="wd2">${span(m * 60000, false)}</b></span><span><small>${T('volume')}</small><b>${volume(d)} ${unit()}</b></span><span><small>${T('setsN')}</small><b>${k}</b></span></div>${gold.length ? `<div class="card">${gold.length > 1 ? `<h3>${medalText(gold.length)}</h3>` : `<h3>${T('md_n1')}</h3>`}${gold.slice(0, 6).map(m => `<div class="goldrow">${MEDAL}<span><b>${esc(Exercises.name(m.title))}</b><br>${esc(m.name)}</span><b>${esc(m.text)}</b></div>`).join('')}</div>` : ''}<textarea class="in" id="wx" rows="3" maxlength="1000" placeholder="${T('descHint')}" aria-label="${T('descName')}">${esc(d.desc || '')}</textarea>
      <div class="card"><label class="kv"><span>${T('whenT')}</span><input class="in" id="ws" type="datetime-local" max="${App.local(Date.now())}" value="${App.local(d.start)}"></label><button class="kv" data-act="savedur"><span>${T('dur')}</span><b id="wm" data-m="${m}" style="color:var(--cardio)">${span(m * 60000, false)}</b></button></div>${S.demo ? '' : `<fieldset class="card sees"><legend class="hide">${T('visT')}</legend><h3 aria-hidden="true">${T('visT')}</h3>${[['all', 'visAll', 'visAllT'], ['me', 'visMe', 'visMeT']].map(([k, l, t]) => `<label><input type="radio" name="wv" value="${k}" ${S.prefs.sees === k ? 'checked' : ''}><span><b>${T(l)}</b><small>${T(t)}</small></span></label>`).join('')}</fieldset>`}<div class="foot"><div id="serr"></div><button class="btn" style="background:var(--cardio)" data-act="save">${T(S.demo ? 'saveDemo' : 'saveTo')}</button></div>${S.demo ? '' : `<small class="dim">${T('photoNote')}</small>`}
      ${d.ex.map(x => { const c = x.sets.filter(s => s.done).length; return c ? `<div class="exline">${figure(x.title, 48)}<span><b>${esc(Exercises.name(x.title))}</b></span><strong class="loud">${c}</strong></div>` : ''; }).join('')}`, 'save');
  }
  /* What Hevy says about the person's plan; full and plan in bridge.js say what each word means. */
  const paid = () => load('sc_paid') || '', setPaid = p => { store('sc_paid', p); App.plan(); };
  App.plan = () => Bridge.plan(paid(), S.demo);
  /* Asks Hevy. Without permission to read the profile nothing is known; with no connection the last answer stays. */
  App.askPlan = async () => { try { const got = await api('user'); setPaid(got.is_pro === true ? 'pro' : got.is_pro === false ? 'free' : ''); } catch (e) { if (e.status === 403) setPaid(''); } };
  const refused = (e, bad) => T(e.status === 401 ? 'signedOut' : e.status === 400 || e.status === 403 ? bad : e.status === 429 ? 'rate' : bad === 'saveBad' ? 'saveFail' : 'routineFail', { m: e.body && e.body.message || e.status });
  /* A yes from Hevy is not enough: the workout has to be in the list afterwards. */
  async function landed(reply, start, sent) {
    for (let i = 0; i < 2; i++) { if (i) await new Promise(r => setTimeout(r, 2000)); let page; try { page = await api('workouts?page=1'); } catch (e) { return { is: 'unsure' }; } const is = Bridge.landed(J(reply), J(page), start); if (is !== 'no') return { is, ...JSON.parse(Bridge.held(J(reply), J(page), start, J(sent))) }; }
    return { is: 'no' };
  }
  async function save(b) {
    const d = S.draft, title = $('#wt').value.trim() || T('freeName'), sees = S.demo ? 'me' : ($('[name=wv]:checked') || {}).value, hidden = sees === 'me', typed = $('#ws').value, from = typed && typed !== App.local(d.start) ? +new Date(typed) : d.start, mins = Math.min(600, Math.max(1, +$('#wm').dataset.m || 1)); d.desc = $('#wx').value;
    if (!sees) { $('#serr').innerHTML = note(T('visNeed')); $('.sees').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    const body = JSON.parse(Bridge.payload(J(d), title, hidden, from + mins * 60000, from)); b.disabled = true; b.textContent = T('saving'); $('#serr').innerHTML = ''; up(b).classList.add('firm'); if (!S.demo) { S.prefs.sees = sees; App.savePrefs(); }
    const stay = text => { b.disabled = false; b.textContent = T('saveTo'); up(b).classList.remove('firm'); $('#serr').innerHTML = note(text); }; said = '';
    if (!S.demo) {
      let got; try { const reply = await api('workouts', body.send); body.keep.id = Bridge.idOf(J(reply)) || body.keep.id; got = await landed(reply, from, body.keep); if (got.id) body.keep.id = got.id; kept = body.keep.id; } catch (e) { return stay(refused(e, 'saveBad')); }
      if (got.is === 'no') return stay(T('saveGone'));
      const u = S.session && S.session.username; said = [T(got.is === 'unsure' ? 'savedMaybe' : u ? 'savedIn' : 'savedOk', { u }), got.text || '', hidden ? T('savedMe') : ''].filter(Boolean).join(' ');
    }
    before = S.o; S.workouts = [App.slim(body.keep), ...S.workouts].sort((x, y) => new Date(y.start_time) - new Date(x.start_time)); App.saveData(); S.draft = null; rest = null; keep('sc_draft', null); App.quests.mark(); App.compute(); passed();
  }
  function passed() {
    const a = before.stats, b = S.o.stats, lv = b.some((s, i) => s.level > a[i].level), quest = App.quests.moved(), job = S.o.missions.find(m => (before.missions.find(x => x.title === m.title) || { now: 0 }).now < m.now), c = App.quests.board().card; render(true); sound(job && job.done ? 'mission' : 'finish');
    const d = sheet(`<h1 class="loud">${T(lv ? 'levelUp' : 'passed')}</h1>${said ? `<p>${esc(said)}</p><a class="btn ghost" href="${hevyAt('workout', kept)}" target="_blank" rel="noopener">${T('seeHevy')}</a>` : ''}${b.map((s, i) => `<div class="score" style="background:var(--${s.key})"><span><b>${esc(s.name)}</b><span><strong class="loud" data-to="${Math.round(s.score)}">${Math.round(a[i].score)}</strong>${s.score - a[i].score > .05 ? ` <b>+${App.num(s.score - a[i].score)}</b>` : ''}</span>${esc(s.levelText)}</span><span class="disc">${ring(a[i].ring, s.key)}</span></div>`).join('')}${quest.length ? `<div class="card">${quest.slice(0, 2).map(g => App.goal(g, App.phone.person(c.coach).color)).join('')}</div>` : job ? `<div class="card">${App.jobRow(job)}</div>` : ''}<button class="btn" data-act="reelnow">${T('makeReel')}</button><button class="btn ghost" data-act="passedout" data-to="${quest.length ? 'quest' : 'fit'}">${T('close')}</button>`, 'passed');
    setTimeout(() => { d.querySelectorAll('.ring').forEach((r, i) => { r.querySelector('.arc').style.strokeDashoffset = 2 * Math.PI * 31 * (1 - b[i].ring); r.querySelector('rect').setAttribute('transform', `rotate(${b[i].ring * 360} 38 38)`); }); d.querySelectorAll('[data-to]').forEach(x => { if (x.tagName === 'STRONG') x.textContent = x.dataset.to; }); }, 450);
  }

  document.addEventListener('input', e => { const t = e.target, d = t.dataset; if (t.id === 'xq') return found(); if (t.id === 'rt') { S.editing.title = t.value; return; } if (t.id === 'pd') { S.editing.desc = t.value; return; } if (d.e == null || !cur()) return; const x = cur().ex[d.e]; if (d.f === 'note') x.note = t.value; else { x.sets[d.s][d.f] = t.value || (live() ? t.placeholder : ''); if (t.value) { x.sets[d.s].own = true; t.closest('.row').querySelectorAll('[data-ghost]').forEach(i => i.removeAttribute('data-ghost')); } } touch(); if (live() && $('#vol')) $('#vol').textContent = `${volume(S.draft)} ${unit()}`; });
  document.addEventListener('change', e => { const p = e.target, was = S.editing; if (was && p.id === 'ps' && p.value) was.start = Math.min(Date.now(), +new Date(p.value)); if (was && p.id === 'pv') was.hidden = p.value === '' ? null : p.value === '1'; if (e.target.closest('.live .row') && live() && S.draft) paint(); if (e.target.id === 'xm') { muscle = e.target.value; found(); } });
  /* In a workout the proposed number steps aside for the one being typed, and comes back if nothing is. Elsewhere it is selected, so it can also be erased. */
  document.addEventListener('focusin', e => { const t = e.target; if (!t.matches('.row input')) return; if (live() && !S.editing) { t.placeholder = t.value; t.value = ''; } else t.select(); });
  document.addEventListener('focusout', e => { const t = e.target; if (!t.matches('.row input') || !t.placeholder) return; if (!t.value) t.value = t.placeholder; t.placeholder = ''; });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.row input')) { const all = [...document.querySelectorAll('.row input')], x = all[all.indexOf(e.target) + 1]; if (x) x.focus(); else e.target.blur(); } });
  /* ---------- what Hevy offers for each routine and each past workout ---------- */
  /* Is there room for one more routine in the person's plan? */
  async function room() {
    if (S.demo || !Bridge.full(S.routines.length, paid())) return true; await App.askPlan(); if (!Bridge.full(S.routines.length, paid())) return true; // it may have changed since
    if (await choose(T('routineMax', { n: S.routines.length }), [{ text: T('seePro') }], T('routineMaxT')) === 0) open('https://hevy.com/plans', '_blank', 'noopener'); return false;
  }
  const tell = text => choose(text, []);
  async function share(text) { try { if (navigator.share) return await navigator.share({ text }); await navigator.clipboard.writeText(text); tell(T('copied')); } catch (e) { if (e.name !== 'AbortError') sheet(`${bar(T('share'))}<textarea class="in" rows="10" readonly>${esc(text)}</textarea>`); } }
  /* Hevy has no way for other apps to delete, so the person does it there. Only the demo deletes here. True when deleted. */
  const hevyAt = (kind, id) => Bridge.place(kind, id, S.session && S.session.username);
  async function remove(kind, id) {
    if (S.demo) return await choose(T('delDemo'), [{ text: T('del'), icon: 'trash', bad: true }]) === 0;
    const u = S.session && S.session.username; if (await choose(T('delHevy'), [{ text: T('openHevy') }], [T('delHevyT'), u ? T('delWho', { u }) : ''].join(' ').trim()) === 0) { S.away = true; open(hevyAt(kind, id), '_blank', 'noopener'); } return false;
  }
  const four = (a, b, c, d) => [{ text: T(a), icon: 'send' }, ...b, { text: T(c), icon: 'pencil' }, { text: T(d), icon: 'trash', bad: true }];
  async function rmenu(b) {
    const i = b.dataset.i, r = S.routines[i]; if (up(b)) up(b).close(); const k = await choose(r.title, four('shareR', [{ text: T('copyR'), icon: 'copy' }], 'editRoutine', 'delR'));
    if (k === 0) return share(Bridge.shareText(J(r), false)); if (k === 2) return edit(r); if (k === 3) { if (await remove('routine', r.id)) { S.routines.splice(i, 1); App.saveData(); render(); } return; } if (k !== 1 || !await room()) return;
    const title = T('copyOf', { t: r.title }), body = JSON.parse(Bridge.routineBody(Bridge.fork(J(r), title), title));
    if (S.demo) S.routines.unshift(body.keep); else try { await api('routines', body.send); await App.sync(true); } catch (e) { if (e.status === 403 && /limit/i.test(e.body && e.body.message || '')) { setPaid('free'); return tell(T('routineLimit')); } return tell(e.status === 403 ? T('noScope') : refused(e, 'routineBad')); }
    render();
  }
  /* The workout as Hevy keeps it, notes included. This browser only keeps the short version. */
  async function whole(id) { if (S.demo) return J(S.workouts.find(w => String(w.id) === id)); const got = await api('workouts?id=' + encodeURIComponent(id)); return Bridge.named(J(got.workout || got)); }
  async function wmenu(id) {
    const w = S.workouts.find(x => String(x.id) === id); if (!w) return; const k = await choose(w.title, four('shareW', [{ text: T('asRoutine'), icon: 'plus' }, { text: T('copyW'), icon: 'copy' }], 'editW', 'delW'));
    if (k == null) return; if (k === 0) return share(Bridge.shareText(J(w), true)); if (k === 4) { if (await remove('workout', String(w.id))) { S.workouts = S.workouts.filter(x => x !== w); App.saveData(); App.compute(); if (App.path()[1] === 'workout') go('me'); else render(); } return; }
    if (k === 1 && !await room()) return; let raw; try { raw = await whole(id); } catch (e) { return tell(T(e.status === 401 ? 'signedOut' : e.status === 404 ? 'fixGone' : e.status === 429 ? 'rate' : 'fixLoad')); }
    if (k === 2) return begin(JSON.parse(Bridge.again(raw))); S.editing = k === 1 ? JSON.parse(Bridge.fork(raw, '')) : { ...JSON.parse(Bridge.workoutEdit(raw)), past: id }; if (k === 3) S.editing.ask = !S.demo && S.editing.hidden == null; first = J(S.editing); go('train/edit');
  }
  async function savePast(b) {
    const d = S.editing, say = t => { b.disabled = false; b.textContent = T('save'); $('#warn').innerHTML = note(t); scrollTo(0, 0); }; if (!S.demo && d.hidden == null) return say(T('visWhy'));
    const body = JSON.parse(Bridge.workoutBody(J(d), d.title.trim() || T('freeName'), S.demo || d.hidden, d.start, d.mins)); if (!body.keep.exercises.length) return say(T('needEx')); b.disabled = true; b.textContent = T('saving');
    if (!S.demo) try { await api('workouts?id=' + encodeURIComponent(d.past), body.send); } catch (e) { return say(e.status === 404 ? T('fixGone') : e.status === 401 || e.status === 400 || e.status === 403 || e.status === 429 ? refused(e, 'saveBad') : T('fixFail')); }
    S.workouts = S.workouts.map(w => String(w.id) === d.past ? App.slim(body.keep) : w).sort((x, y) => new Date(y.start_time) - new Date(x.start_time)); App.saveData(); S.editing = null; App.compute(); go('me/workout/' + encodeURIComponent(d.past));
  }

  const redraw = () => { touch(); render(); }, edit = r => { S.editing = JSON.parse(Bridge.routineEdit(r ? J(r) : null)); first = J(S.editing); go('train/edit'); };
  Object.assign(acts, {
    medal: b => { const m = won[b.dataset.e + '.' + b.dataset.s]; if (m) goldSheet(m, Exercises.name(m[0].title)); },
    duration: () => wheel(Math.floor((Date.now() - S.draft.start) / 60000), true, m => { S.draft.start = Date.now() - m * 60000; saveDraft(); $('#clock').textContent = span(m * 60000); }),
    savedur: () => wheel(+$('#wm').dataset.m, false, m => { $('#wm').dataset.m = m; $('#wm').textContent = $('#wd2').textContent = span(m * 60000, false); }),
    timer: async () => { const all = [30, 60, 90, 120, 150, 180, 240, 300], i = await choose(T('timerT'), all.map(s => ({ text: pause(s) }))); if (i != null) { rest = Date.now() + all[i] * 1000; App.bar(); } },
    empty: () => begin({ title: T('freeName'), ex: [] }), start: b => { const i = b.dataset.i; if (up(b)) up(b).close(); begin(JSON.parse(Bridge.draft(J(S.routines[i])))); }, routine: b => routinePage(b.dataset.i), newroutine: async () => { if (!await room()) return; edit(null); if (!S.demo && !templates) { await loadCatalog(); if (S.editing && !S.editing.raw && App.path()[1] === 'edit' && !S.editing.ex.length && !S.editing.title) render(); } }, named: b => { S.editing.title = $('#rt').value = b.dataset.n; $('#names').remove(); }, offer: b => { cur().ex.push(make(b.dataset.id)); redraw(); }, editroutine: b => { const i = b.dataset.i; if (up(b)) up(b).close(); edit(S.routines[i]); },
    how: b => how(b.dataset.title), extab: b => { page.tab = b.dataset.k; exercise(); }, metric: b => { page.m = +b.dataset.i; exercise(); }, muscles, fold: () => { S.folded = true; render(true); }, unfold: () => { S.folded = false; go('train'); },
    tick: b => { const x = S.draft.ex[b.dataset.e], s = x.sets[b.dataset.s], row = b.closest('.row'); if (!s.done && !Bridge.ready(x.c, s.a, s.b)) { row.querySelector(`[data-f=${x.only || (x.c ? 'a' : 'b')}]`).focus(); return; } s.done = !s.done; b.setAttribute('aria-pressed', s.done); row.classList.toggle('done', s.done); const id = b.dataset.e + '.' + b.dataset.s; fresh = s.done ? id : ''; paint(); if (s.done && won[id]) boast(won[id]); if (s.done) { sound(won[id] ? 'medal' : 'tick'); App.askPush(); if (x.rest) rest = Date.now() + x.rest * 1000; } $('#warn').innerHTML = ''; $('#cnt').textContent = ticked(S.draft); thumb(); $('#vol').textContent = `${volume(S.draft)} ${unit()}`; saveDraft(); App.bar(); heard(); },
    addset: b => { const x = cur().ex[b.dataset.e], l = x.sets[x.sets.length - 1] || { a: '', b: '' }; x.sets.push({ type: 'normal', prev: '', a: l.a, b: l.b, done: false }); redraw(); },
    exmenu: async b => { const e = +b.dataset.e, d = cur(), x = d.ex[e], i = await choose(Exercises.name(x.title), [{ text: T('howTo'), icon: 'play' }, x.c ? null : { text: T('addWarm'), icon: 'plus' }, { text: T('replace'), icon: 'sync' }, e ? { text: T('up'), icon: 'up' } : null, e < d.ex.length - 1 ? { text: T('down'), icon: 'down' } : null, { text: T('removeEx'), icon: 'close', bad: true }]); if (i === 0) return how(x.title); if (i === 2) return picker(e); if (i === 1) x.sets.unshift({ type: 'warmup', prev: '', a: '', b: '', done: false }); else if (i === 3 || i === 4) { const o = e + (i === 3 ? -1 : 1); [d.ex[e], d.ex[o]] = [d.ex[o], d.ex[e]]; } else if (i === 5) d.ex.splice(e, 1); else return; redraw(); },
    setmenu: async b => { const x = cur().ex[b.dataset.e], k = +b.dataset.s, kinds = ['normal', 'warmup', 'dropset', 'failure'], i = await choose(`${T('set')} ${k + 1}`, [...kinds.map(t => ({ text: T('t_' + t), on: x.sets[k].type === t })), { text: T('removeSet'), icon: 'close', bad: true }]); if (i == null) return; if (i === 4) x.sets.splice(k, 1); else x.sets[k].type = kinds[i]; redraw(); },
    exrest: async b => { const x = cur().ex[b.dataset.e], all = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300], i = await choose(T('rest'), all.map(s => ({ text: pause(s), on: s === x.rest }))); if (i != null) { x.rest = all[i]; redraw(); } }, exnote: b => { cur().ex[b.dataset.e].noting = true; render(); const t = document.querySelector(`textarea[data-e="${b.dataset.e}"]`); if (t) t.focus(); },
    addex: () => picker(null), pickex: b => { const id = b.dataset.id; if (place != null) { const at = place, x = make(id); cur().ex[at] = x; return redraw(); } const on = picked.includes(id); picked = on ? picked.filter(x => x !== id) : [...picked, id]; b.setAttribute('aria-pressed', !on); const c = b.querySelector('svg.i'); if (c) c.remove(); if (!on) b.insertAdjacentHTML('beforeend', icon('check')); const a = $('#xa'); a.disabled = !picked.length; a.textContent = picked.length > 1 ? T('addN', { n: picked.length }) : T(picked.length ? 'add1' : 'addEx'); }, addpicked: () => { cur().ex.push(...picked.map(make)); redraw(); },
    less: () => { rest -= 15000; if (rest < Date.now()) rest = null; App.bar(); }, plus: () => { rest += 15000; App.bar(); }, skiprest: () => { rest = null; App.bar(); }, discard: async () => { if (await choose(T('discardQ'), [{ text: T('discard'), bad: true }]) !== 0) return; S.draft = null; S.folded = false; rest = null; keep('sc_draft', null); render(App.tab() === 'train'); }, finish, save,
    passedout: b => { const to = b.dataset.to; up(b).close(); go(to); }, leaveedit: async () => { if (J(S.editing) !== first && await choose(T('leaveEdit'), [{ text: T('leaveYes'), bad: true }]) !== 0) return; const past = S.editing.past; S.editing = null; go(past ? 'me/workout/' + encodeURIComponent(past) : 'train'); },
    pastdur: () => wheel(S.editing.mins, false, m => { S.editing.mins = m; render(); }), rmenu, wmenu: b => wmenu(b.dataset.id),
    saveroutine: async b => {
      if (S.editing.past) return savePast(b); const d = S.editing, title = d.title.trim(), say = t => { $('#warn').innerHTML = note(t); scrollTo(0, 0); }; if (!title) return say(T('needName')); if (!d.ex.length) return say(T('needEx')); const body = JSON.parse(Bridge.routineBody(J(d), title)); b.disabled = true; b.textContent = T('saving');
      if (!S.demo) try { await api('routines' + (d.raw ? '?id=' + encodeURIComponent(body.keep.id) : ''), body.send); if (!d.raw) await App.sync(true); } catch (e) { b.disabled = false; b.textContent = T('save'); if (!d.raw && e.status === 403 && /limit/i.test(e.body && e.body.message || '')) { setPaid('free'); return say(T('routineLimit')); } return say(e.status === 403 ? T('noScope') : refused(e, 'routineBad')); }
      const i = S.routines.findIndex(r => r.id === body.keep.id); if (i >= 0) S.routines[i] = body.keep; else if (S.demo) S.routines.unshift(body.keep); App.saveData(); S.editing = null; go('train');
    }
  });
  App.leaveTraining = () => { rest = null; S.draft = S.editing = null; templates = null; list = []; listNote = ''; };
})();
