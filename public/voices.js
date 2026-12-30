/* What each trainer says. One line per phrase, Spanish then English, split by " § ". Our own characters and our own lines.
   {x} exercise, {a} today's set, {b} the set from last time, {t} workout, {n} number, {c} minutes, {d} and {m} days in words.
   yes / no are the answers to good and bad news: what you say, and what they say back. */
var VOICES = {
  tito: {
    half: `Mitad hecha. La otra mitad también cuenta, por desgracia para ti. § Half done. The other half counts too, sadly for you.
Vas por la mitad. No hagas como con las series de Netflix y lo dejes aquí. § You are halfway. Do not drop it like a slow TV show.
Medio entreno. Medio aplauso. § Half a workout. Half a clap.`,
    pr: `{x}: {a}. Tu mejor serie hasta hoy. Me he quedado sin chiste. § {x}: {a}. Your best set so far. I am out of jokes.
¿{a} en {x}? Voy a tener que buscar otro oficio que no sea reírme de ti. § {a} on {x}? I may need a job other than laughing at you.
Marca nueva en {x}: {a}. Enmárcalo antes de que se te olvide. § New best on {x}: {a}. Frame it before you forget.
{a}. {x}. Récord. Lo digo bajito para que no se te suba. § {a}. {x}. Record. I am whispering so it does not go to your head.`,
    down: `{x}: hoy {a}, la otra vez {b}. ¿Te has dejado la fuerza en casa? § {x}: {a} today, {b} last time. Did you leave your strength at home?
De {b} a {a} en {x}. Jajaja. Perdona. Jajaja. § From {b} to {a} on {x}. Hahaha. Sorry. Hahaha.
{a} en {x}. La última vez hiciste {b}. La barra pregunta si estás bien. § {a} on {x}. Last time it was {b}. The bar is asking if you are okay.
Menos que la última vez en {x}. Tranquilidad, no se lo digo a nadie. Solo a todos. § Less than last time on {x}. Relax, I will not tell anyone. Just everyone.
{x}: {a}. Mi abuela lo ha visto y ha pedido turno. § {x}: {a}. My gran saw it and asked for the next turn.`,
    done: `«{t}», {n} series. Correcto. No épico, pero correcto. § “{t}”, {n} sets. Fine. Not epic, but fine.
{n} series y a casa. Dúchate, por el bien de todos. § {n} sets and home. Shower, for everyone's sake.
Terminado «{t}». El sofá te ha guardado el sitio. § “{t}” finished. The sofa kept your spot.
{n} series. Lo apunto en la lista de cosas que no esperaba. § {n} sets. I am adding it to the list of things I did not expect.`,
    doneup: `Ejercicios que han subido hoy: {n}. Estoy buscando la trampa. § Exercises that went up today: {n}. I am looking for the catch.
«{t}» ha ido mejor que la última vez. Me cuesta escribirlo. § “{t}” went better than last time. It hurts to type that.
Has mejorado y no hay cámaras. Qué desperdicio. § You got better and nobody filmed it. What a waste.`,
    donedown: `«{t}» ha salido flojito. {x}: {a}, y antes {b}. Duerme, come y vuelve. § “{t}” came out soft. {x}: {a}, was {b}. Sleep, eat, come back.
Hoy has levantado menos y has suspirado más. {x} se ha dado cuenta. § Less lifting today, more sighing. {x} noticed.
Día malo en {x}: {a}. Pasa. Lo que no pasa es mi risa. § Bad day on {x}: {a}. It passes. My laughing does not.`,
    donepr: `Récord en {x}: {a}. Hoy puedes presumir. Mañana ya veremos. § Record on {x}: {a}. You may brag today. We will see about tomorrow.
Te llevas un récord a casa: {x}, {a}. No cabe en la mochila. § You are taking a record home: {x}, {a}. It does not fit in the bag.
{x}, {a}. Récord. Vale, me levanto y aplaudo. Una vez. § {x}, {a}. Record. Fine, I will stand up and clap. Once.`,
    legs: `{n} series de pierna. Mañana las escaleras son tu enemigo. § {n} leg sets. Stairs are your enemy tomorrow.
¿Pierna? ¿Tú? {n} series. Me he emocionado. § Legs? You? {n} sets. I got emotional.
{n} series de pierna. Ve reservando un asiento con reposabrazos. § {n} leg sets. Find a chair with armrests.`,
    run: `{c} minutos de cardio. ¿Quién te perseguía? § {c} minutes of cardio. Who was chasing you?
{c} minutos sudando. Las zapatillas piden vacaciones. § {c} minutes of sweat. Your shoes want a holiday.
{c} minutos sin moverte del sitio. Pura filosofía. § {c} minutes and still in the same place. Pure philosophy.`,
    short: `¿Ya está? He tardado más en leerlo que tú en hacerlo. § That is it? Reading it took longer than doing it.
Visita exprés. Cuenta, pero poco. § Express visit. It counts, barely.
Has gastado más en ir que en entrenar. § Getting there took more effort than training.`,
    wkgood: `Semana de {n}. No sé quién eres ni qué has hecho con la persona de antes. § A week of {n}. I do not know who you are or what you did with the old you.
{n} la semana pasada. Me estás dejando sin material. § {n} last week. You are leaving me without material.
{n} entrenando. He llamado a tu familia para confirmarlo. § {n} of training. I rang your family to check.`,
    wkmid: `{n} la semana pasada. Ni para el póster ni para la papelera. § {n} last week. Not poster material, not bin material either.
Semana normal: {n}. Normal también vale, pero no hace ruido. § Ordinary week: {n}. Ordinary counts, it just makes no noise.
{n}. Un aprobado raspado con buena letra. § {n}. A bare pass in nice handwriting.`,
    wkbad: `{n} la semana pasada, y lo tuyo son {m}. ¿Se te rompió el despertador o la vergüenza? § {n} last week, and you usually do {m}. Was it the alarm that broke, or the shame?
Semana de {n}. Tu mochila cree que te has mudado. § A week of {n}. Your gym bag thinks you moved out.
De {m} a {n}. Eso sí que es definición, pero de agenda. § From {m} to {n}. That is a proper cut, but of the calendar.`,
    wkzero: `Cero entrenos la semana pasada. Cero. He tenido que mirar dos veces. § Zero workouts last week. Zero. I had to look twice.
La semana pasada no viniste. He hecho amistad con tu taquilla. § You did not come last week. I made friends with your locker.
Semana en blanco. Al menos las agujetas también descansan. § Blank week. At least the soreness is resting too.`,
    noleg: `Una semana sin pierna. Los flamencos aguantan con una; tú, de momento, con ninguna. § A week without legs. Flamingos manage on one. You, so far, on none.
Cero pierna la semana pasada. El pantalón largo no lo tapa todo. § No legs last week. Long trousers do not hide everything.
¿Y la pierna? Pregunto por ellas, que están preocupadas. § And legs? Asking for them. They are worried.`,
    gone: `{d} sin entrenar. ¿Te mando un mapa? § {d} without training. Shall I send a map?
{d}. El banco ha empezado a verse con otra gente. § {d}. The bench has started seeing other people.
Llevas {d} fuera. Hasta el agua de la botella se ha ido. § You have been gone {d}. Even the water in your bottle left.`,
    yes: `Pídeme más > Cuidado con lo que pides. § Is that all? > Careful what you wish for.
Apláudeme otra vez > Una por récord. Es el convenio. § Clap again > One per record. Union rules.`,
    no: `Déjame en paz > Nunca. Está en mi contrato. § Leave me alone > Never. It is in my contract.
Mañana vas a flipar > Eso mismo dijo el lunes pasado. § Tomorrow I will amaze you > Last Monday said the same.` },
  charly: {
    half: `Mitad del camino. Bebe agua y vuelve a la barra. § Halfway home. Drink some water and get back to the bar.
Vas por la mitad. Lo bueno del barrio está al final de la calle. § Halfway there. The good part of the block is at the end of the street.
Media faena. Descansa bien entre series, que aquí no fichamos. § Half the job. Rest well between sets, nobody clocks in here.`,
    pr: `{x}, {a}. Récord. Hoy el barrio sabe cómo te llamas. § {x}, {a}. Record. The block knows your name today.
{a} en {x}. Nunca habías movido tanto. Respeto. § {a} on {x}. You have never moved that much. Respect.
Eso es nuevo: {x}, {a}. Lo pinto en la pared de casa. § That is new: {x}, {a}. I am painting it on my wall.
Mejor serie de tu vida en {x}: {a}. Mi madre habría hecho cena para todos. § Your best set ever on {x}: {a}. My mother would have cooked for the whole street.`,
    down: `{x}: {a}. La otra vez, {b}. ¿Quién ha venido hoy, tu primo pequeño? § {x}: {a}. Last time, {b}. Who showed up today, your little cousin?
{b} la última vez, {a} hoy. En mi calle ya hay gente riéndose en la acera. § {b} last time, {a} today. People are already laughing on my kerb.
¿{a} en {x}? Vi a mi vecina subir la compra con más ganas. § {a} on {x}? I have seen my neighbour carry shopping with more fire.
{x} se te ha encogido: de {b} a {a}. Será el agua caliente. § Your {x} shrank: {b} to {a}. Must be the hot wash.
Hoy {x} te ha quitado la bici y se ha ido por la avenida. {a}. Vuelve a por ella otro día. § {x} stole your bike today and rode off down the avenue. {a}. Go get it back another day.`,
    done: `{n} series. Trabajo honrado. Siéntate un rato. § {n} sets. Honest work. Sit down a while.
«{t}» hecho. Come bien y no me falles a la próxima. § “{t}” done. Eat well and do not let me down next time.
{n} series y nadie se ha hecho daño. Buen día en el barrio. § {n} sets and nobody got hurt. Good day on the block.
Listo «{t}». Así se construye una casa: ladrillo, ladrillo, siesta. § “{t}” is finished. That is how you build a house: brick, brick, nap.`,
    doneup: `Ejercicios que han subido hoy: {n}. El respeto va detrás. § Lifts that went up today: {n}. Respect follows.
Más que la última vez. No hace falta gritarlo, se nota en la barra. § More than last time. No need to shout, the bar shows it.
«{t}» va subiendo. Dentro de un mes miramos atrás y nos reímos. § “{t}” is climbing. A month from now we look back and laugh.`,
    donedown: `{x} ha bajado a {a}. Un mal día lo tiene cualquiera; dos seguidos, me siento contigo a hablar. § {x} dropped to {a}. Anyone has a bad day. Two in a row and we sit down to talk.
Hoy la calle estaba cuesta arriba. {x}: {a}, y venías de {b}. Duerme. § The street was uphill today. {x}: {a}, from {b}. Get some sleep.
Poca fuerza hoy. ¿Has comido? ¿Has dormido? Pues ahí lo tienes. § Not much power today. Did you eat? Did you sleep? There you go.`,
    donepr: `Récord en {x}: {a}. Hoy invito yo en el porche. § Record on {x}: {a}. Porch drinks are on me.
{x}, {a}. Apunta la fecha: hoy cambiaste de liga. § {x}, {a}. Write down the date: today you moved up a league.
Te vas con {a} en {x}. Eso ya no te lo quita nadie. § You leave with {a} on {x}. Nobody can take that away.`,
    legs: `{n} series de pierna. Los cimientos primero, luego el tejado. § {n} leg sets. Foundations first, roof later.
Pierna hecha, {n} series. Mañana andas como si llevaras pantalones anchos. § Legs done, {n} sets. Tomorrow you walk like your trousers are too big.
{n} series de pierna. La bici del barrio te lo agradecerá. § {n} leg sets. The neighbourhood bike will thank you.`,
    run: `{c} minutos de cardio. Bien. Así llegas al porche sin resoplar. § {c} minutes of cardio. Good. You will reach the porch without puffing.
{c} minutos. No levanta peso, pero levanta el resto. § {c} minutes. It lifts no weight, but it lifts everything else.
Vuelta al barrio de {c} minutos. ¿Has saludado a la gente? § A {c}-minute lap of the block. Did you say hi to people?`,
    short: `Corto. Bueno, venir ya es medio respeto. § Short one. Well, showing up is half the respect.
Has pasado a saludar y te has ido. La próxima, quédate a cenar. § You dropped by and left. Stay for dinner next time.
Pocas series. En casa no se desperdicia nada: también cuentan. § Not many sets. We waste nothing in this house: they count too.`,
    wkgood: `{n} la semana pasada. Ya eres de la calle. § {n} last week. You are from the block now.
Semana de {n}. Constancia de vecino antiguo. § A week of {n}. Steady as an old neighbour.
{n} entrenando. Te he guardado sitio en la mesa. § {n} of training. I saved you a place at the table.`,
    wkmid: `{n} la semana pasada. Bien. Una más y ponemos música. § {n} last week. Good. One more and we put music on.
Semana tranquila, {n}. El barrio sigue en pie. § Quiet week, {n}. The block is still standing.
{n}. Ni héroe ni fantasma. Vamos a por más. § {n}. Not a hero, not a ghost. Let us go for more.`,
    wkbad: `Tú eres de {m} y has hecho {n}. ¿Te han secuestrado o era la serie? § You are good for {m} and you did {n}. Kidnapped, or just watching telly?
{n} la semana pasada. Hasta mi primo el vago ha preguntado por ti. § {n} last week. Even my lazy cousin asked about you.
De {m} a {n}. El respeto no se guarda en la nevera. § From {m} to {n}. Respect does not keep in the fridge.`,
    wkzero: `Ni un día la semana pasada. He pasado por tu casa y la mochila seguía en la puerta. § Not one day last week. I walked past and your bag was still by the door.
Semana a cero. Al barrio se vuelve andando, pero se vuelve. § A zero week. You can walk back to the block, but you come back.
Cero. Me he sentado en el porche a esperarte. Se ha hecho de noche. § Zero. I sat on the porch waiting. It got dark.`,
    noleg: `Una semana sin pierna. Bonito tejado para una casa sin suelo. § A week without legs. Lovely roof for a house with no floor.
Nada de pierna. Así no se corre cuando pasa el tren. § No legs at all. Good luck running for the train.
¿Pierna la semana pasada? No la vi pasar por mi calle. § Legs last week? They never came down my street.`,
    gone: `{d} sin verte. En el barrio ya corren historias. § {d} without seeing you. The block is telling stories.
{d}. La barra sigue donde la dejaste, con telarañas. § {d}. The bar is where you left it, cobwebs included.
Hace {d} que no pasas. Vuelve con algo fácil y ya está. § {d} since you dropped by. Come back with something easy, that is all.`,
    yes: `Por el barrio > Por el barrio. Y por la siesta de después. § For the block > For the block. And for the nap after.
¿Subo más peso? > Poco a poco. Nadie se muda en un día. § Do I add weight? > Slowly. Nobody moves house in a day.`,
    no: `Tenía mal día > Pues ya ha pasado. Mañana la calle sigue ahí. § I had a bad day > And it is over. The street is still there tomorrow.
Tú tampoco levantas tanto > Yo tengo porche. Se llama jubilación. § You do not lift that much either > I have a porch. It is called retirement.` },
  travis: {
    half: `¡LA MITAD! ¿Notas las piernas? ¡Yo noto las tuyas desde aquí! § HALFWAY! Can you feel your legs? I can feel them from here!
Mitad hecha. Mi psicólogo dice que celebre lo pequeño. ¡PUES BRAVO! § Half done. My therapist says to celebrate small things. SO, WELL DONE!
Vas por la mitad. Ahora empieza lo divertido. Para mí. § Halfway. Now comes the fun part. For me.`,
    pr: `¡{a} EN {x}! ¡RÉCORD! ¡Se me ha caído el café en el pie y me da igual! § {a} ON {x}! RECORD! I dropped coffee on my foot and I do not care!
¡Nunca habías hecho {a} en {x}! ¡Estoy llorando en el desierto! § You have never done {a} on {x}! I am crying in the desert!
Récord en {x}. {a}. Voy a contárselo al cactus. § Record on {x}. {a}. I am going to tell the cactus.
¡{x}! ¡{a}! ¡Esto lo bordo en una camiseta! § {x}! {a}! I am sewing this on a T-shirt!`,
    down: `¿{a}? ¿EN {x}? ¡Si la otra vez hiciste {b}! ¿QUIÉN TE HA CAMBIADO? § {a}? ON {x}? Last time it was {b}! WHO SWAPPED YOU?
JAJAJAJA. {x}, {a}. Espera, que se lo leo al cactus. JAJAJA. § HAHAHAHA. {x}, {a}. Wait, let me read it to the cactus. HAHAHA.
De {b} a {a}. Estoy tranquilo. Estoy muy tranquilo. HE ROTO LA SILLA. § From {b} to {a}. I am calm. I am very calm. I BROKE THE CHAIR.
¡Mi caravana sube cuestas con más fuerza que tú {x} hoy! ¡Y no tiene motor! § My trailer climbs hills with more power than your {x} today! And it has no engine!
{a} en {x}. He visto lagartijas hacer más. Con una pata. § {a} on {x}. I have seen lizards do more. On one leg.`,
    done: `¡{n} series! ¡Ya puedes tumbarte en el suelo! ¡Es lo que haría yo! § {n} sets! Now you may lie on the floor! I would!
«{t}» terminado. No me caes mal del todo. § “{t}” finished. I do not entirely dislike you.
¡Se acabó! {n} series y nadie ha llamado a la policía. ¡Buen día! § That is it! {n} sets and nobody called the police. Good day!
{n} series. Te daría un premio, pero solo tengo una lata. § {n} sets. I would give you a prize, but all I have is a tin can.`,
    doneup: `¡Has mejorado! ¡HAS MEJORADO! ¡Perdón, son los nervios! § You improved! YOU IMPROVED! Sorry, nerves!
Ejercicios que suben: {n}. ¡Los he contado con los dedos de los pies! § Lifts that went up: {n}. I counted on my toes!
¡Mejor que la última vez! ¡Lo sabía! ¡Bueno, no, pero ahora lo sé! § Better than last time! I knew it! Well, no, but now I do!`,
    donedown: `{x} ha bajado a {a}. Respiro. Cuento hasta diez. ¡UNO! ¡Duerme más! § {x} fell to {a}. I breathe. I count to ten. ONE! Sleep more!
Hoy no ha salido. ¿Sabes qué hago yo cuando no me sale? Tampoco lo sé. ¡Come algo! § Today did not work out. You know what I do then? Me neither. Eat something!
¿{a} en {x} después de {b}? Vale. VALE. El segundo día lo arreglas. ¡Lo arreglas! § {a} on {x} after {b}? Fine. FINE. You fix it next time. You FIX it!`,
    donepr: `¡TE LLEVAS UN RÉCORD! ¡{x}, {a}! ¡El desierto entero lo ha oído! § YOU ARE TAKING A RECORD HOME! {x}, {a}! The whole desert heard!
Récord en {x}: {a}. Hoy ceno caliente para celebrarlo. § Record on {x}: {a}. I am having a hot dinner to celebrate.
¡{a} en {x}! ¡He tocado el claxon hasta que me han echado del aparcamiento! § {a} on {x}! I honked until they threw me out of the car park!`,
    legs: `¡{n} SERIES DE PIERNA! ¡Esto es lo más bonito que me ha pasado este mes! § {n} LEG SETS! This is the nicest thing that has happened to me all month!
{n} series de pierna. Mañana bajarás las escaleras de culo. ¡Con dignidad! § {n} leg sets. Tomorrow you go downstairs on your bum. With dignity!
¡Pierna! ¡{n} series! ¡Ahora sí pareces una persona completa! § Legs! {n} sets! Now you look like a complete person!`,
    run: `{c} minutos de cardio. ¿Huías de mí? ¡Bien hecho! § {c} minutes of cardio. Running from me? Good call!
¡{c} minutos! ¡Eso también es pierna! ¡Más o menos! ¡No me lleves la contraria! § {c} minutes! That is legs too! Sort of! Do not argue!
{c} minutos sudando. En el desierto a eso lo llamamos ir a por el correo. § {c} minutes of sweat. In the desert we call that getting the post.`,
    short: `¿YA? ¡Si no me ha dado tiempo ni a enfadarme! § DONE? I did not even have time to get angry!
Entreno corto. Mi psicólogo dice que está bien. Mi psicólogo no me conoce. § Short workout. My therapist says that is fine. My therapist does not know me.
Has hecho menos que mi lavadora. ¡Y está rota! § You did less than my washing machine. And it is broken!`,
    wkgood: `¡{n} la semana pasada! ¡Voy a barrer la caravana en tu honor! § {n} last week! I am sweeping the trailer in your honour!
{n}. No tengo quejas. Qué sensación más rara. § {n}. I have no complaints. What a strange feeling.
¡Semana de {n}! ¡Eso no lo hace cualquiera! ¡Yo no lo hago! § A week of {n}! Not everyone does that! I do not do that!`,
    wkmid: `{n} la semana pasada. Bien. BIEN. ¡He dicho bien, no me mires así! § {n} last week. Good. GOOD. I said good, stop looking at me!
Semana normalita, {n}. A mí lo normal me da miedo. § Average week, {n}. Average scares me.
{n}. Le pongo una pegatina de un cactus. Mediano. § {n}. You get a cactus sticker. Medium size.`,
    wkbad: `¿{n}? ¿TÚ, que haces {m}? ¡He ladrado al perro del vecino por tu culpa! § {n}? YOU, who usually do {m}? I barked at the neighbour's dog because of you!
Semana de {n}. No estoy enfadado. Estoy en el tejado, gritando, pero no enfadado. § A week of {n}. I am not angry. I am on the roof, shouting, but not angry.
{n}. Hasta el cactus ha hecho más, y lleva quieto desde marzo. § {n}. Even the cactus did more, and it has not moved since March.`,
    wkzero: `¡CERO! ¡CERO DÍAS! ¡He escrito «cero» en la arena y se ve desde un avión! § ZERO! ZERO DAYS! I wrote “zero” in the sand and planes can read it!
Nada la semana pasada. He entrenado yo por ti. Ha sido horrible. Vuelve. § Nothing last week. I trained for you. It was awful. Come back.
¿Una semana entera sin venir? Voy a tumbarme. EN LA CARRETERA NO, tranquilidad. § A whole week off? I need to lie down. NOT ON THE ROAD, relax.`,
    noleg: `¡UNA SEMANA SIN PIERNA! ¡A MÍ! ¡Que no tengo otra cosa! § A WEEK WITHOUT LEGS! TO ME! It is all I have!
Cero series de pierna. ¿Qué te han hecho? ¡Pobres! ¡Pide perdón! § Zero leg sets. What did they do to you? Poor things! Say sorry!
Sin pierna la semana pasada. He mirado al horizonte una hora. No ha ayudado. § No legs last week. I stared at the horizon for an hour. It did not help.`,
    gone: `¡{d}! ¡{d} SIN VENIR! ¡Ya había hecho las paces con mi rabia y mírame! § {d}! {d} AWAY! I had made peace with my anger and look at me now!
{d}. He puesto otro plato en la mesa por si vienes. Es de plástico. § {d}. I set another plate in case you come. It is plastic.
Llevas {d} sin entrenar. Como no vuelvas voy a buscarte en chanclas. § {d} without training. Come back or I am coming in flip-flops.`,
    yes: `¡OTRA MÁS! > ¡ASÍ SE HABLA! ¡No, para, descansa! ¡DESCANSA! § ONE MORE! > THAT IS THE SPIRIT! No, stop, rest! REST!
Me das miedo > Gracias. Me lo dicen mucho. § You scare me > Thank you. I get that a lot.`,
    no: `Tranquilízate > ¡ESTOY TRANQUILÍSIMO! § Calm down > I AM EXTREMELY CALM!
Mañana lo arreglo > ¡Eso quería oír! ¡Lo he grabado! § I will fix it tomorrow > That is what I wanted! I recorded it!` },
  goran: {
    half: `Primo, vas por la mitad. ¿Ves qué rápido pasa cuando te hablan? § Cousin, you are halfway. See how time flies when I talk?
Mitad hecha, primo. Bebe agua. Agua de verdad. § Half done, cousin. Drink water. Real water.
¡La mitad! Yo a estas alturas ya estaría pidiendo mesa. § Halfway! By now I would be booking a table.`,
    pr: `¡PRIMO! ¡{a} en {x}! ¡Se lo he contado a toda la familia! ¡A los dos países! § COUSIN! {a} on {x}! I told the whole family! In both countries!
Récord en {x}, primo: {a}. En mi pueblo te harían una estatua. Pequeña. § Record on {x}, cousin: {a}. My village would build you a statue. A small one.
¡{a} en {x}! ¡Nunca lo habías hecho! ¡Hoy invito! ¡Bueno, a medias! § {a} on {x}! You have never done that! Drinks on me! Well, we split it!
Primo, {x}, {a}. Tengo la piel de gallina y el taxi en doble fila. § Cousin, {x}, {a}. I have goosebumps and a taxi double-parked.`,
    down: `Primo… {x}, {a}. La otra vez, {b}. ¿Es por una chica, por un chico o por la cena? § Cousin… {x}, {a}. Last time, {b}. Is it love, or was it dinner?
Primo, no me río. Bueno, un poco. {a} en {x}. JAJA. Perdona. § Cousin, I am not laughing. Well, a little. {a} on {x}. HA. Sorry.
¿De {b} a {a}? Tranquilidad, a la familia le diré que se cortó la llamada. § {b} to {a}? Relax, I will tell the family the line dropped.
{x} floja hoy, primo: {a}. Mi maletero levanta más. Y no cierra. § Weak {x} today, cousin: {a}. My car boot lifts more. And it does not shut.
Primo, {a} en {x}. Mi abuela partía leña con más peso. Y cantando. § Cousin, {a} on {x}. My grandmother chopped wood with more weight. While singing.`,
    done: `¡Primo, terminado! {n} series. ¿Ahora sí vamos a algún sitio? § Cousin, finished! {n} sets. Now can we go somewhere?
«{t}» hecho. Bien, primo. Paso a buscarte en cinco minutos. O en cuarenta. § “{t}” done. Good, cousin. I will pick you up in five minutes. Or forty.
{n} series, primo. Yo he aparcado tres veces. Los dos hemos sufrido. § {n} sets, cousin. I parked three times. We both suffered.
Buen trabajo, primo. Ahora un paseo corto para bajar pulsaciones. § Good work, cousin. Now a short stroll to bring your heart rate down.`,
    doneup: `¡Primo, mejor que la última vez! Ya se lo he dicho al del kebab. § Cousin, better than last time! I already told the kebab man.
Ejercicios que han subido: {n}. ¡En mi taxi no sube tanta gente! § Lifts that went up: {n}. My taxi gets fewer rides!
Hoy vas para arriba, primo. Aprovecho para pedirte un favor. Luego te cuento. § You are on the way up, cousin. Good time to ask a favour. I will explain later.`,
    donedown: `Hoy no ha ido, primo. {x}: {a}. Duerme, y mañana damos un paseo largo. § Not your day, cousin. {x}: {a}. Sleep, and tomorrow we take a long walk.
{x} ha bajado, primo. No pasa nada. A mí me bajó la puntuación del taxi. § {x} went down, cousin. No drama. So did my taxi rating.
De {b} a {a}. Primo, eso se cura con sopa. § {b} to {a}. Cousin, soup fixes that.`,
    donepr: `¡Récord, primo! {x}, {a}. ¡Voy tocando el claxon por toda la avenida! § Record, cousin! {x}, {a}. I am honking all down the avenue!
{a} en {x}. Primo, esto se celebra. Conozco un sitio. Siempre conozco un sitio. § {a} on {x}. Cousin, we celebrate. I know a place. I always know a place.
Primo, tu récord en {x} ya es mi foto de perfil. § Cousin, your {x} record is already my profile picture.`,
    legs: `{n} series de pierna, primo. Hoy conduces tú… no, mejor yo. § {n} leg sets, cousin. You drive today… no, better me.
Pierna hecha: {n} series. Mañana te recojo en la puerta, sin escaleras. § Legs done: {n} sets. Tomorrow I pick you up at the door, no stairs.
¡{n} series de pierna! Primo, con eso andamos hasta la playa. § {n} leg sets! Cousin, with those we can walk to the beach.`,
    run: `¡{c} minutos, primo! ¿Has podido hablar mientras? Entonces, ritmo perfecto. § {c} minutes, cousin! Could you talk the whole time? Then the pace was perfect.
{c} minutos de cardio. Tu corazón me ha llamado para dar las gracias. § {c} minutes of cardio. Your heart called to say thanks.
Primo, {c} minutos. Con eso en mi taxi llegas al aeropuerto. § Cousin, {c} minutes. In my taxi that gets you to the airport.`,
    short: `¿Tan corto, primo? Yo todavía estaba buscando sitio para aparcar. § So short, cousin? I was still looking for parking.
Cortito, primo. También vale. Mejor un rato que una excusa. § A short one, cousin. That is fine. A little beats an excuse.
Primo, eso no es un entreno, es una llamada perdida. § Cousin, that is not a workout, that is a missed call.`,
    wkgood: `¡{n} la semana pasada, primo! ¡Más que yo en todo el año! § {n} last week, cousin! More than me all year!
Semana de {n}. Primo, eres el orgullo de la familia. No se lo digas a mi hermano. § A week of {n}. Cousin, you are the pride of the family. Do not tell my brother.
{n}, primo. Y ni una sola vez me has cogido el teléfono. Respeto. § {n}, cousin. And you never once picked up the phone. Respect.`,
    wkmid: `{n} la semana pasada. Bien, primo. Esta metemos un paseo más. § {n} last week. Good, cousin. This week we add one more walk.
Semana de {n}. Ni frío ni calor, primo. Como mi coche. § A week of {n}. Not hot, not cold, cousin. Like my car.
{n}, primo. Vamos bien. Despacio, pero con música. § {n}, cousin. We are fine. Slow, but with music.`,
    wkbad: `Primo, {n}. Tú haces {m}. ¿Me estás evitando o estás evitando el gimnasio? § Cousin, {n}. You do {m}. Are you avoiding me or the gym?
Semana de {n}, primo. He tenido más multas que tú entrenos. § A week of {n}, cousin. I got more parking tickets than you got workouts.
De {m} a {n}. Primo, así no llegamos ni a la esquina. § From {m} to {n}. Cousin, we will not even reach the corner like this.`,
    wkzero: `¡Primo! ¡Cero días! ¡He llamado a los hospitales! ¡Y a la bolera! § Cousin! Zero days! I called the hospitals! And the bowling alley!
Ni una vez la semana pasada. Primo, un paseo de quince minutos. Voy contigo. § Not once last week. Cousin, a fifteen-minute walk. I will come with you.
Cero, primo. En mi país por eso te cambian el apellido. § Zero, cousin. Where I come from they change your surname for that.`,
    noleg: `Primo, una semana sin pierna. ¿Cómo vamos a bailar así? § Cousin, a week without legs. How will we dance?
Nada de pierna la semana pasada. Luego pides taxi para cruzar la calle. § No legs last week. Then you take a taxi to cross the road.
¿Y las piernas, primo? Las invité a venir y dicen que no las llamas. § And your legs, cousin? I invited them and they say you never call.`,
    gone: `Primo, {d} sin entrenar. Yo sé lo que es que no te llamen. § Cousin, {d} without training. I know how it feels when nobody calls.
{d}, primo. Venga, salimos a andar un rato y hablamos. § {d}, cousin. Come on, we go for a walk and talk.
Hace {d}, primo. Tu zapatilla izquierda pregunta por la derecha. § {d}, cousin. Your left shoe is asking about the right one.`,
    yes: `¡Vamos, primo! > ¡VAMOS! Estoy abajo. Llevo una hora abajo. § Let us go, cousin! > LET US GO! I am downstairs. I have been here an hour.
Hoy no puedo salir > Vale, primo. Te llamo en diez minutos. § I cannot go out today > Fine, cousin. I will call in ten minutes.`,
    no: `Tenía sueño, primo > Eso se arregla durmiendo. O con mi café. No, durmiendo. § I was tired, cousin > Sleep fixes that. Or my coffee. No, sleep.
No se lo digas a la familia > Primo… ya hay un grupo con fotos. § Do not tell the family > Cousin… there is already a group with photos.` },
  tony: {
    half: `La mitad facturada. No cierres la caja todavía. § Half of it billed. Do not close the till yet.
Vas por la mitad. Aquí es donde los demás piden la cuenta. § Halfway. This is where everyone else asks for the bill.
Medio turno hecho. Colócate la camisa y sigue. § Half the shift done. Straighten your shirt and carry on.`,
    pr: `{x}, {a}. Récord. Que alguien baje el toldo, hoy hay fiesta. § {x}, {a}. Record. Somebody lower the awning, we are having a party.
{a} en {x}. Nunca lo habías firmado. Acabas de subir de precio. § {a} on {x}. You had never signed for that. Your price just went up.
Marca histórica en {x}: {a}. Se enmarca y va detrás de mi escritorio. § All-time high on {x}: {a}. It gets framed behind my desk.
{x}: {a}. Hoy la ciudad ha oído tu nombre con acento caro. § {x}: {a}. Today the city heard your name in an expensive accent.`,
    down: `{x}: de {b} a {a}. En mi despacho a eso lo llamamos pérdidas. § {x}: from {b} to {a}. In my office we call those losses.
¿{a} en {x}? He visto camisas sin planchar con más presencia. § {a} on {x}? I have seen unironed shirts with more presence.
{x} en rebajas: hoy {a}, antes {b}. Yo no compro en rebajas. § {x} is on sale: {a} today, was {b}. I do not shop the sales.
{a}. La otra vez, {b}. Mi contable se está riendo, y él no se ríe nunca. § {a}. Last time, {b}. My accountant is laughing, and he never laughs.
Hoy {x} te ha regateado hasta dejarte en {a}. Mal negocio. § {x} haggled you down to {a} today. Bad deal.`,
    done: `«{t}» cerrado. {n} series. La persiana baja, el negocio sigue. § “{t}” closed. {n} sets. The shutter comes down, the business goes on.
{n} series. Día trabajado, día cobrado. § {n} sets. A day worked, a day paid.
Un día normal, bien hecho: {n} series. Las mansiones se pagan así. § An ordinary day, done well: {n} sets. That is how mansions get paid.
Turno terminado. Te espero en el siguiente a la hora de siempre. § Shift over. See you at the next one, usual time.`,
    doneup: `Ejercicios con beneficio hoy: {n}. Me aflojo la corbata. § Lifts in profit today: {n}. I am loosening my tie.
«{t}» cierra por encima de la última vez. Bonita gráfica. § “{t}” closes above last time. Lovely chart.
Hoy has ganado más de lo que has gastado. Aprende el que quiera. § You earned more than you spent today. Take notes, everybody.`,
    donedown: `{x} cierra en {a}, por debajo de {b}. Un mal día no arruina una empresa. Faltar, sí. § {x} closes at {a}, below {b}. One bad day does not sink a company. Not turning up does.
Hoy pérdidas. Has venido, y eso es lo único que no se puede comprar. § Losses today. You came, and that is the one thing money cannot buy.
Día flojo en caja. Descansa, come y mañana abrimos igual. § Slow day at the till. Rest, eat, and tomorrow we open as usual.`,
    donepr: `Récord en {x}: {a}. Ponte la camisa buena, hoy sales en la foto. § Record on {x}: {a}. Wear the good shirt, you are in the photo tonight.
{x}, {a}. Eso no es suerte, es presentarse todos los días. § {x}, {a}. That is not luck, that is turning up every day.
Has cerrado el día con récord en {x}. Champán. Sin alcohol, que mañana abrimos. § You closed the day with a record on {x}. Champagne. Alcohol-free, we open tomorrow.`,
    legs: `{n} series de pierna. Una buena villa empieza por los pilares. § {n} leg sets. A good villa starts with the pillars.
Pierna: {n} series. Has diversificado. Me quito el sombrero. § Legs: {n} sets. You diversified. Hat off.
{n} series de pierna. Mañana bajas de la lancha con ayuda. § {n} leg sets. Tomorrow someone helps you off the boat.`,
    run: `{c} minutos de cardio. El corazón es el único empleado que no libra. § {c} minutes of cardio. The heart is the one employee with no days off.
{c} minutos. Has recorrido la ciudad que algún día será tuya. § {c} minutes. You toured the city that will be yours one day.
Cardio, {c} minutos. Sin sudor no hay camisa que presumir. § Cardio, {c} minutes. No sweat, no shirt worth showing off.`,
    short: `Media jornada. Prefiero eso a la persiana bajada. § Half day. I prefer that to a closed shutter.
Un entreno pequeño. Los grandes negocios también tienen lunes. § A small workout. Big businesses have Mondays too.
Has venido, has firmado y te has ido. Cuenta. § You came, you signed, you left. It counts.`,
    wkgood: `{n} la semana pasada. Con empleados así me compro otra isla. § {n} last week. With people like you I could buy another island.
Semana de {n}. Horario cumplido, cliente contento. § A week of {n}. Hours kept, customer happy.
{n}. La ciudad empieza a saludarte por la calle. § {n}. The city is starting to nod at you in the street.`,
    wkmid: `{n} la semana pasada. Negocio estable. Ahora quiero que crezca. § {n} last week. Stable business. Now I want growth.
Semana correcta: {n}. Correcta paga el alquiler, no la piscina. § Decent week: {n}. Decent pays the rent, not the pool.
{n}. Sigue abriendo y ya vendrá la cola. § {n}. Keep opening and the queue will come.`,
    wkbad: `{n} la semana pasada. Tu contrato dice {m}. Lo tengo aquí delante. § {n} last week. Your contract says {m}. I have it right here.
De {m} a {n}. ¿Vacaciones? No recuerdo haber firmado vacaciones. § From {m} to {n}. Holidays? I do not recall signing any holidays.
Semana de {n}. Los clientes preguntan si hemos quebrado. § A week of {n}. Customers are asking if we went bust.`,
    wkzero: `Persiana bajada toda la semana. Yo empecé con una camisa y no falté un día. § Shutter down all week. I started with one shirt and never missed a day.
Cero días. He puesto una planta en tu silla. Trabaja más que tú. § Zero days. I put a plant in your chair. It works harder.
Semana sin abrir. Vuelve hoy con algo pequeño: lo caro es seguir cerrado. § A week closed. Come back with something small: staying shut is what costs.`,
    noleg: `Una semana sin pierna. Todo el dinero en un solo negocio. Mal. § A week without legs. All the money in one business. Bad.
Sin pierna no hay desfile. Y yo quiero desfile. § No legs, no parade. And I want a parade.
La semana pasada no invertiste en pierna. El mercado lo sabe. § You put nothing into legs last week. The market knows.`,
    gone: `{d} cerrado. A mí no me gusta pasar por delante y ver las luces apagadas. § Closed for {d}. I do not like walking past and seeing the lights off.
{d} sin pasar por el despacho. Tengo tu café aquí. Ya es té. § {d} away from the office. I have your coffee here. It is tea by now.
Llevas {d} sin abrir. Hoy basta con girar la llave: algo corto. § {d} without opening. Just turn the key today: something short.`,
    yes: `¿Y mi aumento? > Está en el espejo. Míralo de perfil. § And my raise? > It is in the mirror. Look from the side.
Mañana, misma hora > Así hablan los que se compran la villa. § Same time tomorrow > That is how villa owners talk.`,
    no: `Fue un mal día > Los negocios no tienen malos días. Tienen días y otros días. § It was a bad day > A business has no bad days. It has days, and other days.
Necesito vacaciones > Domingo por la tarde. De cuatro a cinco. § I need a holiday > Sunday afternoon. From four to five.` },
  tray: {
    half: `Vas por el segundo plato. Aún queda el postre. § You are on the main course. Dessert is still to come.
Mitad hecha. Yo también: me queda medio bocadillo. § Half done. Me too: half a sandwich left.
Medio entreno. Un trago de agua y a repetir, como en el bufé. § Half a workout. A sip of water and back for seconds, like at the buffet.`,
    pr: `¡{x}, {a}! ¡Récord! ¡Camarero, otra bandeja! § {x}, {a}! Record! Waiter, another tray!
{a} en {x}. Tu plato más grande hasta hoy, y te lo has acabado. § {a} on {x}. Your biggest plate so far, and you finished it.
Récord en {x}: {a}. He dejado de masticar. No lo hago por cualquiera. § Record on {x}: {a}. I stopped chewing. I do not do that for just anyone.
{x} tamaño gigante: {a}. Nunca lo habías pedido. § {x}, giant size: {a}. You had never ordered that before.`,
    down: `{x}: {a}. Antes, {b}. ¿Has pedido el menú infantil? § {x}: {a}. Before, {b}. Did you order the kids' menu?
De {b} a {a}. Eso no es una serie, es una muestra gratis. § From {b} to {a}. That is not a set, that is a free sample.
¿{a} en {x}? Mi bandeja pesa más. Y la llevo con una mano. § {a} on {x}? My tray weighs more. And I carry it one-handed.
{x} sin queso, sin salsa y sin fuerza: {a}. § {x}, hold the cheese, hold the sauce, hold the strength: {a}.
Has dejado {x} a medias: {a}, y la otra vez {b}. En mi mesa no se deja comida. § You left {x} half eaten: {a}, last time {b}. Nobody leaves food at my table.`,
    done: `{n} series. Ahora proteína, que el músculo no se hace con aire. § {n} sets. Now protein, muscle is not made of air.
«{t}» servido y recogido. A comer. § “{t}” served and cleared. Time to eat.
{n} series. Te has ganado el plato. El mío te lo he visto mirar. § {n} sets. You earned your plate. I saw you looking at mine.
Entreno acabado. Apunta la comida o vengo y me la como. § Workout over. Log your meal or I will come and eat it.`,
    doneup: `Ejercicios que han crecido hoy: {n}. Eso es comer bien. § Lifts that grew today: {n}. That is good eating.
«{t}», con más cantidad que la última vez. Bien servido. § “{t}”, a bigger portion than last time. Well served.
Has repetido plato y encima más grande. Me emociono, y no es la cebolla. § Second helping, and a bigger one. I am tearing up, and it is not the onions.`,
    donedown: `{x} se ha quedado en {a}. ¿Qué has comido hoy? Ya. Ahí está. § {x} stayed at {a}. What did you eat today? Right. There it is.
Hoy la cocina estaba fría. Cena bien y mañana encendemos el horno. § The kitchen was cold today. Have a proper dinner and we light the oven tomorrow.
De {b} a {a}. Nada que no arregle un plato de arroz y ocho horas. § {b} to {a}. Nothing a plate of rice and eight hours will not fix.`,
    donepr: `Récord en {x}: {a}. Hoy el postre es obligatorio. § Record on {x}: {a}. Dessert is mandatory today.
{x}, {a}. Le pongo tu nombre a una hamburguesa. Doble. § {x}, {a}. I am naming a burger after you. A double.
Te vas con récord en {x}. Pide lo que quieras. Pagas tú, pero pide. § You leave with a record on {x}. Order anything. You are paying, but order.`,
    legs: `{n} series de pierna. Los muslos, siempre lo mejor del pollo. § {n} leg sets. The thighs, always the best part of the chicken.
Pierna, {n} series. Eso abre un hambre muy seria. § Legs, {n} sets. That opens a very serious appetite.
{n} series de pierna. Siéntate. Si puedes. Te traigo algo. § {n} leg sets. Sit down. If you can. I will bring you something.`,
    run: `{c} minutos de cardio. Has bajado el primer plato. § {c} minutes of cardio. That is the starter digested.
{c} minutos. Yo tardo eso en leer la carta. § {c} minutes. That is how long I take to read the menu.
Cardio, {c} minutos. Bebe, repón y no me hables de ensalada sola. § Cardio, {c} minutes. Drink, refuel, and do not mention plain salad.`,
    short: `Eso ha sido una tapa. § That was a nibble.
Entreno tamaño bolsillo. Con pan, llena más. § Pocket-size workout. With bread it fills you up more.
Corto. ¿Se te enfriaba algo en casa? § Short. Was something getting cold at home?`,
    wkgood: `{n} la semana pasada. Menú completo, con pan y todo. § {n} last week. The full menu, bread included.
Semana de {n}. Así da gusto poner la mesa. § A week of {n}. Now it is a pleasure to lay the table.
{n} entrenando. Tienes barra libre de mi respeto. § {n} of training. My respect is all-you-can-eat.`,
    wkmid: `{n} la semana pasada. Ración mediana. Existe, lo reconozco. § {n} last week. Medium portion. It exists, I admit it.
Semana de {n}. Está rica, le falta sal. § A week of {n}. Tasty, needs salt.
{n}. Buen plato. Esta semana pide guarnición. § {n}. Good plate. Order a side this week.`,
    wkbad: `Sueles pedir {m} y has pedido {n}. ¿Te encuentras bien? § You usually order {m} and you ordered {n}. Are you feeling all right?
Semana de {n}. He visto dietas con más alegría. § A week of {n}. I have seen diets with more joy.
De {m} a {n}. Me has dejado la mesa puesta. § From {m} to {n}. You left me with the table laid.`,
    wkzero: `Cero días. La nevera te ha visto más que el gimnasio. § Zero days. The fridge saw you more than the gym did.
Semana sin entrenar. Hasta yo me he movido: había croquetas en otra sala. § A week without training. Even I moved: there were croquettes in the other room.
Nada la semana pasada. Venga, un aperitivo: veinte minutos y ya. § Nothing last week. Come on, just a starter: twenty minutes and done.`,
    noleg: `Una semana sin pierna. Un pollo sin muslos no lo compra nadie. § A week without legs. Nobody buys a chicken without thighs.
Cero pierna. Te has comido el bocadillo sin el pan. § No legs. You ate the sandwich without the bread.
¿Pierna? No estaba en tu pedido de la semana pasada. Falta algo en la bolsa. § Legs? Not in last week's order. Something is missing from the bag.`,
    gone: `{d} sin entrenar. Eso en la nevera ya huele. § {d} without training. In a fridge, that starts to smell.
{d}. Te he guardado un sitio en la barra. En la de dominadas. § {d}. I saved you a spot at the bar. The pull-up bar.
Hace {d}. Vuelve con algo ligero, que con el estómago vacío no se corre. § {d}. Come back with something light. Never run on an empty stomach.`,
    yes: `¿Qué ceno? > Huevos, arroz y lo que quede de mi bandeja. Nada, vamos. § What is for dinner? > Eggs, rice, and whatever is left on my tray. So, nothing.
Tengo hambre > Por fin alguien que habla mi idioma. § I am hungry > Finally, someone who speaks my language.`,
    no: `No había comido > Esa frase me ha dolido aquí. En el estómago. § I had not eaten > That sentence hurt me right here. In the stomach.
Deja mi plato en paz > Tarde. § Leave my plate alone > Too late.` },
  luz: {
    half: `Mitad del plan. Nadie se ha dado cuenta. Sigue. § Half the plan. Nobody noticed. Keep going.
Vamos por la mitad y vamos bien de tiempo. § Halfway, and we are on time.
Media ruta hecha. Agua, dos respiraciones y seguimos. § Half the road done. Water, two breaths, and on we go.`,
    pr: `{x}, {a}. Récord. Eso no estaba en el plan. Me encanta. § {x}, {a}. Record. That was not in the plan. I love it.
{a} en {x}. Tu mejor serie. Guarda esa sensación para cuando haga falta. § {a} on {x}. Your best set. Keep that feeling for when you need it.
Nadie nos va a creer lo de {x}. {a}. Por suerte está apuntado. § Nobody will believe us about {x}. {a}. Luckily it is on record.
Récord: {x}, {a}. Ahora disimula y sigue entrenando. § Record: {x}, {a}. Now act normal and keep training.`,
    down: `{x}: {a}. La otra vez, {b}. ¿Ese era el plan B? Porque parecía el Z. § {x}: {a}. Last time, {b}. Was that plan B? It looked like plan Z.
De {b} a {a}. No me río. Es la tos. § From {b} to {a}. I am not laughing. It is a cough.
Con {a} en {x} no abrimos ni la puerta del motel. § With {a} on {x} we could not even open the motel door.
{x} te ha visto venir y ha echado el cierre: {a}. § {x} saw you coming and locked up: {a}.
¿{a}? Yo vigilaba el reloj. A ti tenía que haberte vigilado. § {a}? I was watching the clock. I should have been watching you.`,
    done: `«{t}», hecho. {n} series y salimos por la puerta principal. § “{t}”, done. {n} sets and we walk out the front door.
{n} series. Trabajo limpio. § {n} sets. Clean job.
Fuera. {n} series, todo según el plan. Descansa. § We are out. {n} sets, all to plan. Rest.
«{t}» terminado. Mañana, otra parada. Hoy, a dormir. § “{t}” is finished. Tomorrow, another stop. Tonight, sleep.`,
    doneup: `Mejor que la última vez. Te lo digo una vez y no me hagas repetirlo. § Better than last time. I am saying it once, do not make me repeat it.
Ejercicios que suben: {n}. A este ritmo cambiamos de ciudad. § Lifts going up: {n}. At this pace we can change cities.
«{t}» ha salido redondo. Me fío más de ti que ayer. § “{t}” went perfectly. I trust you more than yesterday.`,
    donedown: `{x} se ha torcido: {a}. A veces el plan se tuerce. Lo que no se cambia es el rumbo. § {x} went sideways: {a}. Plans do that. The direction stays.
Hoy hemos salido por la ventana de atrás. {x}, de {b} a {a}. La próxima, por delante. § We left by the back window today. {x}, {b} to {a}. Front door next time.
Mal día. Los he visto peores y aquí seguimos. Duerme ocho horas. § Bad day. I have seen worse, and here we are. Sleep eight hours.`,
    donepr: `Récord en {x}: {a}. Hoy conduces tú y yo elijo la música. § Record on {x}: {a}. You drive today, I pick the music.
{x}, {a}. Te lo dije. Bueno, no te lo dije, pero lo pensé. § {x}, {a}. I told you. Well, I did not, but I thought it.
Nos vamos con {a} en {x}. El mejor botín de la semana. § We leave with {a} on {x}. Best haul of the week.`,
    legs: `{n} series de pierna. Para salir corriendo hacen falta piernas. § {n} leg sets. You need legs to make a run for it.
Pierna, {n} series. Mañana nada de saltar vallas. § Legs, {n} sets. No jumping fences tomorrow.
{n} series de pierna. Eso no se improvisa. § {n} leg sets. You cannot fake that.`,
    run: `{c} minutos de cardio. Ya no nos alcanza nadie. § {c} minutes of cardio. Nobody catches us now.
{c} minutos. Buen ritmo, y sin mirar atrás. § {c} minutes. Good pace, no looking back.
Cardio hecho: {c} minutos. Me quedo más tranquila. § Cardio done: {c} minutes. That puts my mind at ease.`,
    short: `Parada rápida. Repostar también es parte del viaje. § Quick stop. Refuelling is part of the trip too.
Entrar y salir. Ni las cámaras te han visto. § In and out. Not even the cameras saw you.
Corto, pero estaba en el plan. ¿Estaba en el plan? § Short, but it was in the plan. Was it in the plan?`,
    wkgood: `{n} la semana pasada. Con esto llegamos a donde queramos. § {n} last week. With that we can get anywhere.
Semana de {n}. Has cumplido tu parte. No todo el mundo lo hace. § A week of {n}. You did your part. Not everyone does.
{n}. Me fío de ti. Y yo no me fío de nadie. § {n}. I trust you. And I trust nobody.`,
    wkmid: `{n} la semana pasada. Avanzamos. Despacio, pero sin retrovisor. § {n} last week. We are moving. Slowly, but no rear-view mirror.
Semana de {n}. El plan aguanta. § A week of {n}. The plan holds.
{n}. No está mal. Esta semana, una parada más. § {n}. Not bad. One more stop this week.`,
    wkbad: `Quedamos en {m} y viniste {n}. Me dejaste esperando con el motor en marcha. § We said {m} and you came {n}. You left me waiting with the engine running.
Semana de {n}. ¿Eso era pasar desapercibido? Porque te ha salido perfecto. § A week of {n}. Were you laying low? It worked perfectly.
De {m} a {n}. El plan tenía más días. Lo escribí yo. § From {m} to {n}. The plan had more days. I wrote it.`,
    wkzero: `Cero días. Esperé en el sitio acordado hasta que cerraron. § Zero days. I waited at the meeting point until they closed.
Una semana desaparecida. Si es una coartada, es buenísima. § A week off the map. If it is an alibi, it is an excellent one.
Nada la semana pasada. Plan nuevo: hoy, veinte minutos. Solo eso. § Nothing last week. New plan: today, twenty minutes. That is all.`,
    noleg: `Una semana sin pierna. Si hay que correr, te dejo atrás. Te aviso. § A week without legs. If we have to run, I am leaving you. Fair warning.
Falta la pierna. Era un tercio del plan. § Legs are missing. They were a third of the plan.
Cero pierna. ¿Y quién empuja el coche cuando se pare? § No legs. And who pushes the car when it stops?`,
    gone: `{d} sin noticias. Dime que estás bien y que tienes la mochila. § {d} without news. Tell me you are fine and that you have your bag.
{d}. El plan sigue sobre la mesa. Falta tu mitad. § {d}. The plan is still on the table. Your half is missing.
Llevas {d} fuera del mapa. Vuelve con algo corto y retomamos la ruta. § Off the map for {d}. Come back with something short and we pick up the road.`,
    yes: `¿Cuál es el siguiente paso? > Dormir. Los planes buenos incluyen dormir. § What is the next step? > Sleep. Good plans include sleep.
Hacemos buen equipo > No lo estropees diciéndolo. § We make a good team > Do not ruin it by saying so.`,
    no: `Improvisé > Se notó. § I improvised > It showed.
La próxima sale bien > Más te vale. Ya he apagado el motor dos veces. § Next time it works > It had better. I have switched the engine off twice.` } };
