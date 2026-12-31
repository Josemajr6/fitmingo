/* Missions: trainers, rewards and messages. quests.js and inbox.js own the rules; this draws them and keeps what was read. */
(function () {
  'use strict';
  const { S, J, $, esc, icon, src, pic, bust, meter, store, load, keep, sound, show, routes, acts, go, render, choose, sheet, heading: bar, note } = App, NIGHT = '#0b0a10';

  /* ---------- the phone ---------- */
  const phone = App.phone = (function () {
    let people = [], list = [], moods = [], kept = null, fresh = false, typing = null;
    const save = () => keep('sc_phone', kept), isNew = m => !kept.seen.includes(m.id);
    function open() { const old = S.demo ? null : load('sc_phone'); kept = { seen: [], told: [], answers: {}, times: {}, ...old }; if (!S.demo && !kept.joined) { kept.joined = Date.now(); kept.said = ''; } fresh = !old; typing = null; list = []; }
    function refresh() {
      const now = Date.now(), meal = App.eats() && App.diary.last() || 0; people = JSON.parse(Bridge.people()); quests.refresh();
      if (S.prefs.coach) kept.said = Bridge.tell(kept.said || '', now, S.draft ? J(S.draft) : '', kept.joined || 0); list = JSON.parse(Bridge.inbox(now, meal, S.prefs.hungry && App.eats(), S.prefs.missions, kept.said || '', kept.joined || 0)); moods = JSON.parse(Bridge.moods(now, App.diary.hunger(), meal, S.profile.sex || 'm'));
      if (fresh && list.length) { fresh = false; kept.seen = list.filter(m => m.t < now - 2 * 864e5).map(m => m.id); kept.told = kept.seen.slice(); }
      const ids = new Set(list.map(m => m.id)); if (ids.size) { kept.seen = kept.seen.filter(x => ids.has(x)); kept.told = kept.told.filter(x => ids.has(x)); for (const k in kept.answers) if (!ids.has(k)) delete kept.answers[k]; } save(); announce();
    }
    /* The newest message nobody was told about, once, as a browser notification. */
    function announce() { if (S.demo || App.path()[1] === 'inbox' || !App.canPush()) return; /* mid-workout, only what is about it */ const now = list.filter(m => isNew(m) && !kept.told.includes(m.id) && Bridge.rings(m.id, !!S.draft)); if (!now.length) return; kept.told.push(...now.map(m => m.id)); save(); const m = now[now.length - 1]; sound('message'); App.push(m.from, '', m.text, 'quest/inbox/' + m.from); }
    const thread = who => list.filter(m => m.from === who);
    /* A chat in order. An answer goes where it was sent, never in between older messages. */
    const lines = who => thread(who).flatMap(m => [{ m, t: m.t }, ...(m.replies[kept.answers[m.id]] ? [{ m, t: kept.times[m.id] || m.t + 1, mine: true }] : [])]).sort((a, b) => a.t - b.t);
    function reply(id, i) { if (kept.answers[id] != null) return; kept.answers[id] = i; kept.times[id] = Date.now(); typing = id; save(); sound('reply'); render(); setTimeout(() => { if (typing === id) { typing = null; sound('message'); if (App.path()[2]) render(); } }, 1300); }
    /* What your trainer has to say on the whole screen now, from moment.js. Shown once; the first one also counts for that week's. */
    const moment = () => S.draft || !S.prefs.coach ? null : JSON.parse(Bridge.moment(kept.said || '', Date.now(), J(kept.shown || []), S.demo)), dismiss = m => { kept.shown = [...(kept.shown || []), m.id, ...(m.kind === 'first' ? list.filter(x => x.id[0] === 'k').map(x => x.id) : [])].slice(-20); kept.seen.push(m.id); kept.told.push(m.id); save(); App.nav(); };
    return { moment, dismiss, said: () => kept.said || '', open, refresh, thread, lines, reply, isNew, people: () => people, person: k => people.find(p => p.key === k), moods: () => moods, all: () => list, unread: () => list.filter(isNew).length, newest: () => [...list].reverse().find(isNew) || list[list.length - 1], read(who) { const now = thread(who).filter(isNew).map(m => m.id); if (now.length) { kept.seen.push(...now); kept.told.push(...now); save(); } }, answer: m => kept.answers[m.id], typing: () => typing };
  })();

  /* The way in from the first screen and from a workout. */
  App.chatButton = disk => { const n = phone.unread(); return `<a class="ib msgs ${disk ? 'disk' : ''}" href="#/quest/inbox" aria-label="${T('inbox')}${n ? '. ' + T('inboxNew', { n }) : ''}">${icon('talk')}${n ? `<b class="cnt">${n}</b>` : ''}</a>`; };

  /* ---------- missions ---------- */
  const quests = App.quests = (function () {
    let state = '', board = null, under = {}, old = null;
    const save = s => { state = s; keep('sc_quests', s); };
    const q = { board: () => board, knows: k => state.includes(`"${k}"`),
      open() { board = old = null; under = S.demo ? {} : load('sc_under') || {}; state = S.demo ? Bridge.questDemo(Date.now()) : load('sc_quests') || ''; },
      refresh() { board = JSON.parse(Bridge.quests(state, Date.now(), J(App.diary.forQuests()))); save(board.state); },
      act(name, id) { save(Bridge.questAct(state, Date.now(), J(App.diary.forQuests()), name, id || '')); phone.refresh(); },
      collect() { const had = new Set(board.prizes.filter(p => p.got).map(p => p.id)), card = board.card; q.act('collect'); return { card, fresh: board.prizes.filter(p => p.got && !had.has(p.id)) }; },
      prize: id => board.prizes.find(p => p.id === id), wears: p => p.got && (p.part ? S.profile.face[p.part] === p.value : p.on),
      locked: (part, value) => board && board.prizes.find(p => p.part === part && p.value === value && !p.got),
      wear(p) {
        if (!p.got) return; if (!p.part) return q.act('wear', p.id); const face = { ...S.profile.face };
        if (face[p.part] === p.value) face[p.part] = under[p.part] != null ? under[p.part] : p.part === 'skin' ? 1 : 0;
        else { if (!board.prizes.some(x => x.part === p.part && x.value === face[p.part])) { under[p.part] = face[p.part] || 0; keep('sc_under', under); } face[p.part] = p.value; }
        S.profile = { ...S.profile, face }; keep('sc_profile', S.profile); App.compute();
      },
      mark() { old = board && board.card; }, moved() { const a = old, b = board && board.card; return a && b && a.coach === b.coach && a.title === b.title ? b.goals.filter((g, i) => g.now > a.goals[i].now) : []; },
      session: () => { const s = Bridge.questSession(state, Date.now()); return s ? JSON.parse(s) : null; }, guest: () => { const d = board && board.prizes.find(p => p.kind === 'duo' && p.on); return d ? phone.person(d.coach).face : null; } };
    return q;
  })();
  const tint = who => (phone.person(who) || {}).color || 'var(--sun)';

  const goal = (g, c) => `<div class="goal" style="--c:${g.gold ? 'var(--sun)' : c}"><span class="dot ${g.gold ? 'gold' : ''} ${g.done ? 'ok' : ''}">${icon(g.gold ? 'medal' : 'check')}</span><div>${g.gold ? `<small class="tint">${T('q_gold')}</small>` : ''}<div class="line"><b>${esc(g.text)}</b><b class="${g.done ? 'tint' : ''}">${g.now} / ${g.goal}</b></div>${meter(g.now / Math.max(1, g.goal))}</div></div>`; App.goal = goal;

  /* A reward as it will look: on your own character, as colors, as a name, or as the guest. */
  function art(p, size) {
    if (p.part) return pic({ ...S.profile.face, ...(p.part === 'ink' ? { top: 1 } : {}), [p.part]: p.value }, size, p.part); /* bare arms show a tattoo */ if (p.kind === 'duo') return pic(phone.person(p.coach).face, size);
    if (p.kind === 'style') return `<span class="face bands" style="--s:${size}px">${p.colors.map(c => `<i style="background:${c}"></i>`).join('')}</span>`; return `<span class="face nick" style="--s:${size}px;--n:${Math.max(...p.name.split(' ').map(w => w.length))}">${esc(p.name)}</span>`;
  }
  const wearText = (p, on) => T(p.part ? (on ? 'pz_off' : 'pz_wear') : on ? 'pz_stop' : 'pz_use');
  const wearButton = p => { const on = quests.wears(p); return `<button class="btn thin ${on ? 'alt' : ''}" data-act="wear" data-id="${p.id}">${wearText(p, on)}</button>`; };

  function briefing(c) {
    const p = phone.person(c.coach), t = p.color, z = quests.prize(c.prize), y = quests.prize(c.also), x = quests.prize(c.extra), win = (p, k, gold) => p ? `<div class="${gold ? 'gold' : ''}">${art(p, 96)}<small>${T(k)}</small><b>${esc(p.name)}</b></div>` : '', dim = k => `<p class="dim">${T(k)}</p>`, main = (k, act, x) => `<button class="btn ${x || ''}" ${x ? '' : `style="background:${t}"`} data-act="${act}">${T(k)}</button>`;
    const does = c.phase === 'offer' ? main('q_accept', 'accept') + dim('q_week') : c.phase === 'over' ? dim('q_over') + main('q_again', 'accept') : c.phase === 'won' ? dim(c.chase ? 'q_chase' : c.goals[c.goals.length - 1].done ? 'q_all' : 'q_won') + main(z ? 'q_claim' : 'q_collect', 'collect') + (c.chase && c.session ? main('q_start', 'session', 'alt') : '')
      : c.session ? main('q_start', 'session') + dim('q_swap') : `<a class="btn" style="background:${t}" href="#/${c.coach === 'tray' ? 'food' : 'train'}">${T(c.coach === 'tray' ? 'go_food' : 'go_train')}</a>`, auto = c.phase === 'on' ? dim('q_auto') : '';
    return `<article class="brief" style="--c:${t}"><header><div><b>${esc(p.name)}</b><span>${T('q_of', { n: c.number })}${c.season > 1 ? '. ' + T('q_season', { n: c.season }) : ''}</span><button class="qhow" data-act="qhow">${icon('ask')}${T('qhBtn')}</button></div>${bust(p.face, '', { say: c.brief })}</header><div class="inside"><h1 class="loud big tint">${esc(c.title)}</h1><p class="lead">${esc(c.brief)}</p>${c.goals.map(g => goal(g, t)).join('')}${auto}
      ${z || x ? `<div class="wins">${win(z, 'pz_win')}${win(y, 'pz_win')}${win(x, 'pz_winG', true)}</div>` : ''}${c.season > 1 ? `<p class="dim">${T(quests.board().prizes.some(y => y.coach === c.coach && !y.got) ? 'pz_left' : 'pz_season', { x: p.name })}</p>` : ''}${c.left ? `<p class="line start tint"><b>${icon('clock')}</b><b>${esc(c.left)}</b></p>` : ''}${does}</div></article>`;
  }
  const how = () => `<ol class="how">${[1, 2, 3, 4].map(i => `<li><span class="loud">${i}</span><span><b>${T('qh' + i)}</b><small>${T(i === 3 && !App.eats() ? 'qh3N' : `qh${i}T`)}</small></span></li>`).join('')}</ol>`;
  const pips = path => `<span class="pips" role="img" aria-label="${path.filter(s => ['gold', 'done'].includes(s.state)).length} / ${path.length}">${path.map(s => `<i class="${s.state}"></i>`).join('')}</span>`;
  /* The food trainer only makes sense for whoever logs meals. */
  const offered = c => App.eats() || c.key !== 'tray' || c.hired;
  /* The rewards of the trainers on offer, and the gold ones. */
  const onShow = b => b.prizes.filter(p => !p.coach || p.got || offered(b.coaches.find(c => c.key === p.coach)));
  const coachTile = c => { const p = phone.person(c.key); return `<a class="coach ${c.hired ? 'on' : ''}" href="#/quest/coach/${c.key}" style="--c:${p.color}"><span class="shot">${c.hired || c.rec ? `<i class="tagline">${T(c.hired ? 'q_yours' : 'q_rec')}</i>` : ''}${bust(p.face, '', { still: true })}</span><span class="who"><strong class="loud">${esc(c.name)}</strong><span>${esc(c.about)}</span>${pips(c.path)}</span></a>`; };
  function sent(t) { const d = App.midnight(Date.now()) - App.midnight(t); return d <= 0 ? App.hour(t) : d < 1.5 * 864e5 ? T('yesterday') : d < 6.5 * 864e5 ? App.words(t, { weekday: 'long' }).replace(/^./, x => x.toUpperCase()) : App.words(t, { day: 'numeric', month: 'short' }); }
  const count = n => n ? `<b class="cnt" aria-label="${T('inboxNew', { n })}">${n}</b>` : '';
  const chatRow = (p, m, n, on) => `<a class="chatrow ${n ? 'new' : ''}" ${on ? 'aria-current="page"' : ''} href="#/quest/inbox/${p.key}">${pic(p.face, 54)}<span><span class="line"><b>${esc(p.name)}</b><small>${sent(m.t)}</small></span><span class="line start"><span class="two-lines">${esc(m.text)}</span>${count(n)}</span></span></a>`;
  function inboxCard() { const m = phone.newest(); if (!m) return `<div class="card">${T('inboxNone')}</div>`; return `<div class="chatcard">${chatRow(phone.person(m.from), m, phone.unread()).replace(/inbox\/\w+"/, 'inbox"')}</div>`; }
  App.jobRow = m => `<div class="job"><div class="line"><b>${esc(m.title)}</b><b>${m.done ? `<span style="color:var(--cardio)">${icon('check')}</span>` : `${m.now} / ${m.goal}`}</b></div>${meter(m.now / Math.max(1, m.goal), m.done ? 'var(--cardio)' : 'var(--sun)')}</div>`;

  function main() {
    shown = null; const b = quests.board(), all = onShow(b), won = all.filter(p => p.got), sec = k => `<h2 class="sec">${T(k)}</h2>`;
    show(`<div class="page wide-page cols quest">${b.card ? `<section class="stick">${briefing(b.card)}</section>` : `<section class="stick intro"><h1 class="loud big">${T('q_pick')}</h1><p class="lead">${T('q_pickT')}</p>${how()}</section>`}
      <section>${sec('q_team')}<div class="coaches">${b.coaches.filter(offered).map(coachTile).join('')}</div>${sec('pz_t')}<a class="tile prizes-row" href="#/quest/prizes"><span class="thumbs">${(won.some(p => p.kind !== 'nick') ? won.filter(p => p.kind !== 'nick').slice(-3) : all.slice(0, 3)).map(p => art(p, 52)).join('')}</span><b>${T('pz_n', { n: won.length, m: all.length })}</b><span class="dim">${icon('next')}</span></a>
      ${sec('inbox')}${inboxCard()}${sec('q_jobs')}<div class="tile jobs"><p>${T('q_jobsT')}</p>${S.o.missions.map(m => `${App.jobRow(m)}<p class="dim">${esc(m.why)}</p>`).join('')}<small class="dim">${T('resets')}</small></div></section></div>`, 'dark');
  }
  function coach(key) {
    const c = quests.board().coaches.find(x => x.key === key); if (!c) return go('quest'); const p = phone.person(key), ic = { gold: 'medal', done: 'check', now: 'quest' };
    show(`<div class="banner" style="--c:${p.color}">${App.back('quest', true)}${bust(p.face, '', { say: c.about })}</div><div class="page even" style="--c:${p.color}"><h1 class="loud big tint">${esc(c.name)}</h1><p class="lead">${esc(c.about)}</p><p class="lead">${esc(c.how)}</p>${c.hired ? `<p class="line start tint"><b>${icon('check')}</b><b>${T('q_yours')}</b></p>` : `<button class="btn" style="background:${p.color}" data-act="hire" data-k="${key}">${T('q_hire')}</button>`}
      <h2 class="sec">${T('q_campaign')}${c.season > 1 ? '. ' + T('q_season', { n: c.season }) : ''}</h2><ol class="steps">${c.path.map((s, i) => `<li class="${s.state}"><span class="loud">${i + 1}</span><span><b>${esc(s.title)}</b><small>${icon('gift')}${esc(s.prize)}</small><small class="${s.golden ? 'got' : ''}">${icon('medal')}${esc(s.extra)}</small></span><span aria-label="${T({ gold: 'q_wonGold', done: 'q_done', now: 'q_now' }[s.state] || 'q_lock')}" role="img">${icon(ic[s.state] || 'lock')}</span></li>`).join('')}</ol></div>`, 'dark deep');
  }
  function prizes() {
    const b = quests.board(), group = (name, list, color) => list.length ? `<h2 class="sec line"><span class="loud" style="color:${color || 'var(--sun)'}">${esc(name)}</span><small>${list.filter(p => p.got).length} / ${list.length}</small></h2><div class="shelf">${list.map(p => `<button class="${p.got ? '' : 'shut'} ${quests.wears(p) ? 'on' : ''}" data-act="prize" data-id="${p.id}"><span class="pz">${art(p, 92)}${p.got ? '' : `<i>${icon('lock')}</i>`}</span><b>${esc(p.name)}</b><small class="${p.got ? '' : 'hide'}">${p.got ? (quests.wears(p) ? icon('check') : '') : T('pz_lock')}</small></button>`).join('')}</div>` : '';
    show(`<div class="page wide-page even">${App.back('quest')}<h1 class="loud big">${T('pz_t')}</h1><div><p class="lead">${T('pz_n', { n: onShow(b).filter(p => p.got).length, m: onShow(b).length })}</p><p class="dim">${T('pz_how')}</p></div>${group(T('pz_golds'), b.prizes.filter(p => !b.coaches.some(c => c.key === p.coach)))}${b.coaches.filter(offered).map(c => group(c.name, b.prizes.filter(p => p.coach === c.key), tint(c.key))).join('')}</div>`, 'dark deep');
  }
  App.prizeSheet = id => { const p = quests.prize(id); sheet(`${bar(T(p.got ? 'pz_t' : 'pz_lock'))}<div class="center">${art(p, 180)}<h2 class="loud big">${esc(p.name)}</h2><p>${esc(p.what)}</p><p class="dim">${esc(p.from)}</p>${p.got ? wearButton(p) : ''}</div>`, 'small prize'); };

  /* The messages app: the one light screen. On a computer the list and the chat share it. */
  const DOODLE = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><path d="M16 30L16 50M24 24L24 56M24 40L56 40M56 24L56 56M64 30L64 50M108 26L140 26L136 66L112 66ZM106 26L142 26M114 26L116 16L132 16L134 26M42 96C52 96 60 112 60 122C60 132 52 138 42 138C32 138 24 132 24 122C24 112 32 96 42 96ZM104 92L92 112L102 112L96 130L112 106L102 106ZM146 160L150 122M150 122C140 114 130 116 126 124M150 122C152 110 144 104 136 104M150 122C160 114 170 116 174 124M150 122C150 110 158 104 166 106M84 158C74 150 70 144 76 140C80 138 84 142 84 144C84 142 88 138 92 140C98 144 94 150 84 158Z" fill="none" stroke="#d7d5de" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>') + '")', LOCK = '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 11h14v9H5zM8 11V7.500a4 4 0 0 1 8 0V11"/></svg>';
  let mark = null, shown = null, picked = 0;
  const chats = who => `<section class="chats"><header><a class="ib" href="#/quest" aria-label="${T('back')}">${icon('back')}</a><h1>${T('inbox')}</h1><span class="ib"></span></header>${phone.people().map(p => ({ p, m: phone.thread(p.key).slice(-1)[0] })).filter(x => x.m).sort((a, b) => b.m.t - a.m.t).map(({ p, m }) => chatRow(p, m, phone.thread(p.key).filter(phone.isNew).length, p.key === who)).join('') || `<p class="empty">${T('inboxNone')}</p>`}</section>`;
  function inbox() { shown = mark = null; show(`<div class="wa">${chats()}<section class="talk" style='background-image:${DOODLE}'></section></div>`, 'light'); }
  function thread(who) {
    const p = phone.person(who), list = phone.thread(who); if (!p) return go('quest/inbox'); const fresh = list.find(phone.isNew), open = [...list].reverse().find(m => m.replies.length), ask = open && phone.answer(open) == null ? open : null, lines = phone.lines(who), quote = m => `<small class="quote">${esc(m.text)}</small>`, last = list[list.length - 1], day = t => App.midnight(t); let before = 0; if (shown !== who) { mark = null; picked = 0; } shown = who; if (fresh) mark = fresh.id; phone.read(who);
    const pill = (t, i) => `<p class="pill">${i || ''}${esc(t)}</p>`, bub = (t, extra, id) => `<div class="bub">${esc(t)}${extra || ''}${id ? `<button class="ib give" data-act="sharesaid" data-id="${esc(id)}" aria-label="${T('mo_shareT')}">${icon('send')}</button>` : ''}</div>`, card = a => a ? `<button class="act" data-act="follow" data-a="${a}"><i>${icon({ missions: 'quest', food: 'food', roast: 'video' }[a] || 'train')}</i><b>${T('go_' + a)}</b></button>` : '';
    show(`<div class="wa has">${chats(who)}<section class="talk" style='background-image:${DOODLE}'><header><a class="ib" href="#/quest/inbox" aria-label="${T('back')}">${icon('back')}</a><h1>${esc(p.name)}</h1>${pic(p.face, 30)}</header><div class="chat">${pill(T('inboxLock'), LOCK)}${lines.map(({ m, t, mine }, n) => { const a = phone.answer(m), head = day(t) === before ? '' : pill(day(t) === day(Date.now()) ? T('today') : sent(t)); before = day(t); return head + (mine ? `<div class="bub mine">${lines[n - 1].m === m ? '' : quote(m)}${esc(m.replies[a])}</div>${phone.typing() === m.id ? `<div class="bub typing"><i></i><i></i><i></i> ${T('typingT')}</div>` : bub(m.retorts[a])}` : `${m.id === mark ? pill(T('inboxFresh')) : ''}${bub(m.text, m === last ? card(m.action) : '', m.share && m.id)}`); }).join('')}${ask ? `<div class="answers">${ask === last ? '' : quote(ask)}${ask.replies.map((r, i) => `<button data-act="reply" data-id="${esc(ask.id)}" data-i="${i}" aria-pressed="${i === picked}"><span>${esc(r)}</span>${i === picked ? `<i role="img" aria-label="${T('sendT')}">${icon('play')}</i>` : ''}</button>`).join('')}</div>` : ''}</div></section></div>`, 'light');
    requestAnimationFrame(() => { const t = $('.talk'); if (t) t.scrollTop = t.scrollHeight; scrollTo(0, document.body.scrollHeight); });
  }
  routes.quest = (page, who) => page === 'coach' ? coach(who) : page === 'prizes' ? prizes() : page === 'inbox' ? (who ? thread(who) : inbox()) : main();

  function won({ card, fresh }) {
    const p = phone.person(card.coach), b = quests.board(), missed = b.prizes.find(x => x.id === card.extra && !x.got); sound('mission');
    sheet(`<div class="wonq" style="--c:${p.color}"><div class="up"><h1 class="loud">${T('q_won')}</h1>${bust(p.face, '', { say: T('q_won'), loud: true })}</div><div class="low"><h2 class="loud big tint">${esc(card.title)}</h2>${fresh.map(z => `<div class="reward">${art(z, 88)}<span><b>${esc(z.name)}</b>${wearButton(z)}</span></div>`).join('') || card.goals.filter(g => !g.gold).map(g => `<p class="line start"><b>${icon('check')}</b><b>${esc(g.text)}</b></p>`).join('')}${card.goals[card.goals.length - 1].done ? `<p class="line start" style="color:var(--sun)"><b>${icon('medal')}</b><b>${T('q_wonGold')}</b></p>` : missed ? `<p class="dim">${T('pz_missed', { x: missed.name })}</p>` : ''}<p class="dim">${esc(b.rank)}. ${T('q_total', { n: b.done, g: b.gold })}</p><button class="btn" style="background:${p.color}" data-act="close">${T('q_next')}</button><button class="btn ghost" data-act="reelnow">${T('makeReel')}</button></div></div>`, 'full', () => { if (App.tab() === 'quest') render(true); });
  }
  Object.assign(acts, {
    qhow: () => sheet(bar(T('qh')) + how(), 'small'),
    accept: () => { quests.act('accept'); sound('mission'); render(); }, collect: () => won(quests.collect()), session: () => { const d = quests.session(); if (d) App.begin(d); }, reply: b => { const i = +b.dataset.i; if (i !== picked) { picked = i; return render(); } picked = 0; phone.reply(b.dataset.id, i); }, prize: b => App.prizeSheet(b.dataset.id),
    hire: async b => { const c = quests.board().card; if (c && ['on', 'won'].includes(c.phase) && await choose(T('q_drop'), [{ text: T('q_change'), bad: true }], T('q_dropT')) !== 0) return; await App.voices([b.dataset.k]); quests.act('hire', b.dataset.k); sound('reply'); go('quest'); },
    wear: b => { const id = b.dataset.id, d = App.up(b); quests.wear(quests.prize(id)); sound('reply'); if (d && d.classList.contains('prize')) { d.close(); render(); App.prizeSheet(id); } else b.outerHTML = wearButton(quests.prize(id)); App.nav(); },
    follow: b => { const a = b.dataset.a; if (a === 'roast') { S.reel = { kind: 'roast' }; go('reel'); } else go({ missions: 'quest', food: 'food' }[a] || 'train'); }, reelnow: b => { App.up(b).close(); S.reel = { kind: 'char' }; go('reel'); }
  });
})();
