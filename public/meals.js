/* Food: the diary, the daily target and the questions behind it. Kept only in this browser. */
(function () {
  'use strict';
  const { S, J, $, esc, icon, pic, meter, n, num, load, keep, store, show, routes, acts, render, sheet, heading: bar, note, up, midnight } = App;
  let meals = [], plan = null, back = 0, form = null, base = null, food = null, ask = null;

  const diary = App.diary = {
    open() { if (S.demo) { plan = { goal: 'gain', fast: false, job: 0, age: 29, cm: 181 }; meals = sample(); } else { const d = load('sc_food') || {}; meals = d.meals || []; plan = d.plan || null; } back = 0; },
    day: t => meals.filter(m => midnight(m.at) === midnight(t)), last: () => { const past = meals.filter(m => m.at <= Date.now()); return past.length ? past[past.length - 1].at : null; },
    target: p => { p = p || plan; if (!p) return null; const me = S.profile; return JSON.parse(Bridge.target(J({ sex: me.sex || 'm', kg: me.bw, age: p.age, cm: p.cm, goal: p.goal, fast: p.fast, job: p.job }), S.hours)); },
    hunger: () => S.prefs.hungry && App.eats() && diary.last() ? Bridge.hunger(diary.last(), Date.now()) : 0, hungerText: k => T('hungry' + k + (S.profile.sex === 'f' ? 'f' : '')),
    /* Where the weight is heading: last week's full days against what the body burns. */
    balance() { const t = diary.target(); if (!t) return 'cal_plan'; const days = [1, 2, 3, 4, 5, 6, 7].map(i => diary.day(midnight(Date.now(), -i))).filter(d => d.length > 1); if (days.length < 3) return 'cal_few'; const eaten = sum(days.flat(), 'kcal') / days.length, burnt = t.live + t.train; return eaten > burnt * 1.05 ? 'cal_gain' : eaten < burnt * .95 ? 'cal_lose' : 'cal_keep'; },
    /* The last days, for the missions. Foods logged within an hour and a half of each other are one meal. */
    forQuests() { const t = diary.target(), days = []; for (let i = 0; i < 16; i++) { const at = midnight(Date.now(), -i), list = diary.day(at); if (!list.length) continue; let k = 0, last = 0; for (const m of list) { if (!last || m.at - last > 54e5) k++; last = m.at; } days.push({ t: at, meals: k, kcal: sum(list, 'kcal'), protein: sum(list, 'protein') }); } return { days, ...(t ? { kcal: t.kcal, protein: t.protein } : {}) }; }
  };
  const sum = (l, k) => l.reduce((a, m) => a + m[k], 0), save = () => { meals.sort((a, b) => a.at - b.at); keep('sc_food', { meals, plan }); App.compute(); };
  const find = q => JSON.parse(Bridge.foods(q)), id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const portion = (f, g) => ({ name: f.name, grams: g, ...Object.fromEntries(['kcal', 'protein', 'carbs', 'fat'].map(k => [k, Math.round(f[k] * g / 100)])) });
  /* A believable week for the demo. Today: breakfast and lunch, so hungry again by now. */
  function sample() {
    const all = find(''), at = (d, h) => { const x = new Date(); x.setDate(x.getDate() - d); return x.setHours(h, 10 + d * 3, 0, 0); }, add = (name, g, t) => { const f = all.find(x => x.name === name[Lang.cur]); return f ? [{ id: id(), at: t, ...portion(f, g) }] : []; };
    const OATS = ['Copos de avena', 'Rolled oats'], MILK = ['Leche entera', 'Whole milk'], BANANA = ['Plátano', 'Banana'], PASTA = ['Pasta cocida', 'Pasta, cooked'], HEN = ['Pechuga de pollo a la plancha', 'Grilled chicken breast'], RICE = ['Arroz blanco cocido', 'White rice, cooked'], late = Date.now() - 7 * 36e5, early = late - 3 * 36e5;
    return [18, 0, 30, -22, 12, 5].flatMap((x, i) => { const d = i + 1, k = 100 + x; return [add(OATS, k, at(d, 8)), add(MILK, 3 * k, at(d, 8)), add(BANANA, 120, at(d, 8)), add(PASTA, 3 * k, at(d, 14)), add(HEN, 2 * k, at(d, 14)), add(RICE, 3 * k, at(d, 21)), add(HEN, 150, at(d, 21))].flat(); })
      .concat(add(OATS, 80, early), add(MILK, 250, early), add(BANANA, 120, early), add(RICE, 250, late), add(HEN, 180, late)).sort((a, b) => a.at - b.at);
  }

  function main() {
    const day = midnight(Date.now(), -back), list = diary.day(day), t = diary.target(), eaten = sum(list, 'kcal'), left = t ? t.kcal - eaten : null, hungry = back ? 0 : diary.hunger(), label = back === 0 ? T('today') : back === 1 ? T('yesterday') : App.words(day, { weekday: 'long', day: 'numeric', month: 'long' });
    const macro = (k, c) => `<div class="card macro" style="--c:${c}"><span class="tint">${T(k)}</span><strong class="loud">${sum(list, k)} g</strong>${t ? `${meter(sum(list, k) / Math.max(1, t[k]))}<small class="dim">${T('ofG', { n: t[k] })}</small>` : ''}</div>`;
    const days = [6, 5, 4, 3, 2, 1, 0].map(i => midnight(Date.now(), -i)), eat = days.map(d => sum(diary.day(d), 'kcal')), top = Math.max(t ? t.kcal * 1.25 : 0, ...eat, 1000), sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + n(Math.abs(v)), why = (a, b, c) => `<div class="kv"><span class="dim">${a}</span><strong class="loud" style="color:${c || 'inherit'}">${b}</strong></div>`;
    show(`<div class="eat"><div class="line"><button class="ib" data-act="day" data-n="1" aria-label="${T('dayBefore')}" ${back >= 60 ? 'disabled' : ''}>${icon('back')}</button><b>${esc(label)}</b><button class="ib" data-act="day" data-n="-1" aria-label="${T('dayAfter')}" ${back ? '' : 'disabled'}>${icon('next')}</button></div>${S.demo ? `<i class="tag dark">${T('demo')}</i>` : ''}<h1><span class="huge">${n(Math.abs(left == null ? eaten : left))}</span> <span>${T(left == null ? 'fdEaten' : left >= 0 ? 'fdLeft' : 'fdOver')}</span></h1>${t ? `<span class="bar ink"><i style="width:${Math.min(100, eaten / t.kcal * 100)}%"></i></span><p>${T('fdOf', { a: n(eaten), b: n(t.kcal) })}</p>` : ''}</div>
      <div class="page cols"><section>${hungry ? `<div class="hungry">${pic({ ...S.profile.face, mood: 2 }, 60)}<span><strong class="loud">${esc(diary.hungerText(hungry))}</strong>${T('hungryT', { n: Math.floor((Date.now() - diary.last()) / 36e5) })}</span></div>` : ''}<button class="btn" style="background:var(--sun)" data-act="addfood">${icon('plus')}${T('addFood')}</button><div class="macros">${macro('protein', 'var(--strength)')}${macro('carbs', 'var(--discipline)')}${macro('fat', 'var(--cardio)')}</div>
      ${list.length ? `<div class="card list">${list.map(m => `<button data-act="meal" data-id="${m.id}"><span><b>${esc(m.name)}</b><small class="dim">${App.hour(m.at)}${m.grams ? `, ${m.grams} g` : ''}</small></span><span>${n(m.kcal)} kcal</span></button>`).join('')}</div>` : `<p class="dim pad">${T('fdNone')}</p>`}</section>
      <section>${t || plan ? '' : `<div class="card"><h2 class="loud big">${T('planAsk')}</h2><p>${T('planAskT')}</p><button class="btn" data-act="plan">${T('planGo')}</button></div>`}
      <div class="card"><div class="line"><h3>${T('fdWeek')}</h3>${t ? `<small class="line start"><i class="goalkey"></i>${T('fdGoalLine')} ${n(t.kcal)}</small>` : ''}</div><div class="week" role="img" aria-label="${days.map((d, i) => `${App.words(d, { weekday: 'long' })}: ${eat[i]} kcal`).join('. ')}">${days.map((d, i) => `<span title="${App.words(d, { weekday: 'long' })}: ${n(eat[i])} kcal"><i style="height:${eat[i] / top * 100}%" class="${i === 6 ? 'now' : ''}"></i><small>${App.words(d, { weekday: 'narrow' })}</small></span>`).join('')}${t ? `<u style="bottom:calc(24px + (100% - 24px) * ${t.kcal / top})"></u>` : ''}</div></div>
      ${t ? `<div class="card"><h3>${T('whyT', { n: n(t.kcal) })}</h3>${why(T('whyLive'), n(t.live))}${why(T('whyTrain', { h: num(S.hours) }), sign(t.train), 'var(--strength)')}${t.change ? why(T(t.held ? 'whyKeep' : { lose: 'whyLose', gain: 'whyGain' }[plan.goal] || 'whyKeep'), sign(t.change), 'var(--cardio)') : ''}<button class="link" data-act="plan">${T('planEdit')}</button></div>` : plan ? `<div class="card"><p>${T('planMinor')}</p><button class="link" data-act="plan">${T('planEdit')}</button></div>` : ''}<small class="dim">${T('foodSrc')}</small></section></div>`);
  }
  routes.food = () => App.eats() ? main() : App.go('fit');

  /* ---------- adding and changing ---------- */
  function results() {
    const q = $('#fq').value.trim(), seen = new Set(), recent = q ? [] : [...meals].reverse().filter(m => !seen.has(m.name) && seen.add(m.name)).slice(0, 8), list = find(q).filter(f => q || !f.treat), row = (act, i, a, b) => `<button data-act="${act}" data-i="${i}"><span><b>${esc(a)}</b></span><small class="dim">${b}</small></button>`;
    $('#fr').innerHTML = `${recent.length ? `<h3>${T('addRecent')}</h3><div class="list">${recent.map(m => row('again', m.id, m.name, `${n(m.kcal)} kcal`)).join('')}</div>` : ''}${list.length ? `<h3>${T('addAll')}</h3><div class="list">${list.map(f => row('food', f.id, f.name, T('per100', { n: Math.round(f.kcal) }))).join('')}</div>` : `<p class="dim">${T('addNothing')}</p>`}`;
  }
  const now = () => back === 0 ? Date.now() : midnight(Date.now(), -back) + 14 * 36e5;
  function mealForm() {
    const x = !form.id, f = (k, u) => `<label class="kv"><span>${T(k)}</span><span><input class="in num" inputmode="numeric" data-meal="${k}" maxlength="5" value="${form[k] || ''}" placeholder="0"> ${u}</span></label>`;
    sheet(`${bar(T(x ? 'addFood' : 'foodName'))}<label class="f">${T('foodName')}<input class="in" data-meal="name" maxlength="60" value="${esc(form.name)}"></label>${base.grams ? f('grams', 'g') : ''}<label class="kv"><span>${T('when')}</span><input class="in" type="datetime-local" data-meal="at" max="${App.local(Date.now())}" value="${App.local(form.at)}"></label><div class="gap"></div>${f('kcal', 'kcal')}${f('protein', 'g')}${f('carbs', 'g')}${f('fat', 'g')}<div id="me"></div><button class="btn" data-act="savemeal">${T(x ? 'add' : 'save')}</button>${x ? '' : `<button class="btn ghost bad" data-act="delmeal">${T('delMeal')}</button>`}`);
  }
  const edit = (m, f) => { form = { protein: 0, carbs: 0, fat: 0, kcal: 0, name: '', at: now(), ...m }; base = { ...form }; food = f || null; mealForm(); };
  document.addEventListener('input', e => {
    if (e.target.id === 'fq') return results(); const k = e.target.dataset.meal; if (!k) return; const v = e.target.value; if (k === 'name') form.name = v; else if (k === 'at') { if (v) form.at = Math.min(Date.now(), +new Date(v)); } else form[k] = Math.min(20000, parseInt(v.replace(/\D/g, ''), 10) || 0);
    /* Another weight of the same food: every number follows. */
    if (k === 'grams') { const m = food ? portion(food, form.grams) : Object.fromEntries(['kcal', 'protein', 'carbs', 'fat'].map(x => [x, Math.round(base[x] * form.grams / base.grams)])); for (const x of ['kcal', 'protein', 'carbs', 'fat']) { form[x] = m[x]; up(e.target).querySelector(`[data-meal=${x}]`).value = m[x] || ''; } }
  });

  /* ---------- a meal in words ---------- */
  let said = null, first = null, wrote = '';
  function told() {
    const g = said;
    sheet(`${bar(T('addFood'))}<div class="total"><b>${esc(g.name)}</b><span class="huge" id="tk">${n(sum(g.items, 'kcal'))}</span><b>kcal</b></div>${g.missing.length ? note(T('wrMissing', { n: esc(g.missing.join(', ')) })) : g.sure === 'low' ? note(T('aiLow')) : ''}<div class="list">${g.items.map((m, i) => `<div class="kv"><span><b>${esc(m.name)}</b><br><small class="dim" id="tk${i}">${n(m.kcal)} kcal</small></span><span style="display:flex;align-items:center;gap:6px;flex:none"><input class="in num" inputmode="numeric" maxlength="4" data-said="${i}" aria-label="${esc(m.name)}, ${T('grams')}" value="${m.grams}"> g <button class="ib" data-act="unsay" data-i="${i}" aria-label="${T('delMeal')}">${icon('close')}</button></span></div>`).join('')}</div><p class="dim">${T('wrCheck')}</p><button class="btn" data-act="addsaid">${T('aiAddAll')}</button><button class="link" data-act="addfood">${T('back')}</button>`, 'tall');
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'wt') { wrote = e.target.value; return; } const i = e.target.dataset.said; if (i === undefined) return;
    const g = Math.min(5000, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0), was = first[i]; said.items[i] = { name: was.name, grams: g, ...Object.fromEntries(['kcal', 'protein', 'carbs', 'fat'].map(k => [k, Math.round(was[k] * g / was.grams)])) };
    $('#tk' + i).textContent = `${n(said.items[i].kcal)} kcal`; $('#tk').textContent = n(sum(said.items, 'kcal'));
  });

  /* ---------- the questions ---------- */
  const steps = () => ['goal', ...(ask.goal === 'keep' ? [] : ['pace']), 'job', 'body', 'done'];
  function question() {
    const all = steps(), at = all[ask.step], pick = (t, sub, c, set) => `<button class="pick" style="background:${c}" data-act="answer" data-set='${J(set)}'><strong class="loud">${T(t)}</strong>${sub ? T(sub) : ''}</button>`, h = k => `<h2 class="loud big">${T(k)}</h2>`, P = 'var(--strength)', M = 'var(--cardio)', L = 'var(--discipline)', Y = 'var(--sun)', t = diary.target(ask);
    const part = (k, c) => `<div class="card macro" style="--c:${c}"><span class="tint">${T(k)}</span><strong class="loud">${t[k]} g</strong></div>`, tall = cm => { if (S.profile.unit !== 'lb') return `${cm} cm`; const i = Math.round(cm / 2.54); return `${Math.floor(i / 12)}′ ${i % 12}″ (${cm})`; }, options = (a, b, v, f) => Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}" ${a + i === v ? 'selected' : ''}>${f(a + i)}</option>`).join('');
    const html = { goal: () => h('qGoal') + pick('gLose', '', P, { goal: 'lose' }) + pick('gKeep', '', M, { goal: 'keep', fast: false }) + pick('gGain', '', Y, { goal: 'gain' }), pace: () => h('qPace') + pick('paceSlow', 'paceSlowT', M, { fast: false }) + pick('paceFast', ask.goal === 'lose' ? 'paceFastL' : 'paceFastG', P, { fast: true }), job: () => h('qJob') + pick('job0', '', L, { job: 0 }) + pick('job1', '', M, { job: 1 }) + pick('job2', '', Y, { job: 2 }),
      body: () => `${h('qBody')}<p class="dim">${T('qBodyT')}</p><div class="pair"><label class="f">${T('age')}<select class="in" id="qa">${options(13, 99, ask.age, x => T('years', { n: x }))}</select></label><label class="f">${T('height')}<select class="in" id="qc">${options(130, 220, ask.cm, tall)}</select></label></div><button class="btn" data-act="nextq">${T('next')}</button>`,
      done: () => `${t ? `<div class="total"><b>${T('planT')}</b><span class="huge">${n(t.kcal)}</span><b>kcal</b></div><div class="macros">${part('protein', P)}${part('carbs', L)}${part('fat', M)}</div>${t.held ? note(T('planHeld')) : ''}<small class="dim">${T('planNote')}</small>` : `${h('planAsk')}<p>${T('planMinor')}</p>`}<button class="btn" data-act="saveplan">${T('save')}</button>` }[at]();
    const d = document.querySelector('dialog.plan'), body = `<div class="line"><button class="ib" data-act="prevq" aria-label="${T(ask.step ? 'back' : 'cancel')}">${icon(ask.step ? 'left' : 'close')}</button><span class="dots">${all.map((_, i) => `<i class="${i <= ask.step ? 'on' : ''}"></i>`).join('')}</span></div>${html}`; if (d) $('.in-sheet', d).innerHTML = body; else sheet(body, 'plan');
  }
  Object.assign(acts, {
    day: b => { back = Math.max(0, back + +b.dataset.n); render(); },
    addfood: () => { sheet(`${bar(T('addFood'))}<label class="f">${T('wrT')}<textarea class="in" id="wt" rows="2" maxlength="600" placeholder="${T('wrHint')}">${esc(wrote)}</textarea></label><small class="dim">${T('wrFrom')}</small><div id="we"></div><button class="btn" style="background:var(--sun)" data-act="say">${T('wrGo')}</button><input class="in" id="fq" type="search" placeholder="${T('addSearch')}" aria-label="${T('addSearch')}" autocomplete="off"><button class="btn alt" data-act="ownfood">${icon('pencil')}${T('addOwn')}</button><div id="fr"></div>`, 'tall'); results(); }, ownfood: () => edit({ name: $('#fq').value.trim() }),
    say: () => { if (!wrote.trim()) return $('#wt').focus(); said = JSON.parse(Bridge.typed(wrote)); first = said.items.slice(); if (said.items.length) told(); else $('#we').innerHTML = note(T('wrNone')); },
    unsay: b => { const i = +b.dataset.i; said.items.splice(i, 1); first.splice(i, 1); if (said.items.length) told(); else acts.addfood(); },
    addsaid: () => { const at = now(); meals = meals.concat(said.items.filter(m => m.kcal > 0 || m.grams > 0).map(m => ({ id: id(), at, ...m }))); wrote = ''; save(); App.sound('tick'); render(); },
    food: b => { const f = find('').find(x => x.id === +b.dataset.i); edit(portion(f, f.grams), f); }, again: b => { const m = meals.find(x => x.id === b.dataset.i); edit({ ...m, id: undefined, at: now() }); }, meal: b => edit(meals.find(m => m.id === b.dataset.id)),
    savemeal: () => { form.name = form.name.trim(); if (!form.name || !(form.kcal > 0)) { $('#me').innerHTML = note(T('needKcal')); return; } const m = { ...form, id: form.id || id() }; if (!m.grams) delete m.grams; meals = meals.filter(x => x.id !== m.id).concat(m); save(); App.sound('tick'); render(); },
    delmeal: async () => { if (await App.choose(T('removeQ'), [{ text: T('delMeal'), bad: true }]) !== 0) return; meals = meals.filter(m => m.id !== form.id); save(); render(); },
    plan: () => { ask = { goal: 'keep', fast: false, job: 0, age: 30, cm: 175, ...plan, step: 0 }; question(); }, answer: b => { Object.assign(ask, JSON.parse(b.dataset.set)); ask.step++; question(); }, prevq: b => { if (!ask.step) return up(b).close(); ask.step--; question(); }, nextq: () => { ask.age = +$('#qa').value; ask.cm = +$('#qc').value; ask.step++; question(); }, saveplan: () => { const { step, ...p } = ask; plan = p; save(); render(); }
  });
})();
