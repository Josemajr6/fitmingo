/* Food sums: daily target, hunger, reminders. Pure functions, added to the bridge. */
(function () {
  'use strict';
  const J = JSON.stringify, HOUR = 36e5, JOB = [1.3, 1.45, 1.65];
  /* Resting energy: Mifflin-St Jeor. Lifting: 5 MET, minus the 1 already counted at rest. */
  function target(json, hours) {
    const p = JSON.parse(json); if (!(p.age >= 18)) return 'null';
    const rest = 10 * p.kg + 6.25 * p.cm - 5 * p.age + (p.sex === 'f' ? -161 : 5), bmi = p.kg / (p.cm / 100) ** 2, live = rest * JOB[p.job], train = 4 * p.kg * hours / 7, all = live + train;
    /* Nobody underweight gets a deficit. */
    const held = p.goal === 'lose' && bmi < 20, goal = held ? 'keep' : p.goal;
    const want = all * (goal === 'lose' ? (p.fast ? .8 : .88) : goal === 'gain' ? (p.fast ? 1.12 : 1.06) : 1), kcal = Math.round(Math.max(want, rest, p.sex === 'f' ? 1200 : 1500) / 10) * 10;
    const lean = Math.min(p.kg, 27 * (p.cm / 100) ** 2), protein = Math.round(lean * (goal === 'lose' ? 2 : goal === 'gain' ? 1.8 : 1.6)), fat = Math.round(Math.max(kcal * .27 / 9, lean * .7));
    return J({ kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)), live: Math.round(live / 10) * 10, train: Math.round(train / 10) * 10, change: kcal - Math.round(live / 10) * 10 - Math.round(train / 10) * 10, held });
  }
  /* 0 fine, 1 hungry after 6 h, 2 starving after 24 h. After three days we stop: that person has just stopped logging. */
  const hunger = (last, now) => { const h = (now - last) / HOUR; return !last || h < 6 || h >= 72 ? 0 : h < 24 ? 1 : 2; };
  /* One reminder per meal, never between 22:00 and 10:00. */
  function remindAt(last) { const d = new Date(last + 6 * HOUR), h = d.getHours(); if (h >= 22) d.setDate(d.getDate() + 1); if (h >= 22 || h < 10) d.setHours(10, 0, 0, 0); return +d; }
  const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  /* Still found by searching and by the AI, but not put in front of someone looking for what to eat. */
  const TREATS = new Set('Patatas fritas|Beicon|Chorizo cocinado|Salami|Azúcar|Kétchup|Galletas de avena|Pizza|Pizza de pepperoni|Pizza de verduras|Pizza de carne y verduras|Hamburguesa|Hamburguesa con queso|Hamburguesa de pollo|Hamburguesa vegetal|Perrito caliente|Gyros|Sándwich de queso a la plancha|Sándwich de pollo frito|Sándwich cubano|Macarrones con queso|Pasta con nata|Pasta a la carbonara|Arroz con leche|Gyozas fritas|Rollito de primavera|Pollo al sésamo|Pollo a la naranja|Pollo agridulce|Quesadilla|Nachos|Empanadilla|Berenjena frita|Aros de cebolla|Nuggets de pollo|Tiras de pollo|Pollo frito|Alitas de pollo|Costillas|Salchicha|Palitos de pescado|Gambas fritas|Calamares fritos|Cruasán|Dónut|Magdalena|Churros|Tortitas|Gofre|Crepe|Torrija|Bizcocho|Tarta de queso|Tarta de manzana|Tiramisú|Flan|Helado|Galletas con pepitas de chocolate|Chocolate con leche|Chocolate negro|Patatas de bolsa|Palomitas|Barrita de cereales|Copos de maíz|Mantequilla|Mayonesa|Batido de chocolate|Refresco de cola|Cerveza|Cerveza sin alcohol|Vino tinto|Vino blanco'.split('|'));
  function foods(query) {
    const q = fold(query).split(/\s+/).filter(Boolean), at = Lang.cur;
    return J(FOODS.map((r, i) => ({ id: i, name: r[at], kcal: r[2], protein: r[3], carbs: r[4], fat: r[5], grams: r[6], treat: TREATS.has(r[0]), key: fold(r[at]), all: fold(r[0] + ' ' + r[1]) })).filter(f => q.every(w => f.all.includes(w))).sort((a, b) => (a.treat - b.treat) || (q.length ? b.key.startsWith(q[0]) - a.key.startsWith(q[0]) : 0) || a.key.localeCompare(b.key, at ? 'en' : 'es')));
  }
  /* What an AI sent back, kept only if it makes sense. */
  const cap = v => { const s = String(v || '').trim().slice(0, 60); return s.charAt(0).toUpperCase() + s.slice(1); };
  function guess(text) {
    let d; try { d = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch (e) { return 'null'; }
    const n = (v, max) => { const x = Number(v); return isFinite(x) && x >= 0 ? Math.min(x, max) : 0; };
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 30).map(i => ({ name: cap(i.name), grams: Math.round(n(i.grams, 5000)), kcal: Math.round(n(i.kcal, 9000)), protein: Math.round(n(i.protein, 900)), carbs: Math.round(n(i.carbs, 2000)), fat: Math.round(n(i.fat, 900)) })).filter(i => i.name && i.kcal + i.grams > 0);
    /* Nothing holds more protein, carbs and fat than it weighs. */
    for (const i of items) { const m = i.protein + i.carbs + i.fat; if (i.grams && m > i.grams) for (const k of ['protein', 'carbs', 'fat', 'kcal']) i[k] = Math.round(i[k] * i.grams / m); }
    /* Calories and macros must roughly agree; alcohol explains some extra calories. */
    for (const i of items) { const m = 4 * i.protein + 4 * i.carbs + 9 * i.fat; if (m > i.kcal * 1.3 + 20) i.kcal = m; }
    return items.length ? J({ name: cap(d.name || items[0].name), sure: ['high', 'medium', 'low'].includes(d.sure) ? d.sure : 'low', items }) : 'null';
  }
  /* The table entry for a plain name such as "Huevos" or "Grilled chicken". Food is weighed as served, so raw and dry ones do not count. */
  const SKIP = new Set('de del la el los las a al con en y of the with and in cocido cocida cocidos cocidas cooked un una a an porcion racion rodaja rodajas trozo trozos plato vaso copa taza slice slices piece pieces plate glass cup casero casera homemade'.split(' ')), bits = s => fold(s).split(/[^a-z0-9%]+/).filter(w => w && !SKIP.has(w)).map(w => w.length > 3 ? w.replace(/(?<=[^aeiou])es$|s$/, '') : w);
  const PLAIN = () => FOODS.filter(r => !/\((crud|en seco)/.test(r[0]));
  /* Other words for what the table calls something else. */
  const SAME = { espagueti: 'pasta', macarron: 'pasta', tallarin: 'pasta', spaghetti: 'pasta', penne: 'pasta', guiso: 'estofado', bocadillo: 'sandwich', bocata: 'sandwich', burger: 'hamburger' }, words = s => bits(s).map(w => SAME[w] || w);
  /* The word that says what it is: the first in Spanish, the last before "with" in English. */
  const headOf = (s, at) => { const w = words(at ? s.split(/,|\(| with | in /i)[0] : s); return at ? w[w.length - 1] : w[0]; };
  function known(name) {
    const q = words(name), at = Lang.cur, h = headOf(name, at); if (!q.length) return null; let best = null, size = 99, near = null, most = 0;
    if (!at && q.join() === 'tortilla') return { row: FOODS.find(r => r[0] === 'Tortilla francesa'), exact: true };
    for (const r of PLAIN()) {
      const w = words(r[at]), head = headOf(r[at], at);
      const cost = w.length + (h === head ? 0 : 10);
      if (q.every(x => w.includes(x)) && (q.includes(head) || q.length === w.length) && cost < size) { best = r; size = cost; }
      /* "Ham and mushroom pizza" is still a pizza: the closest one with the same main word. */
      if (h === head && !/\b(fish|crab|rice|potato) cakes?\b/i.test(name) && w.every(x => q.includes(x)) && w.length > most) { near = r; most = w.length; }
    }
    /* A close match, or a salad counted without its dressing, is worth a second look. */
    return best || near ? { row: best || near, exact: !!best && !/sin aliño/.test(best[0]) } : null;
  }
  /* The model on the phone is good at seeing what there is and poor at numbers, so those come from the table when they can. */
  function guessLocal(text) {
    const g = JSON.parse(guess(text)); if (!g) return 'null';
    for (const i of g.items) { const hit = i.grams && known(i.name), r = hit && hit.row; if (hit && !hit.exact) g.sure = 'low'; if (!r) { g.sure = 'low'; const m = 4 * i.protein + 4 * i.carbs + 9 * i.fat; if (m && !/cerve|vino|copa|ron|ginebra|whisk|vodka|cava|sidra|licor|sangr|coctel|beer|wine|rum|\bgin\b|cider|liquor|cocktail|champagne/.test(fold(i.name))) i.kcal = m; } if (r) { const k = i.grams / 100; i.kcal = Math.round(r[2] * k); i.protein = Math.round(r[3] * k); i.carbs = Math.round(r[4] * k); i.fat = Math.round(r[5] * k); } }
    return J(g);
  }
  /* A different line each time, from "a|b|c". */
  const line = (key, seed, values) => { const all = T(key).split('|'); return all[Math.abs(Math.floor(seed)) % all.length].replace(/\{(\w+)\}/g, (m, k) => values && k in values ? values[k] : m); };
  Object.assign(Bridge, { target, hunger, remindAt, foods, guess, guessLocal, line });
})();
