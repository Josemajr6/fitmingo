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
  const TREATS = new Set('Patatas fritas|Beicon|Chorizo cocinado|Salami|Azúcar|Kétchup|Galletas de avena|Pizza|Pizza de pepperoni|Pizza de verduras|Pizza de carne y verduras|Hamburguesa|Hamburguesa con queso|Hamburguesa de pollo|Hamburguesa vegetal|Perrito caliente|Gyros|Sándwich de queso a la plancha|Sándwich de pollo frito|Sándwich cubano|Macarrones con queso|Pasta con nata|Pasta a la carbonara|Arroz con leche|Gyozas fritas|Rollito de primavera|Pollo al sésamo|Pollo a la naranja|Pollo agridulce|Quesadilla|Nachos|Empanadilla|Berenjena frita|Aros de cebolla|Nuggets de pollo|Tiras de pollo|Pollo frito|Alitas de pollo|Costillas|Salchicha|Palitos de pescado|Gambas fritas|Calamares fritos|Cruasán|Dónut|Magdalena|Churros|Tortitas|Gofre|Crepe|Torrija|Bizcocho|Tarta de queso|Tarta de manzana|Tiramisú|Flan|Helado|Galletas con pepitas de chocolate|Chocolate con leche|Chocolate negro|Patatas de bolsa|Palomitas|Barrita de cereales|Copos de maíz|Mantequilla|Mayonesa|Batido de chocolate|Refresco de cola|Cerveza|Cerveza sin alcohol|Vino tinto|Vino blanco|Tostada con mantequilla y mermelada|Patatas bravas|Patatas alioli|Migas|San Jacobo|Cachopo|Croquetas de jamón|Croquetas de pollo|Natillas|Turrón|Hojaldre|Sorbete|Polo|Gominolas|Crema de cacao y avellanas|Mermelada|Horchata|Refresco de naranja|Bebida energética|Sidra|Sangría|Gin-tonic|Ron con cola|Whisky|Ron|Ginebra|Licor|Nata|Nata para montar|Mortadela|Morcilla|Paté|Galletas maría'.split('|'));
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
  /* Singular and plural of a word end up the same: tomate and tomates, berry and berries. */
  const stem = w => w.length < 4 ? w : w.replace(/oes$/, 'o').replace(/(?<=..)(ie?s?|y)$/, 'i').replace(/(?<=[^aeiou])es?$|s$/, '');
  /* The table entry for a plain name such as "Huevos" or "Grilled chicken". Food is weighed as served, so raw and dry ones do not count. */
  const SKIP = new Set('de del la el los las a al con en y of the with and in cocido cocida cocidos cocidas cooked duro duros hervido hervida hervidos boiled un una a an unos unas some porcion racion rodaja rodajas trozo trozos plato vaso copa taza slice slices piece pieces plate glass cup casero casera homemade'.split(' ')), bits = s => fold(s).split(/[^a-z0-9%]+/).filter(w => w && !SKIP.has(w)).map(stem);
  const PLAIN = () => FOODS.filter(r => !/\((crud|en seco)/.test(r[0]));
  /* Other words for what the table calls something else. */
  const SAME = Object.fromEntries(Object.entries({ espagueti: 'pasta', macarron: 'pasta', macarrones: 'pasta', tallarin: 'pasta', tallarines: 'pasta', spaghetti: 'pasta', penne: 'pasta', guiso: 'estofado', bocadillo: 'sandwich', bocata: 'sandwich', burger: 'hamburger', papa: 'patata', papas: 'patata', platanos: 'platano', banana: Lang.cur ? 'banana' : 'platano', palta: 'aguacate', frutilla: 'fresa', choclo: 'maiz', poroto: 'alubia', judion: 'alubia', habichuela: 'alubia', zumo: 'zumo', jugo: 'zumo', birra: 'cerveza', caña: 'cerveza', cana: 'cerveza', cocacola: 'cola', coke: 'cola', nutella: Lang.cur ? 'hazelnut' : 'avellana', whey: 'whey', porridge: Lang.cur ? 'porridge' : 'gachas', prawn: 'shrimp', courgette: 'zucchini', aubergine: 'eggplant', omelet: 'omelette', yoghurt: 'yogurt', crisps: 'chips', kebab: 'gyros', shawarma: 'gyros' }).map(e => e.map(stem))), words = s => bits(s).map(w => SAME[w] || w);
  /* The word that says what it is: the first in Spanish, the last before "with" in English. */
  const headOf = (s, at) => { const w = words(at ? s.split(/,|\(| with | in /i)[0] : s); return at ? w[w.length - 1] : w[0]; };
  /* One word on its own means the everyday one, not the first of the list. */
  const USUAL = { pan: 'Pan blanco', queso: 'Queso gouda', leche: 'Leche semidesnatada', yogur: 'Yogur natural', pollo: 'Pechuga de pollo a la plancha', ternera: 'Filete de ternera', cerdo: 'Asado de cerdo', cordero: 'Chuleta de cordero', atun: 'Atún al natural', salmon: 'Salmón hecho', bacalao: 'Bacalao hecho', merluza: 'Merluza a la plancha', huevo: 'Huevo cocido', jamon: 'Jamón serrano', pavo: 'Fiambre de pavo', patata: 'Patata cocida', aceite: 'Aceite de oliva', cafe: 'Café con leche', refresco: 'Refresco de cola', cola: 'Refresco de cola', vino: 'Vino tinto', zumo: 'Zumo de naranja', galleta: 'Galletas maría', chocolate: 'Chocolate con leche', croqueta: 'Croquetas de jamón', albondiga: 'Albóndigas en salsa', ensalada: 'Ensalada mixta', avena: 'Copos de avena', cereal: 'Copos de maíz', lenteja: 'Lentejas cocidas', garbanzo: 'Garbanzos cocidos', alubia: 'Alubias blancas cocidas', gamba: 'Gambas cocidas', hamburguesa: 'Hamburguesa', sopa: 'Sopa de fideos con pollo', empanada: 'Empanada gallega', cocido: 'Cocido madrileño', fabada: 'Fabada asturiana', tostada: 'Tostada', proteina: 'Proteína en polvo', nata: 'Nata',
    bread: 'Pan blanco', cheese: 'Queso cheddar', milk: 'Leche semidesnatada', yogurt: 'Yogur natural', chicken: 'Pechuga de pollo a la plancha', beef: 'Filete de ternera', steak: 'Filete de ternera', pork: 'Asado de cerdo', lamb: 'Chuleta de cordero', tuna: 'Atún al natural', salmonfish: 'Salmón hecho', cod: 'Bacalao hecho', egg: 'Huevo cocido', ham: 'Jamón cocido', turkey: 'Fiambre de pavo', potato: 'Patata cocida', oil: 'Aceite de oliva', coffee: 'Café con leche', soda: 'Refresco de cola', wine: 'Vino tinto', juice: 'Zumo de naranja', cookie: 'Galletas con pepitas de chocolate', salad: 'Ensalada mixta', oats: 'Copos de avena', oatmeal: 'Gachas de avena', lentil: 'Lentejas cocidas', chickpea: 'Garbanzos cocidos', bean: 'Alubias blancas cocidas', shrimp: 'Gambas cocidas', soup: 'Sopa de fideos con pollo', toast: 'Tostada', rice: 'Arroz blanco cocido', pepper: 'Pimiento rojo', cream: 'Nata' };
  const usual = Object.fromEntries(Object.entries(USUAL).map(([k, v]) => [stem(k), v]));
  function known(name) {
    const q = words(name), at = Lang.cur, h = headOf(name, at), all = s => fold(s).split(/[^a-z0-9%]+/).filter(Boolean).map(stem).sort().join(' '), whole = all(name);
    if (/^(agua|water)$/.test(whole)) return null;
    /* The very name of the table wins, with the words the search skips: "jamón cocido" is not "jamón". */
    const same = !usual[whole] && FOODS.find(r => all(r[at]) === whole); if (same) return { row: same, exact: true };
    if (!q.length) { const r = usual[whole] && FOODS.find(r => r[0] === usual[whole]); return r ? { row: r, exact: true } : null; }
    let best = null, size = 99, near = null, most = 0;
    if (q.length === 1 && usual[q[0]] && FOODS.some(r => r[0] === usual[q[0]])) return { row: FOODS.find(r => r[0] === usual[q[0]]), exact: true };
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
  /* "2 huevos, 200 g de arroz y un plátano", worked out from the table alone: no AI, on any phone and on the web. */
  const EACH = { 'Huevo cocido': 50, 'Huevo frito': 50, 'Fresas': 15, 'Uvas': 5, 'Cerezas': 8, 'Arándanos': 1.5, 'Frambuesas': 4, 'Moras': 5, 'Higos': 50, 'Dátiles': 10, 'Almendras': 1.2, 'Nueces': 5, 'Avellanas': 1.5, 'Anacardos': 1.6, 'Pistachos': .7, 'Cacahuetes': 1, 'Aceitunas': 4, 'Zanahoria': 70, 'Champiñones': 18, 'Espárragos': 16, 'Pepinillos': 10, 'Ajo': 4, 'Alcachofas': 60, 'Pan de pita': 60, 'Tostada': 30, 'Tortitas de arroz': 9, 'Galletas maría': 6, 'Galletas saladas': 4, 'Galletas con pepitas de chocolate': 15, 'Galletas de avena': 15, 'Croquetas de jamón': 35, 'Croquetas de pollo': 35, 'Albóndigas en salsa': 40, 'Nuggets de pollo': 17, 'Tiras de pollo': 40, 'Alitas de pollo': 35, 'Aros de cebolla': 12, 'Gyozas al vapor': 20, 'Gyozas fritas': 20, 'Falafel': 18, 'Sushi': 30, 'Rollo california': 28, 'Rollo de salmón': 28, 'Rollo de atún': 28, 'Nigiri de salmón': 35, 'Gambas cocidas': 10, 'Gambas fritas': 12, 'Mejillones': 8, 'Almejas': 5, 'Sardinas': 25, 'Anchoas': 4, 'Palitos de cangrejo': 17, 'Palitos de pescado': 28, 'Tortitas': 40, 'Churros': 30, 'Salchicha': 60, 'Chorizo cocinado': 60, 'Pizza': 350, 'Pizza de pepperoni': 350, 'Pizza de verduras': 350, 'Pizza de carne y verduras': 350, 'Queso en lonchas': 20 };
  const NUMBER = { un: 1, uno: 1, una: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, par: 2, couple: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, siete: 7, seven: 7, ocho: 8, eight: 8, nueve: 9, nine: 9, diez: 10, ten: 10, docena: 12, dozen: 12, medio: .5, media: .5, half: .5 };
  const WEIGHT = { g: 1, gr: 1, grs: 1, gramo: 1, gramos: 1, gram: 1, grams: 1, kg: 1000, kilo: 1000, kilos: 1000, ml: 1, cl: 10, l: 1000, litro: 1000, litros: 1000, liter: 1000, liters: 1000, oz: 28, ounce: 28, ounces: 28, lb: 454, lbs: 454 };
  const PART = [[/^(cucharadita|teaspoon|tsp)s?$/, () => 5], [/^(cucharada|cuchara|tablespoon|tbsp|spoon)s?$/, r => /^Aceite/.test(r[0]) ? 10 : 15], [/^(punado|handful)s?$/, () => 30], [/^(loncha|feta|rebanada|rodaja|slice)s?$/, r => /^Pan /.test(r[0]) ? 40 : /^Pizza/.test(r[0]) ? 110 : /^(Tarta|Bizcocho|Sandía|Melón)/.test(r[0]) ? r[6] : 20], [/^(porcion|trozo|piece)(es|s)?$/, r => /^Pizza/.test(r[0]) ? 110 : r[6]], [/^(cazo|scoop)s?$/, () => 30], [/^(onza)s?$/, () => 10], [/^(lata|can|botella|bottle|tercio|vaso|glass|glasses|taza|cup|copa|plato|plate|racion|raciones|portion|serving|bol|bowl|bote|filete|fillet|pieza|unidad|unit)s?$/, r => r[6]]];
  const LIGHT = /^(de|del|la|el|los|las|of|the|mas|and|y|con|with|i|had|he|comido|comi|desayune|cene|ate|unos|unas|some)$/;
  function piece(text) {
    const clean = fold(text).replace(/½/g, '1/2').replace(/[()¿?¡!."]+(?!\d)/g, ' ').replace(/(\d+)\/(\d+)/g, (m, a, b) => +b ? a / b : m).replace(/(\d),(\d)/g, '$1.$2').replace(/\bx\s*(\d)/g, '$1').replace(/(\d)\s*x\b/g, '$1 ').replace(/(\d)([a-z])/g, '$1 $2');
    let count = null, grams = null, part = null; const left = [], all = clean.split(/\s+/).filter(Boolean);
    all.forEach((w, i) => {
      if (/^\d+(\.\d+)?$/.test(w)) { if (/^\d/.test(all[i + 1] || '')) return; if (WEIGHT[all[i + 1]]) grams = w * WEIGHT[all[i + 1]]; else count = (count === null ? 1 : count) * w; }
      else if (WEIGHT[w] && (/^\d/.test(all[i - 1] || '') || NUMBER[all[i - 1]] && w.length > 2)) { if (!/^\d/.test(all[i - 1])) { grams = (count || 1) * WEIGHT[w]; count = null; } }
      else if (w in NUMBER && !(w === 'a' && all[i + 1] === 'la')) { if (count === null) count = NUMBER[w]; else count *= NUMBER[w]; }
      else { const p = PART.find(x => x[0].test(w)); if (p && !part && !left.length) part = p[1]; else if (left.length || !LIGHT.test(w)) left.push(w); }
    });
    const name = left.join(' '); return { name, count, grams, part };
  }
  function weigh(p, r) {
    if (p.grams !== null) return p.grams; if (p.count !== null && p.count >= 20 && !p.part) return p.count;
    if (p.part) return p.part(r) * (p.count === null ? 1 : p.count); return p.count === null ? r[6] : (EACH[r[0]] || r[6]) * p.count;
  }
  const BRANDS = [[/\b(coca[ -]?cola|cocacola|coke|pepsi)\s+(zero|light|diet|max|sin az[uú]car(es)?)\b|\bdiet (coke|cola|pepsi)\b/gi, 'Refresco de cola zero', 'Diet cola'], [/\b(coca[ -]?cola|cocacola|coke|pepsi)\b/gi, 'Refresco de cola', 'Cola'], [/\bcola[ -]?cao\b|\bnesquik\b/gi, 'Leche con cacao', 'Hot chocolate'], [/\bfanta( de)?( naranja| orange)?\b/gi, 'Refresco de naranja', 'Orange soda'], [/\b(red ?bull|monster)\b/gi, 'Bebida energética', 'Energy drink'], [/\b(nutella|nocilla)\b/gi, 'Crema de cacao y avellanas', 'Chocolate hazelnut spread'], [/\bmac (and|&|n) cheese\b/gi, 'macarrones con queso', 'macaroni and cheese'], [/\b(white coffee|coffee with milk)\b/gi, 'café con leche', 'latte'], [/\bpeanut butter toast\b/gi, 'tostada con crema de cacahuete', 'toast with peanut butter'], [/\bs[aá]ndwich de jam[oó]n y queso\b|\bham and cheese sandwich\b/gi, 'Sándwich mixto', 'Ham and cheese toastie']];
  function typed(text) {
    const at = Lang.cur, items = [], missing = []; let low = false;
    /* Raw or dry food only when it says so. */
    const find = name => { const raw = /\b(crud[oa]s?|en seco|raw|dry)\b/.test(fold(name)) && FOODS.find(r => /\((crud|en seco)/.test(r[0]) && words(name).every(w => words(r[at]).includes(w))); return raw ? { row: raw, exact: true } : known(name); };
    const add = (p, hit) => { const r = hit.row, g = Math.min(5000, Math.max(1, Math.round(weigh(p, r)))), k = g / 100; if (!hit.exact) low = true; items.push({ name: r[at], grams: g, kcal: Math.round(r[2] * k), protein: Math.round(r[3] * k), carbs: Math.round(r[4] * k), fat: Math.round(r[5] * k) }); };
    for (const chunk of BRANDS.reduce((s, b) => s.replace(b[0], b[1 + at]), String(text).slice(0, 600)).split(/\n|;|\+|,(?!\d)|\.\s/)) {
      const bits = chunk.trim().split(/\s+(y|e|con|and|with|&|más|mas|plus)\s+/i), names = bits.filter((_, i) => i % 2 === 0), links = bits.filter((_, i) => i % 2);
      for (let i = 0; i < names.length;) {
        /* "Café con leche" is one thing, "huevos con patatas" is two: join only what the table calls by that whole name. */
        let end = names.length, done = false;
        for (; end > i + 1 && !done; end--) {
          const whole = names.slice(i, end).reduce((a, x, j) => a + (j ? ' ' + links[i + j - 1] + ' ' : '') + x, ''), p = piece(whole), hit = p.name && find(p.name), q = hit && words(p.name), later = names.slice(i + 1, end).some(x => { const y = piece(x); return y.count !== null || y.grams !== null; });
          if (hit && hit.exact && !later && new Set(q).size === new Set(words(hit.row[at])).size) { add(p, hit); done = true; i = end; }
        }
        if (done) continue;
        const p = piece(names[i]); i++; if (!p.name) continue; const hit = find(p.name); if (hit) add(p, hit); else if (!/^(agua|water)\b/.test(p.name) && /[a-zñ]{2}/.test(p.name)) missing.push(p.name);
      }
    }
    return J({ name: items.length === 1 ? items[0].name : cap(items.map(x => x.name.toLowerCase()).join(', ').slice(0, 60)), sure: low ? 'low' : 'high', items, missing });
  }
  /* A different line each time, from "a|b|c". */
  const line = (key, seed, values) => { const all = T(key).split('|'); return all[Math.abs(Math.floor(seed)) % all.length].replace(/\{(\w+)\}/g, (m, k) => values && k in values ? values[k] : m); };
  Object.assign(Bridge, { target, hunger, remindAt, foods, guess, guessLocal, typed, line });
})();
