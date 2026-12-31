/* Status: the character's numbers, and the pages behind each one. */
(function () {
  'use strict';
  const { S, $, esc, rich, n, icon, pic, ring, meter, note, show, routes, acts } = App;
  const COLOR = { strength: 'var(--strength)', cardio: 'var(--cardio)', discipline: 'var(--discipline)' }, title = k => `<h2 class="sec">${T(k)}</h2>`;
  let picked = 'strength';

  /* The daily window. It moves by itself while the page is open. */
  function win(key) { const w = JSON.parse(Bridge.windowAt(key, Date.now())), bar = w.state === 'open'; return `<span class="win ${bar ? '' : 'rested'} ${w.state}" data-win="${key}">${bar ? `<span class="line">${T('window')}${icon('glass')}</span>${meter(w.left)}<small>${esc(w.short)}</small>` : `<span>${esc(w.text).replace('\n', '<br>')}</span>${icon(w.state === 'done' ? 'clock' : 'bed')}`}</span>`; }
  setInterval(() => { if (S.o) document.querySelectorAll('[data-win]').forEach(x => { x.outerHTML = win(x.dataset.win); }); }, 30000);
  function card(s) {
    const timed = s.key !== 'discipline', done = timed && JSON.parse(Bridge.windowAt(s.key, Date.now())).state === 'done';
    return `<a class="tile stat ${s.key} ${picked === s.key ? 'on' : ''}" href="#/fit/${s.key}"><span class="line"><span><b>${T('s_' + s.key)}</b>${esc(s.levelText)}</span>${ring(s.ring, s.key, done ? 'var(--cream)' : '')}</span>${timed ? win(s.key) : ''}</a>`;
  }
  const facts = (t, rows) => `<b>${esc(t)}</b>${rows.map(r => `<span>${esc(r)}</span>`).join('')}`;

  function home() {
    const o = S.o, mood = App.phone.moods()[0], face = mood && mood.mood >= 0 ? { ...S.profile.face, mood: mood.mood } : S.profile.face, good = mood ? ['md_pump', 'md_fed'].includes(mood.key) : ['fit', 'fire', 'new'].includes(o.status);
    show(`<div class="top"><button class="grow" data-act="go" data-to="me" aria-label="${esc(S.profile.name)}. ${T('pf_open')}"><h1>${esc(S.profile.name)}${S.demo ? `<i class="tag">${T('demo')}</i>` : ''}</h1><span class="${good ? 'good' : 'warn'}">${esc(mood ? mood.text : o.statusText)}</span></button>${App.chatButton()}<button data-act="go" data-to="me" aria-hidden="true" tabindex="-1">${pic(face, 56)}</button></div>
      <div class="page cols">${S.notice ? `<div class="wide">${note(S.notice)}</div>` : ''}<section>${title('fitness')}${o.stats.map(card).join('')}</section>
      <section>${title(App.eats() ? 'nutrition' : 'bodyOnly')}<a class="tile facts ${picked === 'body' ? 'on' : ''}" href="#/fit/body">${facts(o.build.title, o.build.rows)}</a>${App.eats() ? `<a class="tile facts" href="#/food">${facts(T('cal'), [T(App.diary.balance())])}</a>` : ''}
      ${title('yourWeek')}<div class="pair"><div class="tile"><b>${T('skip')}</b><div class="dumbs" role="img" aria-label="${o.skip} / 5">${[1, 2, 3, 4, 5].map(i => `<span class="${i <= o.skip ? 'lit' : ''}">${icon('train')}</span>`).join('')}</div><p class="dim">${esc(o.skipText)}</p></div>
      <div class="tile"><b>${T('streak')}</b><p>${esc(o.streak)}</p><div class="days" aria-hidden="true">${o.days.map(d => `<i class="${d ? 'lit' : ''}"></i>`).join('')}</div></div></div></section></div>`, 'dark');
  }

  /* ---------- charts ---------- */
  /* One line. Move over it, or use the arrow keys, to read each point. */
  const lines = {};
  function line(id, points, color, max, read, tight) {
    const W = 600, H = 200, L = 34, R = 10, hi = Math.max(...points.map(p => p.v)), min = Math.min(...points.map(p => p.v)), room = Math.max(1, (hi - min) * .25), top = max || (tight ? hi + room : hi * 1.120), low = tight ? min - room : max ? 0 : Math.max(0, Math.min(...points.map(p => p.v)) - top * .15), x = i => points.length < 2 ? (W + L) / 2 : L + (W - L - R) * i / (points.length - 1), y = v => 10 + (H - 20) * (1 - (v - low) / (top - low || 1)), ticks = max ? [0, 20, 40, 60, 80, 100] : [low, (low + top) / 2, top], last = points.length - 1;
    lines[id] = { points, x, y, read, W };
    return `<div class="read"><span class="dim" id="${id}-l">${esc(points[last].label)}</span><b id="${id}-v" style="color:${color}">${esc(read(points[last]))}</b></div><svg class="chart" id="${id}" data-line="${id}" tabindex="0" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(points.map(p => `${p.label}: ${read(p)}`).join('. '))}">${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="#2b2833"/><text x="0" y="${y(v) + 5}">${n(v)}</text>`).join('')}<polyline points="${points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}" fill="none" stroke="${color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><line class="cx" x1="${x(last)}" x2="${x(last)}" y1="10" y2="${H - 10}" stroke="#fff" stroke-opacity=".35"/><circle class="cd" cx="${x(last)}" cy="${y(points[last].v)}" r="6" fill="#fff" stroke="#17151e" stroke-width="2"/></svg><div class="read dim"><span>${esc(points[0].label)}</span><span>${esc(points[last].label)}</span></div>`;
  }
  function pick(el, i) { const c = lines[el.dataset.line], p = c.points[i = Math.max(0, Math.min(c.points.length - 1, i))]; el.dataset.at = i; for (const a of ['x1', 'x2']) $('.cx', el).setAttribute(a, c.x(i)); $('.cd', el).setAttribute('cx', c.x(i)); $('.cd', el).setAttribute('cy', c.y(p.v)); $(`#${el.id}-l`).textContent = p.label; $(`#${el.id}-v`).textContent = c.read(p); }
  const weekAt = (el, i) => { const w = S.o.weeks[i = Math.max(0, Math.min(S.o.weeks.length - 1, i))]; el.dataset.at = i; $('#wl').textContent = T('weekOf', { d: w.label }); $('#wu').textContent = w.upper; $('#wd').textContent = w.legs; el.querySelectorAll('g').forEach((g, j) => { g.style.opacity = i === j ? 1 : .6; }); };
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest('.chart'); if (!el) return; const r = el.getBoundingClientRect(), at = (e.clientX - r.left) / r.width;
    if (el.dataset.line) { const c = lines[el.dataset.line]; let best = 0; c.points.forEach((p, i) => { if (Math.abs(c.x(i) - at * c.W) < Math.abs(c.x(best) - at * c.W)) best = i; }); pick(el, best); } else if (el.id === 'weeks') weekAt(el, Math.floor(at * S.o.weeks.length));
  });
  document.addEventListener('keydown', e => { const el = e.target.closest && e.target.closest('.chart'), d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!el || !d) return; e.preventDefault(); const size = el.dataset.line ? lines[el.dataset.line].points.length : S.o.weeks.length, i = (el.dataset.at == null ? size - 1 : +el.dataset.at) + d; el.dataset.line ? pick(el, i) : weekAt(el, i); });
  App.line = line;

  const back = (to, light) => `<a class="back ${light ? 'ink' : ''}" href="#/${to}">${icon('left')}${T('back')}</a>`; App.back = back;
  function stat(key) {
    const s = S.o.stats.find(x => x.key === key), c = COLOR[key];
    show(`<div class="hero ${key}" style="--c:${c}">${back('fit', true)}<h1>${esc(s.name)}</h1><div class="huge">${Math.round(s.score)}</div><p><b>${esc(s.levelText)}${key === 'discipline' ? '' : `. ${T('window')}: ${esc((t => t.charAt(0).toLowerCase() + t.slice(1))(JSON.parse(Bridge.windowAt(key, Date.now())).short))}`}</b></p></div>
      <div class="page cols ${key}" style="--c:${c}"><section><div class="card"><h3 class="tint">${esc(s.nextTitle)}</h3><p>${esc(s.next.text)}</p>${s.next.plan.map(l => `<div class="kv"><span>${esc(l.title)}</span><b>${esc(l.value)}</b></div>`).join('')}</div>
      <div class="card"><h3>${T('trend')}</h3>${line('trend', s.trend.map(p => ({ label: p.label, v: p.value })), c, 100, p => String(Math.round(p.v)))}</div></section>
      <section>${s.facts.length ? `<div class="card"><h3>${T('lifts')}</h3>${s.facts.map(f => `<div class="kv ${f.off ? 'off' : ''}"><span><b>${esc(f.title)}</b>${f.sub ? `<small>${esc(f.sub)}</small>` : ''}</span><strong class="loud">${esc(f.value)}</strong></div>`).join('')}</div>` : ''}<div class="how"><h3>${T('how')}</h3><p>${rich(s.how)}</p><p>${T('how_w')}</p></div></section></div>`);
  }
  function body() {
    const o = S.o, w = o.weeks, W = 600, top = Math.max(1, ...w.map(x => x.upper)), low = Math.max(1, ...w.map(x => x.legs)), k = 250 / (top + low), zero = 5 + top * k, step = W / w.length;
    show(`<div class="page">${back('fit')}<h1 class="loud big">${esc(o.build.title)}</h1><p class="lead">${esc(o.build.text)}</p><p class="dim">${esc(o.build.split)}</p>
      <div class="card"><p class="dim" id="wl"></p><p class="loud two-n"><span style="color:var(--strength)">${T('upper')} <span id="wu"></span></span><span style="color:var(--cardio)">${T('legs')} <span id="wd"></span></span></p>
      <svg class="chart" id="weeks" tabindex="0" viewBox="0 0 ${W} 262" role="img" aria-label="${esc(w.map(x => `${x.label}: ${x.upper}, ${x.legs}`).join('. '))}">${w.map((x, i) => `<g><rect x="${i * step}" y="0" width="${step}" height="262" fill="transparent"/><rect x="${i * step + 3}" y="${zero - x.upper * k - 1}" width="${step - 6}" height="${x.upper * k}" fill="var(--strength)"/><rect x="${i * step + 3}" y="${zero + 1}" width="${step - 6}" height="${x.legs * k}" fill="var(--cardio)"/></g>`).join('')}<line x1="0" x2="${W}" y1="${zero}" y2="${zero}" stroke="#f6f1f4"/></svg><div class="read dim"><span>${esc(w[0].label)}</span><span>${T('now')}</span></div></div><p class="dim">${T('splitHow')}</p></div>`); weekAt($('#weeks'), w.length - 1);
  }
  routes.fit = page => { if (COLOR[page]) { picked = page; stat(page); } else if (page === 'body') { picked = 'body'; body(); } else home(); };
})();
