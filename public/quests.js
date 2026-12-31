/* Trainers and their campaigns. Every target comes from the person's own log on the day a mission is accepted, and
   stays fixed until it ends. Nothing here can be ticked by hand: only logged workouts and meals count.
   state is a small JSON text kept on the phone: { coach, active, log }. */
(function () {
  'use strict';
  const J = JSON.stringify, DAY = 864e5, SIZE = 6, L = p => p[Lang.cur], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), five = v => Math.round(v / 5) * 5;
  const ms = s => +new Date(s), dayOf = t => new Date(t).setHours(0, 0, 0, 0), plus = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return +d; };
  const real = s => s.type !== 'warmup' && s.reps > 0, one = (e, t) => ({ start_time: new Date(t).toISOString(), exercises: [e] });

  /* Our own characters: friendly send-ups of types everybody knows from crime games. Own names, faces and lines. */
  const COACH = {
    charly: { about: ['Fuerza', 'Strength'], how: ['Volvió al barrio y se puso fuerte de verdad. Pocos ejercicios, los grandes, un poco más de peso cada semana. La cuarta misión siempre es suave: ahí es donde creces.', 'He came back to the block and got properly strong. Few exercises, the big ones, a little heavier each week. Mission four is always light: that’s when you grow.'],
      m: [[['Otra vez al banco', 'Back to the bench'], ['Pues nada, otra vez aquí. Entrena normal, sin héroes. Con esto calculo tus pesos.', 'Well, here we’re again. Train as usual, no heroics. This is how I work out your weights.']],
        [['Tres por cinco', 'Three by five'], ['Tres series de cinco, con dos o tres repeticiones de sobra. En mi calle, al que tira la barra se le recuerda.', 'Three sets of five with two or three reps to spare. On my street, people remember who dropped the bar.']],
        [['Respeto del barrio', 'Respect on the block'], ['Un poco más de peso y un par de series más. El respeto sube despacio, como el banca.', 'A bit more weight and a couple more sets. Respect climbs slowly, like your bench.']],
        [['Tarde en el porche', 'Afternoon on the porch'], ['Esta semana, la mitad. Siéntate en el porche. Los músculos crecen al descansar.', 'Half the work this week. Sit on the porch. Muscles grow while you rest.']],
        [['Series de tres', 'Sets of three'], ['Más peso, menos repeticiones. Descansa tres minutos. Te da tiempo a ir en bici a por agua.', 'More weight, fewer reps. Rest three minutes. Time enough to cycle off for water.']],
        [['Todo lo que tenías que hacer', 'All you had to do'], ['Superar tu mejor serie. Solo tenías que hacer eso. Calienta bien y ten a alguien cerca.', 'Beat your best set. That’s the whole job. Warm up well and keep someone close.']]] },
    travis: { about: ['Pierna', 'Legs'], how: ['Vive en una caravana, grita mucho y nunca se salta la pierna. Sube las series poco a poco: el loco es él, no el plan.', 'Lives in a trailer, shouts a lot, never skips legs. Sets go up little by little: he’s the crazy one, not the plan.'],
      m: [[['Caravana y sentadillas', 'Trailer and squats'], ['¡Buenos días! ¿Eso son piernas o las patas de mi mesa plegable? Hoy empezamos.', 'Good morning! Are those legs or did you borrow them from my folding table? We start today.']],
        [['Dos gritos por semana', 'Two shouts a week'], ['Pierna dos días. Repartida cansa menos y funciona mejor. ¿Ves? Puedo ser razonable. ¡PUEDO SER RAZONABLE!', 'Legs on two days. Splitting it hurts less and works better. See? I can be reasonable. I CAN BE REASONABLE!']],
        [['Rodilla y cadera', 'Knee and hip'], ['Sentadilla o prensa para la rodilla. Peso muerto o empuje para la cadera. Las dos. No me hagas elegir.', 'Squat or press for the knee. Deadlift or thrust for the hip. Both. Don’t make me choose.']],
        [['Terapia', 'Therapy'], ['Mi psicólogo dice que descanse. Semana corta. Lo odio. Hazle caso.', 'My therapist says rest. Short week. I hate it. Do as he says.']],
        [['Polvo del desierto', 'Desert dust'], ['La semana dura. Come, duerme y vuelve al segundo día o voy yo a buscarte en chanclas.', 'The hard week. Eat, sleep, and come back for day two or I’m coming to get you in flip-flops.']],
        [['Estoy muy tranquilo', 'I’m perfectly calm'], ['A por tu mejor serie. Respira. Yo también respiro. ¡ESTOY RESPIRANDO!', 'Go for your best set. Breathe. I’m breathing too. I AM BREATHING!']]] },
    goran: { about: ['Cardio', 'Cardio'], how: ['Te llama a todas horas para hacer planes. La mayoría de los minutos, a un ritmo en el que puedas aguantarle la charla. Cada semana sube poco.', 'He calls at all hours with plans. Most minutes at a pace where you can keep up with his chatter. Each week grows a little.'],
      m: [[['¡Primo!', 'Cousin!'], ['¡Primo, soy tu primo! ¿Damos una vuelta? Andar, bici, lo que sea. Apunta los minutos.', 'Cousin, it’s your cousin! Shall we go out? A walk, a bike, anything. Log the minutes.']],
        [['Te estoy llamando', 'I’m calling you'], ['Una sesión un poco más larga que las tuyas. Si no puedes cogerme el teléfono y hablar, vas muy rápido.', 'One session a little longer than your usual. If you can’t pick up and talk, you’re going too fast.']],
        [['Tres llamadas perdidas', 'Three missed calls'], ['Tres días, primo. Mejor tres ratos que una paliza. Te he llamado tres veces, una por día.', 'Three days, cousin. Three short ones beat one beating. I called three times, once for each.']],
        [['Hoy no, primo', 'Not today, cousin'], ['Semana tranquila. Un paseo corto. Los bolos no cuentan como cardio, ya lo he preguntado.', 'Easy week. A short stroll. Bowling doesn’t count as cardio, I already asked.']],
        [['El gran plan', 'The big plan'], ['La semana con más minutos. Tengo un plan buenísimo. Agua, zapatillas y repartirlos.', 'The week with the most minutes. I have a great plan. Water, sneakers, and spread them out.']],
        [['La tierra prometida', 'The promised land'], ['Tu sesión más larga hasta hoy. Sal despacio. Al final te invito a algo. Pagas tú.', 'Your longest session yet. Start slow. Drinks are on me at the end. You pay.']]] },
    tony: { about: ['Constancia', 'Showing up'], how: ['Camisa de palmeras, traje de repuesto y un negocio que abre cada día. Un plan normal cumplido gana a uno perfecto abandonado.', 'Palm-tree shirt, spare suit, and a business that opens every day. An ordinary plan you follow beats a perfect one you drop.'],
      m: [[['Una camisa y un sueño', 'A shirt and a dream'], ['Llegué a esta ciudad con una camisa. Tú, con ganas. Ven esta semana y hablamos.', 'I came to this city with one shirt. You came with good intentions. Turn up this week and we’ll talk.']],
        [['Horario comercial', 'Business hours'], ['Elige tus días antes del lunes. Un negocio con horario no se queda sin clientes.', 'Pick your days before Monday. A business with opening hours keeps its customers.']],
        [['Diversificar', 'Diversify'], ['Nunca pongas todo en un solo negocio. Ni en un solo músculo. Hoy, también pierna.', 'Never put it all in one business. Or one muscle. Legs too, this week.']],
        [['Media jornada', 'Half day'], ['Un entreno corto también suma. Hasta yo cierro pronto algún día.', 'A short workout still adds up. Even I close early some days.']],
        [['La mansión', 'The mansion'], ['Se paga día a día. Yo compré la mía viniendo cuando no me apetecía.', 'You pay for it one day at a time. I bought mine by turning up when I didn’t feel like it.']],
        [['La ciudad es tuya', 'The city is yours'], ['Semana completa: varios días, pierna y cardio. Luego ponte una camisa como la mía.', 'A full week: several days, legs and cardio. Then buy yourself a shirt like mine.']]] },
    tray: { about: ['Comida', 'Food'], how: ['Nadie pide como él. Primero apuntar, luego la proteína y al final las cantidades. Aquí se come, y se come bien.', 'Nobody orders like he does. First you log, then the protein, and the amounts come last. We eat here, and we eat well.'],
      m: [[['¿Qué vas a pedir?', 'What are you having?'], ['Yo, cuatro menús, una bandeja aparte y un agua, que me cuido. Tú apunta lo que comes, sin cambiar nada.', 'For me, four meals, a tray on the side and a water, because I look after myself. You log what you eat and change nothing.']],
        [['La cuenta, por favor', 'The bill, please'], ['Más días apuntados. Con dos comidas al día me vale. Yo a eso lo llamo aperitivo.', 'More days logged. Two meals a day will do. I call that a starter.']],
        [['Extra de pollo', 'Extra chicken'], ['Proteína: huevos, pescado, legumbres, pollo. Sin ella el gimnasio sirve de poco. Pide doble.', 'Protein: eggs, fish, beans, chicken. Without it the gym does very little. Order double.']],
        [['Tamaño mediano', 'Medium size'], ['Ni de más ni de menos. Me duele decirlo, pero el mediano existe.', 'Not too much, not too little. It hurts to say it, but medium exists.']],
        [['Barra libre de huevos', 'All-you-can-eat eggs'], ['Llega a tu proteína casi toda la semana. Te guardo sitio en la barra.', 'Reach your protein most of the week. I’ll save you a stool.']],
        [['Bandeja limpia', 'Clean tray'], ['Una semana entera comiendo bien. Y de postre, postre.', 'One whole week of eating well. And for dessert, dessert.']]] },
    luz: { about: ['Todoterreno', 'All-rounder'], how: ['Quiere salir de esta con un plan, y lo tiene: fuerza, pierna y cardio en la misma semana. Para quien no quiere elegir.', 'She wants out, and she has a plan: strength, legs and cardio in the same week. For anyone who would rather not choose.'],
      m: [[['Esta vez, con un plan', 'This time, with a plan'], ['Improvisar ya lo hemos probado. Esta semana, un poco de todo. Yo vigilo el reloj.', 'We already tried winging it. A bit of everything this week. I’ll watch the clock.']],
        [['Confianza', 'Trust'], ['Tú haces tu parte y yo la mía. Torso, pierna y a sudar un rato.', 'You do your part, I do mine. Upper body, legs, and some sweat.']],
        [['Carretera y mancuernas', 'Road and dumbbells'], ['Tres días. Si el plan cabe en una mochila, cabe en tu semana.', 'Three days. If the plan fits in a backpack, it fits in your week.']],
        [['Motel barato', 'Cheap motel'], ['Paramos a descansar. Un entreno corto, un paseo y a dormir ocho horas.', 'We stop to rest. A short workout, a walk, and eight hours of sleep.']],
        [['Atardecer', 'Sundown'], ['La semana grande. Fuerza, pierna y cardio. Nadie dijo que salir fuera gratis.', 'The big week. Strength, legs and cardio. Nobody said getting out was free.']],
        [['Todo o nada', 'All in'], ['Tu mejor serie y tu mejor semana, juntas. Pase lo que pase, calienta.', 'Your best set and your best week, together. Whatever happens, warm up.']]] } };
  /* Notifications: the day before time runs out, and when a mission waits to be accepted. */
  const NUDGE = { charly: [["Queda un día para «{t}». El barrio está mirando.", "One day left for “{t}”. The whole block is watching."], ["«{t}» te espera. El banco también.", "“{t}” is waiting. So is the bench."]],
    travis: [["¡Queda un día para «{t}»! Estoy tranquilo. ¡MUY TRANQUILO!", "One day left for “{t}”! I’m calm. VERY CALM!"], ["«{t}» sigue sin aceptar. Llevo una hora mirando el móvil.", "You still haven’t accepted “{t}”. I’ve been staring at my phone for an hour."]],
    goran: [["¡Primo! Queda un día para «{t}». ¿Salimos?", "Cousin! One day left for “{t}”. Shall we go?"], ["Primo, tengo un plan: «{t}». Cógeme el teléfono.", "Cousin, I have a plan: “{t}”. Pick up."]],
    tony: [["«{t}» cierra mañana. Yo hoy sigo abierto.", "“{t}” closes tomorrow. I’m still open today."], ["Tengo un trato para ti: «{t}». Pásate a firmar.", "I have a deal for you: “{t}”. Come and sign."]],
    tray: [["Queda un día para «{t}». Yo ya estoy en la cola.", "One day left for “{t}”. I’m already in line."], ["«{t}» se enfría. Y eso no se hace.", "“{t}” is getting cold. That’s just wrong."]],
    luz: [["Un día para «{t}». El plan sigue en pie.", "One day left for “{t}”. The plan still stands."], ["Tengo el plan: «{t}». Falta que digas que sí.", "I have the plan: “{t}”. I just need a yes."]] };
  const KEYS = Object.keys(COACH), GOAL = {
    base: ['Haz {n} series de ejercicios grandes', 'Do {n} sets of big lifts'], legs: ['Haz {n} series de pierna', 'Do {n} leg sets'], squat: ['Haz {n} series de sentadilla o prensa', 'Do {n} sets of squats or leg press'], hinge: ['Haz {n} series de peso muerto o empuje de cadera', 'Do {n} sets of deadlifts or hip thrusts'],
    days: ['Entrena {n} días', 'Train on {n} days'], legdays: ['Entrena pierna {n} días', 'Train legs on {n} days'], legday: ['Entrena pierna un día', 'Train legs on one day'], runs: ['Haz cardio {n} días', 'Do cardio on {n} days'], run: ['Haz cardio un día', 'Do cardio on one day'], cardio: ['Suma {n} minutos de cardio', 'Get {n} minutes of cardio'], long: ['Aguanta {n} minutos de cardio en una sesión', 'Last {n} minutes of cardio in one session'],
    easy: ['Haz {n} entrenos de {m} series o menos', 'Do {n} workouts of {m} sets or fewer'], easy1: ['Haz un entreno de {m} series o menos', 'Do one workout of {m} sets or fewer'], weekend: ['Entrena en fin de semana', 'Train at the weekend'], lift: ['{x}: {w} × {r}, {n} series', '{x}: {w} × {r}, {n} sets'], lift1: ['{x}: {w} × {r}', '{x}: {w} × {r}'],
    log: ['Apunta dos comidas o más {n} días', 'Log two or more meals on {n} days'], prot: ['Llega a tu proteína {n} días', 'Reach your protein on {n} days'], kcal: ['Quédate cerca de tus calorías {n} días', 'Stay close to your calories on {n} days'] };
  const SAY = { won: ['«{t}», hecha. Ven a cobrar.|Objetivos cumplidos: «{t}». Pásate cuando quieras.', '“{t}”, done. Come and collect.|“{t}”: all goals met. Drop by whenever you like.'], rank: ['Sin fichar|Novato|Fichaje|Titular|Capitán|Leyenda', 'Unsigned|Rookie|Contender|Starter|Captain|Legend'],
    left: ['Quedan {n} días', '{n} days left'], left1: ['Último día', 'Last day'], star: ['Sale en tus vídeos', 'Stars in your videos'] };
  /* What each mission pays. Twelve per trainer: passing pays a hat, a nickname, a place, video colors, an outfit and the trainer in your video; the gold goal pays EXTRA. */
  const KIND = ['hat', 'nick', 'bg', 'style', 'top', 'duo'];
  const PRIZE = {
    charly: [[21, ['Laureles de oro', 'Golden laurels']], [0, ['Leyenda del barrio', 'Block Legend']], [18, ['Mi calle', 'My street']], [['#9bdc86', '#f2e25c', '#5cc4b8', '#f6f1f4'], ['Verde barrio', 'Block green']], [16, ['Camisa de cuadros del barrio', 'Block flannel']]],
    travis: [[16, ['Cono de tráfico', 'Traffic cone']], [0, ['Pata Brava', 'Leg Menace']], [19, ['Caravana en el desierto', 'Desert trailer']], [['#ffb46b', '#ff6a3d', '#8fd8f0', '#ffe07a'], ['Desierto', 'Desert']], [17, ['Tirantes del rayo', 'Lightning tank']]],
    goran: [[17, ['Gorro de orejeras', 'Trapper hat']], [0, ['Fondo Infinito', 'Endless Engine']], [20, ['La bolera del primo', 'Cousin’s bowling alley']], [['#8fd8f0', '#f6f1f4', '#ff8f6b', '#b9c8ff'], ['Invierno', 'Winter']], [18, ['Camisa de bolos', 'Bowling shirt']]],
    tony: [[18, ['Sombrero blanco', 'White fedora']], [0, ['Nunca Falla', 'Never Skips']], [21, ['Villa con piscina', 'Villa with a pool']], [['#ff9dc0', '#5fe0d5', '#ffe9b5', '#ffb6e6'], ['Villa rosa', 'Pink villa']], [19, ['Traje blanco', 'White suit']]],
    tray: [[19, ['Hamburguesa en la cabeza', 'Burger hat']], [0, ['Doble de Todo', 'Double Everything']], [22, ['Mesa del fondo', 'Corner booth']], [['#ffc93d', '#ff7a5c', '#9be07a', '#ffb46b'], ['Kétchup y mostaza', 'Ketchup and mustard']], [20, ['Camiseta de hamburguesa', 'Burger T-shirt']]],
    luz: [[20, ['Casco de moto', 'Motorbike helmet']], [0, ['Todoterreno', 'All-Terrain']], [23, ['Carretera al amanecer', 'Road at dawn']], [['#c3aeff', '#ff7fa5', '#ffb46b', '#8eeec3'], ['Amanecer', 'Dawn']], [21, ['Chupa de motera', 'Biker jacket']]] };
  /* One more per mission for whoever also meets its gold goal, all in the trainer's own style. */
  const MORE = ['neck', 'ink', 'glasses', 'hat', 'bg', 'top'], FIRST = { neck: 10, ink: 7, glasses: 14, hat: 22, bg: 24, top: 22 };
  const EXTRA = {
    charly: [['Cadena con disco', 'Weight plate chain'], ['Corona tatuada', 'Crown tattoo'], ['Gafas verde barrio', 'Block green shades'], ['Pañuelo del barrio', 'Block bandana'], ['Banco de press', 'Bench press rack'], ['Chándal del barrio', 'Block tracksuit']],
    travis: [['Cadena del rayo', 'Lightning chain'], ['Cactus tatuado', 'Cactus tattoo'], ['Gafas con esparadrapo', 'Taped glasses'], ['Cubo en la cabeza', 'Bucket hat, literally'], ['Tormenta en el desierto', 'Desert storm'], ['Mono naranja', 'Orange jumpsuit']],
    goran: [['Cadena del bolo', 'Bowling pin chain'], ['Bola de bolos tatuada', 'Bowling ball tattoo'], ['Gafas de esquí', 'Ski goggles'], ['Casco de bici', 'Bike helmet'], ['Cumbre nevada', 'Snowy summit'], ['Jersey de la abuela', 'Grandma’s sweater']],
    tony: [['Diamante rosa', 'Pink diamond'], ['Flamenco tatuado', 'Flamingo tattoo'], ['Gafas rosas de piloto', 'Pink aviators'], ['Flotador de flamenco', 'Flamingo float'], ['Yate al atardecer', 'Yacht at sunset'], ['Albornoz rosa', 'Pink bathrobe']],
    tray: [['Cadena de patatas fritas', 'French fries chain'], ['Hamburguesa tatuada', 'Burger tattoo'], ['Gafas de pizza', 'Pizza glasses'], ['Gorro de chef', 'Chef hat'], ['Lluvia de hamburguesas', 'Burger rain'], ['Delantal de la casa', 'House apron']],
    luz: [['Llave de la moto', 'Motorbike key'], ['Luna tatuada', 'Moon tattoo'], ['Gafas de motera', 'Biker goggles'], ['Boina roja', 'Red beret'], ['Ciudad de neón', 'Neon city'], ['Mono de carreras', 'Racing suit']] };
  /* The second, fourth and sixth missions also pay something to wear: a fanny pack, a cap and one more thing. */
  const ALSO = {
    charly: [['bag', 8, ['Riñonera del barrio', 'Block fanny pack']], ['hat', 40, ['Gorra del barrio', 'Block cap']], ['beard', 37, ['Perilla con trenza', 'Braided goatee']]],
    travis: [['bag', 9, ['Riñonera de tormenta', 'Storm fanny pack']], ['hat', 41, ['Gorra en llamas', 'Cap on fire']], ['beard', 38, ['Perilla del rayo', 'Lightning goatee']]],
    goran: [['bag', 10, ['Riñonera de la bolera', 'Bowling fanny pack']], ['hat', 42, ['Gorra de la bolera', 'Bowling cap']], ['beard', 39, ['Perilla de carámbanos', 'Icicle goatee']]],
    tony: [['bag', 11, ['Riñonera de flamenco', 'Flamingo fanny pack']], ['hat', 43, ['Gorra de flamenco', 'Flamingo cap']], ['beard', 40, ['Perilla rosa', 'Pink-tipped goatee']]],
    tray: [['bag', 12, ['Riñonera hamburguesa', 'Burger fanny pack']], ['hat', 44, ['Gorra con patatas', 'French fries cap']], ['ear', 11, ['Pendientes hamburguesa', 'Burger earrings']]],
    luz: [['bag', 13, ['Riñonera de motera', 'Biker fanny pack']], ['hat', 45, ['Gorra de noche', 'Night sky cap']], ['ear', 12, ['Lunas', 'Moon earrings']]] };
  /* And so does the number of missions, whoever gave them. */
  const TOTAL = [[2, 'glasses', 25, ['Gafas en llamas', 'Flame shades']], [4, 'neck', 18, ['Guantes de boxeo', 'Boxing gloves']], [7, 'bag', 15, ['Riñonera de leopardo', 'Leopard fanny pack']], [10, 'hat', 47, ['Gorra con barra', 'Barbell cap']], [14, 'glasses', 26, ['Gafas de discos', 'Weight plate glasses']], [18, 'neck', 19, ['Medallón de campeón', 'Champion’s medallion']], [24, 'hat', 46, ['Gorra de oro', 'Golden cap']], [30, 'bag', 14, ['Riñonera de oro', 'Golden fanny pack']]];
  /* Gold medals pay apart. */
  const GOLD = [[3, 'glasses', 13, ['Gafas de oro', 'Gold shades']], [8, 'neck', 9, ['Cadena con barra de oro', 'Gold barbell chain']], [18, 'skin', 10, ['Piel de oro', 'Golden skin']]];
  const fill = (s, v) => { for (const k in v) s = s.split('{' + k + '}').join(v[k]); return s; }, name = k => T('c_' + k);

  /* ---------- what the person does now ---------- */
  const setsIn = (w, test) => (w.exercises || []).reduce((n, e) => n + (test(e) ? (e.sets || []).filter(real).length : 0), 0), pattern = e => (Engine.classify(e.title || '') || {}).key, cardioIn = w => Engine.cardioMinutes(w), legsIn = w => Engine.sets([w], 0, 9e15).legs, liftsIn = w => { const s = Engine.sets([w], 0, 9e15); return s.legs + s.upper; };
  const dayCount = list => new Set(list.map(w => dayOf(ms(w.start_time)))).size;
  function usual(now) {
    const W = Bridge.log().filter(w => ms(w.start_time) <= now && ms(w.start_time) > now - 28 * DAY), lifting = W.filter(w => liftsIn(w) > 0), sum = f => W.reduce((n, w) => n + f(w), 0);
    return { base: sum(w => setsIn(w, pattern)) / 4, legs: sum(legsIn) / 4, cardio: sum(cardioIn) / 4, long: Math.max(0, ...W.map(cardioIn)), days: dayCount(W) / 4, each: lifting.length ? lifting.reduce((n, w) => n + liftsIn(w), 0) / lifting.length : 12, lifts: Bridge.state() ? Bridge.state().strength.lifts : [] };
  }
  /* The weight to put on the bar for a share of the estimated maximum, on real plates. up: never below. */
  function weight(l, share, up) {
    const o = Bridge.tools(), load = l.max * share, bar = l.f === 'body' ? load - o.bw : l.f === 'assist' ? o.bw - load : load / l.f, step = (l.f >= 2 ? 1 : 2.5) * (o.lb ? 2 : 1), k = o.lb ? 2.2046226218 : 1, help = l.f === 'assist';
    const round = up !== help ? (up ? Math.ceil(bar * k / step - .001) : Math.floor(bar * k / step + .001)) : help ? Math.ceil(bar * k / step - .001) : Math.floor(bar * k / step + .001);
    return Math.max(0, round * step / k);
  }
  const share = (reps, spare) => 1 / (1 + (reps + spare) / 30);
  const lift = (l, reps, spare, n) => ({ k: 'lift', key: l.key, title: l.title, id: String(l.template == null ? '' : l.template), f: l.f, kg: weight(l, share(reps, spare)), r: reps, n });
  /* A record: five reps with one step more than those the best set is worth. */
  function record(l) { const g = { ...lift(l, 5, 0, 1), kg: weight(l, share(5, 0) * 1.02, true) }; if (l.reps >= 5 && typeof l.f === 'number' && g.kg <= l.kg) { const o = Bridge.tools(), step = (l.f >= 2 ? 1 : 2.5) * (o.lb ? 2 / 2.2046226218 : 1); g.kg = l.kg + step; } return g; }

  /* The goals of mission ch, from what is usual today. The last one is the gold extra. */
  function goals(coach, ch, now, food) {
    const u = usual(now), c = ch % SIZE, g = (k, n, m) => ({ k, n, ...(m ? { m } : {}) }), [a, b, d] = u.lifts, base = v => g('base', clamp(Math.round(v), 6, 20)), easy = n => g('easy', n, clamp(Math.round(u.each / 2), 5, 10));
    if (coach === 'charly') {
      if (c === 0 || !a) { const first = base(u.base * .9); return [first, g('days', 2), g('base', first.n + 3)]; } // gold always asks for more
      if (c === 1) return [lift(a, 5, 3, 3), b ? lift(b, 5, 3, 3) : base(u.base), d ? lift(d, 5, 3, 3) : base(u.base + 2)];
      if (c === 2) return [lift(a, 5, 2, 3), base(u.base + 2), b ? lift(b, 5, 2, 3) : base(u.base + 4)];
      if (c === 3) return [easy(2), g('cardio', 20)];
      if (c === 4) return [lift(a, 3, 2, 3), b ? lift(b, 3, 2, 3) : base(u.base), d ? lift(d, 3, 2, 3) : base(u.base + 2)];
      return [record(a), base(u.base * .8), b ? record(b) : g('days', 3)];
    }
    if (coach === 'travis') {
      const s = u.lifts.find(l => l.key === 'squat'), h = u.lifts.find(l => l.key === 'hinge'), legs = (add, lo, hi) => g('legs', clamp(Math.round(u.legs + add), lo, hi));
      if (c === 0) return [legs(3, 6, 10), g('legdays', 2)];
      if (c === 1) return [g('legdays', 2), legs(2, 8, 14), s ? lift(s, 8, 4, 2) : legs(4, 10, 16)];
      if (c === 2) return [g('squat', 4), g('hinge', 4), h ? lift(h, 8, 4, 2) : legs(3, 10, 16)];
      if (c === 3) return [g('legs', clamp(Math.round(u.legs / 2), 4, 6)), g('cardio', 20)];
      if (c === 4) return [legs(2, 10, 16), g('legdays', 2), s ? lift(s, 5, 2, 3) : legs(4, 12, 18)];
      return [s ? record(s) : h ? record(h) : legs(3, 12, 18), g('legdays', 2), s && h ? record(h) : g('legdays', 3)];
    }
    if (coach === 'goran') {
      const min = (f, lo) => g('cardio', clamp(five(u.cardio * f), lo || 20, 240)), long = (f, lo) => g('long', clamp(five(u.long * f), lo, 90));
      return [[min(1), g('runs', 2), g('runs', 3)], [long(1.1, 15), min(1.1, 30), g('runs', 3)], [g('runs', 3), min(1.15, 40), min(1.3, 50)], [g('runs', 2), g('legs', 4)], [min(1.2, 50), g('runs', 3), long(1.1, 20)], [long(1.2, 25), min(1.1, 50), g('runs', 4)]][c];
    }
    if (coach === 'tony') {
      const n = clamp(Math.round(u.days) || 1, 2, 4), more = clamp(n + 1, 3, 4);
      return [[g('days', Math.min(3, n)), g('days', Math.min(3, n) + 1)], [g('days', n), g('runs', 1), g('weekend', 1)], [g('days', n), g('legdays', 1), g('runs', 1)], [g('days', 2), easy(1), g('weekend', 1)], [g('days', more), g('weekend', 1)], [g('days', more), g('legdays', 1), g('runs', 1), g('weekend', 1)]][c];
    }
    if (coach === 'luz') {
      const legs = n => g('legs', clamp(Math.round(u.legs + n), 4, 14)), min = (f, lo) => g('cardio', clamp(five(u.cardio * f), lo, 200));
      return [[g('days', 2), g('legs', 4), g('runs', 1)], [base(u.base), legs(1), min(1, 20)], [g('days', 3), min(1.1, 30), legs(2)], [easy(1), g('cardio', 20), g('runs', 2)], [base(u.base + 2), legs(2), min(1.15, 40)], [a ? record(a) : base(u.base + 3), legs(2), min(1.2, 45)]][c];
    }
    /* Without a food target only logging is asked for. */
    if (!food || !food.protein) return [[g('log', 3), g('log', 5)], [g('log', 4), g('log', 6)], [g('log', 5), g('log', 6)], [g('log', 4), g('log', 6)], [g('log', 6), g('log', 7)], [g('log', 6), g('log', 7)]][c];
    return [[g('log', 3), g('log', 5)], [g('log', 5), g('prot', 2)], [g('prot', 3), g('log', 4), g('prot', 4)], [g('kcal', 3), g('log', 4), g('prot', 3)], [g('prot', 5), g('kcal', 3)], [g('prot', 5), g('kcal', 4), g('log', 7)]][c];
  }

  /* ---------- progress ---------- */
  function count(g, from, to, food) {
    const W = Bridge.log().filter(w => ms(w.start_time) >= from && ms(w.start_time) <= to), sum = f => W.reduce((n, w) => n + f(w), 0), F = ((food && food.days) || []).filter(d => d.t >= dayOf(from) && d.t <= to), o = Bridge.tools();
    switch (g.k) {
      case 'base': return sum(w => setsIn(w, pattern)); case 'legs': return sum(legsIn); case 'squat': case 'hinge': return sum(w => setsIn(w, e => pattern(e) === g.k));
      case 'days': return dayCount(W); case 'legdays': return dayCount(W.filter(w => legsIn(w) >= 3)); case 'runs': return dayCount(W.filter(w => cardioIn(w) >= 10)); case 'weekend': return W.some(w => [0, 6].includes(new Date(w.start_time).getDay())) ? 1 : 0;
      case 'cardio': return Math.floor(sum(cardioIn)); case 'long': return Math.floor(Math.max(0, ...W.map(cardioIn))); case 'easy': return W.filter(w => { const n = liftsIn(w); return n >= 2 && n <= g.m; }).length;
      case 'lift': { const c = { f: g.f }, want = Engine.load(c, { weight_kg: g.kg }, o.bw) - .05; return sum(w => (w.exercises || []).reduce((n, e) => n + (e.title === g.title ? (e.sets || []).filter(s => real(s) && s.reps >= g.r && Engine.load(c, s, o.bw) >= want).length : 0), 0)); }
      case 'log': return F.filter(d => d.meals >= 2).length; case 'prot': return food && food.protein ? F.filter(d => d.protein >= food.protein * .9).length : 0;
      /* Today only counts once it is over: calories can still go up. */
      case 'kcal': return food && food.kcal ? F.filter(d => d.t < dayOf(to) && Math.abs(d.kcal - food.kcal) <= food.kcal * .12).length : 0; }
    return 0;
  }
  const bar = g => g.f === 'assist' && g.kg > 0 ? T('assist', { kg: Bridge.tools().kg(g.kg) }) : g.f === 'body' ? (g.kg > 0 ? '+' + Bridge.tools().kg(g.kg) : T('bwOnly')) : g.kg > 0 ? Bridge.tools().kg(g.kg) : T('bwOnly');
  function words(g) { if (g.k === 'lift') return fill(L(GOAL[g.n > 1 ? 'lift' : 'lift1']), { x: Exercises.name(g.title), w: bar(g), r: g.r, n: g.n }); const single = { legdays: 'legday', runs: 'run', easy: 'easy1' }[g.k]; return fill(L(GOAL[g.n === 1 && single ? single : g.k]), { n: g.n, m: g.m }); }
  const rows = (list, from, to, food) => list.map((g, i) => { const now = from == null ? 0 : count(g, from, to, food); return { text: words(g), now: Math.min(now, g.n), goal: g.n, done: now >= g.n, gold: i === list.length - 1 }; });

  const read = s => { try { const o = JSON.parse(s); if (o && Array.isArray(o.log)) return o; } catch (e) { } return { coach: null, active: null, log: [] }; };
  function prizes(s) {
    const gold = s.log.filter(x => x.gold).length, kit = s.kit || {}, out = [];
    for (const k of KEYS) KIND.forEach((kind, i) => { const [v, label] = PRIZE[k][i] || [0, null], part = i % 2 ? null : kind, got = passed(s, k) > i, more = MORE[i];
      out.push({ id: k + i, coach: k, kind, name: label ? L(label) : fill(T('pz_duoN'), { x: name(k) }), what: T('pz_' + kind), from: fill(T('pz_from'), { x: name(k), n: i + 1 }), part, value: part ? v : 0, colors: kind === 'style' ? v : [], got, on: got && !part && kit[kind] === k },
        { id: k + i + 'g', coach: k, kind: more, name: L(EXTRA[k][i]), what: T('pz_x' + more), from: fill(T('pz_fromG'), { x: name(k), n: i + 1 }), part: more, value: FIRST[more] + KEYS.indexOf(k), colors: [], got: golden(s, k, i), on: false });
      if (i % 2) { const [part, value, label] = ALSO[k][(i - 1) / 2]; out.push({ id: k + i + 'b', coach: k, kind: part, name: L(label), what: T('pz_x' + part), from: fill(T('pz_from'), { x: name(k), n: i + 1 }), part, value, colors: [], got, on: false }); } });
    TOTAL.forEach(([n, part, value, label]) => out.push({ id: 'total' + n, coach: '', kind: part, name: L(label), what: T('pz_x' + part), from: fill(T('pz_count'), { n, m: Math.min(n, s.log.length) }), part, value, colors: [], got: s.log.length >= n, on: false }));
    GOLD.forEach(([n, part, value, label]) => out.push({ id: 'gold' + n, coach: '', kind: part, name: L(label), what: T('pz_' + part), from: fill(T('pz_gold'), { n, m: Math.min(n, gold) }), part, value, colors: [], got: gold >= n, on: false }));
    return out;
  }
  /* What the video wears: only things already won. */
  function kitOf(s) { const k = {}; for (const p of prizes(s)) if (p.on) k[p.kind] = p.coach; return k; }
  const look = kit => ({ nick: kit.nick ? L(PRIZE[kit.nick][1][1]) : '', colors: kit.style ? PRIZE[kit.style][3][0] : null });
  /* Mission i of the trainer, passed with gold in any season. */
  const golden = (s, k, i) => s.log.some(x => x.coach === k && x.gold && x.ch % SIZE === i);
  const passed = (s, k) => s.log.filter(x => x.coach === k).length, title = (k, ch) => L(COACH[k].m[ch % SIZE][0]);
  function check(s, now, food) { const a = s.active; if (a && !a.won) { const r = rows(a.goals, a.t0, Math.min(now, a.until), food); if (r.every(x => x.gold || x.done)) a.won = Math.min(now, a.until); } return s; }

  /* The weakest side of the log decides who is recommended. */
  function best(now) { const u = usual(now), st = Bridge.state(); if (!st || u.days < 1.5) return 'tony'; if (u.legs < 5) return 'travis'; const a = st.strength.score, c = st.cardio.score; return Math.abs(a - c) < 10 ? 'luz' : a < c ? 'charly' : 'goran'; }

  let kept = read('');
  function quests(state, now, foodText) {
    const food = JSON.parse(foodText || 'null'), s = kept = check(read(state), now, food), rec = best(now), ch = s.coach ? passed(s, s.coach) : 0; let card = null;
    if (s.coach) {
      const a = s.active, over = a && !a.won && now > a.until, list = a ? a.goals : goals(s.coach, ch, now, food), r = rows(list, a ? a.t0 : null, a ? Math.min(now, a.until) : now, food), days = a ? Math.ceil((a.until - now) / DAY) : 7;
      card = { prize: ch < SIZE ? s.coach + ch : '', also: ch < SIZE && ch % 2 ? s.coach + ch + 'b' : '', extra: golden(s, s.coach, ch % SIZE) ? '' : s.coach + ch % SIZE + 'g', coach: s.coach, number: ch % SIZE + 1, season: Math.floor(ch / SIZE) + 1, title: title(s.coach, ch), brief: L(COACH[s.coach].m[ch % SIZE][1]), goals: r, phase: !a ? 'offer' : a.won ? 'won' : over ? 'over' : 'on', left: !a || a.won || over ? '' : days <= 1 ? L(SAY.left1) : fill(L(SAY.left), { n: days }), until: a ? a.until : 0, nudge: fill(L(NUDGE[s.coach][a ? 0 : 1]), { t: title(s.coach, ch) }), chase: !!a && !!a.won && now <= a.until && !r[r.length - 1].done, session: !!a && !over && !!plan(s, now) };
    }
    const n = s.log.length, gold = s.log.filter(x => x.gold).length;
    return J({ state: J(s), prizes: prizes(s), kit: J(kitOf(s)), card, done: n, gold, rank: L(SAY.rank).split('|')[n >= 24 ? 5 : n >= 12 ? 4 : n >= 6 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0], coaches: KEYS.map(k => {
      const p = passed(s, k), start = Math.floor(p / SIZE) * SIZE, mine = s.log.filter(x => x.coach === k);
      return { key: k, name: name(k), about: L(COACH[k].about), how: L(COACH[k].how), rec: k === rec, hired: k === s.coach, done: p - start, season: start / SIZE + 1, path: COACH[k].m.map((m, i) => { const x = mine[start + i]; return { title: L(m[0]), prize: L((PRIZE[k][i] || [0, SAY.star])[1]) + (i % 2 ? ', ' + L(ALSO[k][(i - 1) / 2][2]) : ''), extra: L(EXTRA[k][i]), golden: golden(s, k, i), state: x ? (x.gold ? 'gold' : 'done') : start + i === p ? 'now' : 'lock' }; }) }; }) });
  }
  /* hire, accept (also to try again), collect. Changing trainer drops the mission under way, never the finished ones. */
  function questAct(state, now, foodText, act, coach) {
    const food = JSON.parse(foodText || 'null'), s = check(read(state), now, food);
    if (act === 'hire' && COACH[coach] && s.coach !== coach) { s.hires = (s.hires || (s.coach ? [[0, s.coach]] : [])).concat([[now, coach]]).slice(-20); s.coach = coach; s.active = null; }
    if (act === 'accept' && s.coach && !(s.active && s.active.won)) { const ch = passed(s, s.coach); s.active = { coach: s.coach, ch, t0: now, until: plus(dayOf(now), 8) - 1, goals: goals(s.coach, ch, now, food), won: null }; }
    if (act === 'collect' && s.active && s.active.won) { const a = s.active, r = rows(a.goals, a.t0, Math.min(now, a.until), food); s.log.push({ coach: a.coach, ch: a.ch, t0: a.t0, t: a.won, gold: r[r.length - 1].done }); s.active = null; }
    /* Nicknames, colors and guests go on and off; clothes live in the profile. */
    if (act === 'wear') { const p = prizes(s).find(x => x.id === coach); if (p && p.got && !p.part) s.kit = { ...s.kit, [p.kind]: p.on ? '' : p.coach }; }
    return J(s);
  }
  /* The demo has just moved to the leg coach: one workout is enough to pass the mission. */
  function questDemo(now) { const s = { coach: 'travis', active: null, log: [{ coach: 'charly', ch: 0, t0: now - 24 * DAY, t: now - 19 * DAY, gold: true }, { coach: 'charly', ch: 1, t0: now - 18 * DAY, t: now - 12 * DAY, gold: false }] }; return questAct(J(s), now - 4 * DAY, 'null', 'accept'); }

  /* ---------- the workout for the mission ---------- */
  function plan(s, now) {
    const a = s.active; if (!a || !/^(charly|travis|goran|luz)$/.test(a.coach)) return null;
    const o = Bridge.tools(), u = usual(now), soft = a.goals.some(g => g.k === 'easy') || a.coach === 'travis' && a.ch % SIZE === 3, ex = [], used = new Set(), W = Bridge.log().filter(w => ms(w.start_time) <= now);
    const put = (title, id, rest, c, only, sets) => { if (!id || used.has(title)) return; used.add(title); const prev = o.last(id); let n = 0; ex.push({ title, id: String(id), sup: null, rest, c, only, note: '', pinned: [], sets: sets.map(x => ({ type: x.w ? 'warmup' : 'normal', prev: x.w ? '' : o.before(prev[n++], c, only), a: x.a, b: x.b, done: false })) }); };
    if (a.coach === 'goran') {
      const seen = {}; for (const w of W) for (const e of w.exercises) if (cardioIn(one(e, now)) > 0) (seen[e.title] = seen[e.title] || { n: 0, id: e.exercise_template_id }).n++;
      const top = Object.keys(seen).sort((x, y) => seen[y].n - seen[x].n)[0]; if (!top) return null;
      const long = a.goals.find(g => g.k === 'long'), total = a.goals.find(g => g.k === 'cardio'), runs = a.goals.find(g => g.k === 'runs'), done = total ? count(total, a.t0, now) : 0, turns = Math.max(1, (runs ? runs.n : 2) - count({ k: 'runs' }, a.t0, now)), min = long && count(long, a.t0, now) < long.n ? long.n : clamp(five(((total ? total.n : 40) - done) / turns), 15, 90);
      put(top, seen[top].id, 0, true, null, [{ a: String(min), b: '' }]);
    } else {
      /* Rusty after three weeks without a movement: ten per cent less. */
      const lastOf = key => Math.max(0, ...W.filter(w => w.exercises.some(e => pattern(e) === key)).map(w => ms(w.start_time))), fit = l => now - lastOf(l.key) > 21 * DAY ? .9 : 1;
      const add = (l, reps, spare, n, goal) => { const kg = goal ? goal.kg : weight(l, share(reps, spare) * fit(l)), heavy = typeof l.f === 'number' && l.f < 2 && kg >= 30, warm = heavy && Bridge.pays() ? [[.5, 8], [.75, 4]].map(([p, r]) => ({ w: true, a: o.num(weight({ ...l, max: kg * l.f }, p)), b: String(r) })) : []; put(l.title, l.template, 150, false, null, warm.concat(Array.from({ length: n }, () => ({ a: kg > 0 || typeof l.f === 'number' ? o.num(kg) : '', b: String(reps) })))); };
      const list = a.coach === 'travis' ? u.lifts.filter(l => l.key === 'squat' || l.key === 'hinge') : u.lifts;
      for (const g of a.goals) if (g.k === 'lift' && count(g, a.t0, now) < g.n) { const l = list.find(x => x.title === g.title); if (l) add(l, g.r, 0, g.n, g); }
      for (const l of list.slice(0, 3)) add(l, soft ? 5 : 8, soft ? 8 : 4, soft ? 2 : 3);
      /* Legs get up to two more exercises the person already does. */
      if (a.coach === 'travis') { const seen = {}; for (const w of W) for (const e of w.exercises) if (!pattern(e) && Engine.sets([one(e, now)], 0, 9e15).legs > 0) (seen[e.title] = seen[e.title] || { n: 0, id: e.exercise_template_id, s: e.sets.filter(real)[0] }).n++;
        for (const k of Object.keys(seen).sort((x, y) => seen[y].n - seen[x].n).slice(0, soft ? 1 : 2)) put(k, seen[k].id, 90, false, seen[k].s.weight_kg ? null : 'b', Array.from({ length: soft ? 2 : 3 }, () => ({ a: seen[k].s.weight_kg ? o.num(seen[k].s.weight_kg) : '', b: String(seen[k].s.reps) }))); }
    }
    return ex.length ? { title: title(a.coach, a.ch), start: now, ex } : null;
  }
  const questSession = (state, now) => J(plan(read(state), now));

  /* What the trainers write, for the inbox. */
  function questMail() { const out = [], a = kept.active, hi = (x, t) => out.push({ id: 'q' + x.t0, from: x.coach, t, text: L(COACH[x.coach].m[x.ch % SIZE][1]), action: 'missions' }), won = x => { const p = L(SAY.won).split('|'); out.push({ id: 'qw' + x.t0, from: x.coach, t: x.t || x.won, text: fill(p[x.ch % p.length], { t: title(x.coach, x.ch) }), action: 'missions' }); };
    for (const x of kept.log) { hi(x, x.t0); won(x); } if (a) { hi(a, a.t0); if (a.won) won(a); } return out; }
  /* Who was your trainer at that moment. Before hiring anyone it is the house coach. */
  const trainer = t => { const h = kept.hires; if (h) { const x = h.filter(y => y[0] <= t).pop(); return x ? x[1] : 'tito'; } return kept.coach || 'tito'; };
  /* A mission that asks for less work: nobody laughs at lighter sets then. */
  const easyWeek = () => !!kept.active && kept.active.goals.some(g => g.k === 'easy');
  let called = null, said = -1; const prizeName = (part, i) => { if (said !== Lang.cur) { said = Lang.cur; called = prizes(read('')); } const p = called.find(x => x.part === part && x.value === i); return p ? p.name : ''; };
  Object.assign(Bridge, { prizeName, trainer, easyWeek, quests, questAct, questDemo, questSession, questMail, look });
})();
