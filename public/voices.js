/* What each trainer says. One line per phrase, Spanish then English, split by " § ". Written in English first. Our own characters and our own lines.
   They tease about the numbers, the effort and the excuses. Never about bodies, and no sex, drugs or slurs.
   {x} exercise, {a} today's set, {b} the set from last time, {t} workout, {n} number, {c} minutes, {d} and {m} days in words.
   yes / no are the answers to good and bad news: what you say, and what they say back. */
var VOICES = {
  tito: {
    half: `Mitad hecha. Justo aquí es donde sueles «acordarte» de que tienes prisa. § Halfway. This is usually where you “remember” you have somewhere to be.
Medio entreno. Medio aplauso. El otro medio lo tengo secuestrado. § Half a workout. Half a clap. I’m holding the other half hostage.
Vas por la mitad. Ahora no me mires, mira la barra. La barra también se ríe. § Halfway there. Don’t look at me, look at the bar. It’s laughing too.`,
    pr: `{x}: {a}. Tu mejor serie. Tenía seis chistes preparados y me los has fastidiado todos. § {x}: {a}. Your best set ever. I had six jokes ready and you ruined every one.
¿{a} en {x}? ¿Quién eres y qué has hecho con mi cliente el flojo? § {a} on {x}? Who are you and what did you do with my lazy client?
Récord en {x}: {a}. Disfrútalo, que el próximo lunes te vuelvo a faltar al respeto. § Record on {x}: {a}. Enjoy it. The disrespect resumes Monday.
{a} en {x}. Récord. Si alguien pregunta, el mérito es mío. § {a} on {x}. New record. If anyone asks, I did that.`,
    down: `{x}: hoy {a}, la otra vez {b}. ¿Has entrenado o has venido a poner la denuncia? § {x}: {a} today, {b} last time. Did you train, or come to report a robbery?
De {b} a {a} en {x}. He hecho captura. Ya va por tres grupos. § {b} to {a} on {x}. I took a screenshot. It’s in three group chats.
{a} en {x}. La última vez, {b}. La barra ha pedido hablar con el encargado. § {a} on {x}. Last time, {b}. The bar has asked to speak to a manager.
Menos que la última vez en {x}. Tranquilidad, no se lo cuento a nadie. Ya lo sabe todo el mundo. § Less than last time on {x}. Relax, I won’t tell anyone. They already know.
{x}: {a}. Mi abuela lo ha visto y ha dicho una palabra que no puedo escribir aquí. § {x}: {a}. My grandma saw it and said a word I can’t type here.`,
    done: `«{t}», {n} series. He visto cosas peores. Casi todas tuyas. § “{t}”, {n} sets. I’ve seen worse. Mostly from you.
{n} series y a casa. A la ducha primero. No es un consejo, es una orden vecinal. § {n} sets and home. Shower first. That’s not advice, that’s a neighborhood petition.
Terminado «{t}». Ya puedes contarlo como si hubiera sido más duro. § “{t}”, finished. Now go tell people it was harder than it was.
{n} series. He perdido una apuesta por tu culpa. No preguntes por cuánto. § {n} sets. I lost a bet because of you. Don’t ask how much.`,
    doneup: `Ejercicios que han subido hoy: {n}. Voy a revisar las cámaras. § Lifts that went up today: {n}. I’m checking the security footage.
«{t}» ha ido mejor que la última vez. Me ha dolido más a mí que a ti. § “{t}” beat last time. That hurt me more than it hurt you.
Has mejorado. Qué asco. Digo, enhorabuena. § You got better. Disgusting. I mean, congratulations.`,
    donedown: `«{t}» ha salido flojito. {x}: {a}, y antes {b}. Lo arreglas durmiendo. Y no mirando el móvil entre series, que te he visto. § “{t}” came out soft. {x}: {a}, was {b}. Sleep fixes that. So does putting the phone down between sets. I saw you.
{x}: {a}. Lo tuyo de hoy ha sido más un homenaje al entreno que un entreno. § {x}: {a}. That was less of a workout and more of a tribute act.
Día malo en {x}: {a}. Se te pasará. A mí la risa, no sé. § Bad day on {x}: {a}. You’ll get over it. I might not stop laughing.`,
    donepr: `Récord en {x}: {a}. Vale, hoy puedes dar la brasa. Hasta medianoche. § Record on {x}: {a}. Fine, you can be insufferable about it. Until midnight.
Te llevas un récord: {x}, {a}. Camina normal, que se te nota. § You’re leaving with a record: {x}, {a}. Walk normal. Everyone can tell.
{x}, {a}. Récord. Me he levantado a aplaudir y ahora no sé cómo sentarme sin hacer el ridículo. § {x}, {a}. Record. I stood up to clap and now I can’t sit down without making it weird.`,
    legs: `{n} series de pierna. Mañana el váter será una negociación. § {n} leg sets. Tomorrow, sitting on the toilet is a negotiation.
¿Pierna? ¿Tú? ¿{n} series? ¿Te están obligando? Parpadea dos veces. § Legs? You? {n} sets? Blink twice if someone’s making you.
{n} series de pierna. Las escaleras ya han preguntado a qué hora llegas. § {n} leg sets. The stairs just asked what time you get home.`,
    run: `{c} minutos de cardio. ¿A quién le debes dinero? § {c} minutes of cardio. Who do you owe money to?
{c} minutos corriendo para acabar en el mismo sitio. Como tu ex. § {c} minutes of running and you’re back where you started. Like you and your ex.
{c} minutos sudando. Tus zapatillas han pedido abogado. § {c} minutes of sweat. Your shoes got a lawyer.`,
    short: `¿Ya está? He esperado colas del pan más largas. § That’s it? I’ve waited longer for toast.
Entrar, foto en el espejo y a casa. Un clásico. § In, mirror selfie, out. A classic.
Has tardado más en elegir la canción. § You spent longer picking the song.`,
    wkgood: `Semana de {n}. Estoy orgulloso. Bórralo, no quiero que quede por escrito. § A week of {n}. I’m proud of you. Delete this, I don’t want it in writing.
{n} la semana pasada. Me estás dejando sin trabajo, y yo tengo gastos. § {n} last week. You’re putting me out of a job, and I have bills.
{n} entrenando. O te has enamorado o te has peleado. § {n} of training. Either you’re in love or you just got dumped.`,
    wkmid: `{n} la semana pasada. Ni para presumir ni para esconderse. § {n} last week. Nothing to brag about, nothing to run from.
Semana de {n}. Eres el pan sin tostar de los entrenos. § A week of {n}. You are the untoasted bread of training.
{n}. Un aprobado raspado, y el profesor te tenía cariño. § {n}. A bare pass, and the teacher liked you.`,
    wkbad: `{n} la semana pasada, y lo tuyo son {m}. ¿Qué se rompió, el despertador o la vergüenza? § {n} last week, and you’re a {m} person. What broke, the alarm or the shame?
Semana de {n}. Tu mochila ha empezado a contar que vive sola. § A week of {n}. Your gym bag is telling people it lives alone.
De {m} a {n}. A ese ritmo, en enero solo vienes en espíritu. § From {m} to {n}. Keep it up and you’ll be here in spirit only.`,
    wkzero: `Cero entrenos la semana pasada. Cero. Y luego me escribes que «vas en serio». § Zero workouts last week. Zero. And you told me you were “serious this time.”
No viniste ni un día. He alquilado tu taquilla. § You didn’t show up once. I sublet your locker.
Semana en blanco. Tu cuota del gimnasio ya es una donación. § Blank week. At this point your gym membership is a donation.`,
    noleg: `Una semana sin pierna. Los flamencos aguantan con una; tú lo intentas con ninguna. § A week without legs. Flamingos get by on one. You’re trying it with none.
Cero pierna la semana pasada. Lo del pantalón largo ya no cuela. § No legs last week. The long pants aren’t fooling anyone.
¿Y la pierna? No contestes. Se te ha oído el silencio desde aquí. § And legs? Don’t answer. I heard the silence from here.`,
    gone: `{d} sin entrenar. ¿Te mando un mapa o una indirecta? Esto era la indirecta. § {d} without training. Should I send a map or a hint? This was the hint.
{d}. El banco se está viendo con otra gente. Y se le ve feliz. § {d}. The bench is seeing other people. It looks happy.
Llevas {d} fuera. He puesto tu cara en un cartón de leche. De proteína. § {d} missing. I put your face on a milk carton. A protein one.`,
    yes: `¿Ya estás sin chistes? > Me queda uno. Lo estás mirando en el espejo. § Out of jokes already? > I’ve got one left. Check the mirror.
Apláudeme otra vez > Una por récord. Lo llevan mis abogados. § Clap again > One per record. Talk to my lawyers.`,
    no: `Déjame en paz > Imposible. Eres mi mejor material. § Leave me alone > Can’t. You’re my best material.
Mañana vas a flipar > Eso dijiste el lunes. Y el lunes anterior. § Tomorrow I’ll blow your mind > You said that Monday. And the Monday before.` },
  charly: {
    half: `Mitad hecha. No te sientes, que en este barrio quien se sienta pierde la silla. § Half done. Don’t sit down. Around here, you sit, you lose the chair.
Vas por la mitad. Los que hablaban de ti ya han bajado la voz. § Halfway. The people talking about you just got quieter.
Media faena. Bebe agua y vuelve antes de que alguien te quite la barra. § Half the job. Drink some water and get back before somebody takes your bar.`,
    pr: `{x}, {a}. Récord. Hoy cruzas la calle y paran los coches. § {x}, {a}. Record. Tonight you cross the street and the cars stop.
{a} en {x}. Nunca habías movido eso. Ahora ya nadie te pide que te apartes. § {a} on {x}. You’ve never moved that before. Nobody’s asking you to step aside now.
Récord en {x}: {a}. Acaban de quitar al anterior del mural. Lo siento por mi tío. § Record on {x}: {a}. They just painted over the last guy on the mural. Sorry, Uncle.
{x}, {a}. Respeto máximo. Hasta el perro de la esquina te ha dejado pasar. § {x}, {a}. Maximum respect. Even the dog on the corner let you through.`,
    down: `{x}: {a}. La otra vez, {b}. ¿Quién ha venido hoy, tu primo el que pide prestado? § {x}: {a}. Last time, {b}. Who showed up today, your cousin who borrows money?
{b} la última vez, {a} hoy. Te estoy defendiendo en la acera y no me lo pones fácil. § {b} last time, {a} today. I’m out here defending your name and you’re not helping.
¿{a} en {x}? Mi vecina sube la compra con más mala leche. Y tiene ochenta. § {a} on {x}? My neighbor carries groceries meaner than that. She’s eighty.
{x}: de {b} a {a}. Te han robado {b} a plena luz del día y no has visto nada. § {x}: {b} to {a}. Somebody stole your {b} in broad daylight and you saw nothing.
Hoy {x} te ha quitado la bici y te ha saludado al irse. {a}. § {x} stole your bike today and waved on the way out. {a}.`,
    done: `{n} series. Trabajo honrado. Aquí de eso no se ve tanto. § {n} sets. Honest work. We don’t see much of that around here.
«{t}» hecho. Come bien y no me hagas ir a buscarte el próximo día. § “{t}” done. Eat well, and don’t make me come knocking next time.
{n} series, cero excusas. Así se empieza a tener un nombre. § {n} sets, zero excuses. That’s how a name gets around.
Listo «{t}». Vete a casa por la calle grande, que te vean. § “{t}”, done. Take the main street home. Let them look.`,
    doneup: `Ejercicios que han subido hoy: {n}. Ya hay quien dice que te conoce de siempre. § Lifts that went up today: {n}. People are already claiming they knew you first.
Más que la última vez. No hace falta que grites. Ya grito yo desde el porche. § More than last time. You don’t have to yell. I’ll do it from the porch.
«{t}» va subiendo. Los de la otra calle han preguntado qué comes. § “{t}” is climbing. The next block over is asking what you eat.`,
    donedown: `{x} ha bajado a {a}. Un mal día lo tiene cualquiera. Dos, y saco la silla de hablar. § {x} dropped to {a}. Anybody can have a bad day. Two, and I get the talking chair.
Hoy la calle estaba cuesta arriba. {x}: {a}, y venías de {b}. Duerme y mañana cobramos. § The street was uphill today. {x}: {a}, down from {b}. Sleep. Tomorrow we collect.
Poca fuerza hoy. ¿Has comido? ¿Has dormido? Con tres cafés no se manda en ningún barrio. § Not much in the tank today. Did you eat? Did you sleep? Nobody runs a block on three coffees.`,
    donepr: `Récord en {x}: {a}. Hoy no pagas en ningún sitio de esta calle. Bueno, en uno. § Record on {x}: {a}. Your money’s no good on this street tonight. Except at one place.
{x}, {a}. Apunta la fecha: hoy dejaron de llamarte «ese». § {x}, {a}. Write down the date. Today they stopped calling you “that one.”
Te vas con {a} en {x}. Eso no te lo quita nadie, y mira que aquí quitan cosas. § You leave with {a} on {x}. Nobody can take that, and they take everything here.`,
    legs: `{n} series de pierna. Bien. En este barrio, a veces hay que correr. § {n} leg sets. Good. In this neighborhood, sometimes you have to run.
Pierna hecha, {n} series. Mañana andas como un vaquero sin caballo. § Legs done, {n} sets. Tomorrow you walk like a cowboy who lost the horse.
{n} series de pierna. La bici del barrio ya te tiene miedo. § {n} leg sets. The neighborhood bike is scared of you now.`,
    run: `{c} minutos de cardio. Y sin sirenas detrás. Eso es madurar. § {c} minutes of cardio. And no sirens behind you. That’s called growing up.
{c} minutos. Ahora sí llegas a la esquina antes que los problemas. § {c} minutes. Now you’ll reach the corner before trouble does.
Vuelta al barrio de {c} minutos. Han pensado que huías y nadie ha preguntado. § A {c}-minute lap of the block. They thought you were running from something. Nobody asked.`,
    short: `Corto. He tardado más en abrir la silla plegable. § Short. It took me longer to open my folding chair.
Has pasado, has saludado y te has ido. Ni un político en campaña. § You came by, shook hands and left. Even politicians stay longer.
Pocas series. Cuentan, pero no lo vayas contando. § Not many sets. They count. Just don’t go around telling people.`,
    wkgood: `{n} la semana pasada. Ya eres de la casa: puedes abrir la nevera sin preguntar. § {n} last week. You’re family now. You can open the fridge without asking.
Semana de {n}. Han intentado hablar mal de ti y no han encontrado nada. § A week of {n}. People tried to talk trash about you and came up empty.
{n} entrenando. Te he guardado la silla buena. La que no cojea. § {n} of training. I saved you the good chair. The one that doesn’t wobble.`,
    wkmid: `{n} la semana pasada. Nadie se queja. Tampoco nadie sube el volumen. § {n} last week. Nobody’s complaining. Nobody’s turning the music up either.
Semana tranquila, {n}. El barrio sigue en pie, y no gracias a ti. § Quiet week, {n}. The block’s still standing. No thanks to you.
{n}. Tienes respeto de alquiler. A ver si lo compramos. § {n}. You’re renting respect. Let’s try owning some.`,
    wkbad: `Tú eres de {m} y has hecho {n}. Les he dicho que estabas de viaje. No me hagas mentir más. § You’re good for {m} and you did {n}. I told them you were out of town. Don’t make me lie again.
{n} la semana pasada. Mi primo el vago dice que contigo se siente acompañado. § {n} last week. My lazy cousin says it’s nice to have company.
De {m} a {n}. Se dan prisa en olvidarte aquí, ¿eh? § From {m} to {n}. They forget you fast around here.`,
    wkzero: `Ni un día la semana pasada. Han puesto otro nombre en tu silla. Con rotulador. § Not one day last week. They put somebody else’s name on your chair. In marker.
Semana a cero. Aquí se perdona casi todo. Vuelve hoy y hacemos como que no. § A zero week. We forgive almost anything here. Come back today and it never happened.
Cero. Te esperé en el porche con dos refrescos. Me los bebí los dos. Enfadado. § Zero. I waited on the porch with two sodas. I drank both. Angrily.`,
    noleg: `Una semana sin pierna. Mucho pecho para salir corriendo tan despacio. § A week without legs. That’s a lot of chest for somebody who can’t outrun a bus.
Nada de pierna. Tienes la casa con ático y sin portal. § No legs at all. You built the penthouse and forgot the lobby.
¿Pierna la semana pasada? He preguntado por toda la calle. Nadie ha visto nada. § Legs last week? I asked the whole street. Nobody saw a thing.`,
    gone: `{d} sin verte. Ya hay tres versiones de lo que te ha pasado. En la mejor, tienes un barco. § {d} without seeing you. There are three stories about what happened. In the best one, you own a boat.
{d}. Alguien está usando tu barra. Y la usa bien. § {d}. Somebody’s been using your bar. They’re good, too.
Hace {d} que no pasas. Vuelve con algo fácil. Yo digo que estabas en una misión. § {d} since you came by. Start with something easy. I’ll say you were on a job.`,
    yes: `Por el barrio > Por el barrio. Y ahora baja la música, que mi madre duerme. § For the block > For the block. Now turn the music down, my mom’s asleep.
¿Subo más peso? > Un poco. Los que suben mucho salen en las historias que cuento. § Do I add weight? > A little. The ones who add a lot end up in my stories.`,
    no: `Tenía mal día > La barra también, y no se ha movido. Ese ha sido el problema. § I had a bad day > So did the bar. It didn’t move either. That was the problem.
Tú tampoco levantas tanto > Yo levanto la voz y se callan todos. Prueba. § You don’t lift that much either > I lift my voice and the street goes quiet. Try it.` },
  travis: {
    half: `¡LA MITAD! ¡Si paras ahora me siento en la carretera! ¡Y VIENE UN CAMIÓN! ¡Vale, no viene! ¡PERO SIGUE! § HALFWAY! Stop now and I’m setting off the car alarm! I don’t have a car! I’LL FIND ONE!
Mitad hecha. Mi psicólogo dice que celebre lo pequeño. Le he celebrado en la cara. ¡SIGUE! § Half done. My therapist says to celebrate small wins. I celebrated so loud he moved. KEEP GOING!
Vas por la mitad. Ahora empieza lo divertido. PARA MÍ. § Halfway. Now comes the fun part. FOR ME.`,
    pr: `¡{a} EN {x}! ¡RÉCORD! ¡HE TIRADO UNA SILLA DE ALEGRÍA! ¡ERA LA ÚNICA! § {a} ON {x}! RECORD! I THREW A CHAIR OUT OF JOY! IT WAS MY ONLY CHAIR!
¡Nunca habías hecho {a} en {x}! ¡Estoy llorando! ¡Si lo cuentas, lo niego! § You’ve never done {a} on {x}! I’m crying! Tell anyone and I’ll deny it!
Récord en {x}. {a}. Se lo he gritado al cactus. Me ha dado la razón. § Record on {x}. {a}. I screamed it at the cactus. He agrees.
¡{x}! ¡{a}! ¡Me lo tatúo! ¡CON FALTAS DE ORTOGRAFÍA! § {x}! {a}! I’m getting it tattooed! SPELLED WRONG!`,
    down: `¿{a}? ¿EN {x}? ¡Si la otra vez hiciste {b}! ¡DEVUÉLVEME A LA PERSONA DE LA OTRA VEZ! § {a}? ON {x}? Last time it was {b}! GIVE ME BACK THE PERSON FROM LAST TIME!
JAJAJAJA. {x}, {a}. Espera, que se lo leo al cactus. Se ha caído al suelo. JAJAJA. § HAHAHAHA. {x}, {a}. Hold on, let me read it to the cactus. He fell over. HAHAHA.
De {b} a {a}. Estoy tranquilo. Estoy muy tranquilo. ¿QUIÉN HA ROTO ESTA MESA? § From {b} to {a}. I’m calm. I’m very calm. WHO BROKE THIS TABLE?
¡Mi caravana sube cuestas con más fuerza que tú {x} hoy! ¡Y NO TIENE RUEDAS! § My trailer climbs hills harder than your {x} today! IT HAS NO WHEELS!
{a} en {x}. He visto a una lagartija hacer más. Con una pata. Y ME MIRABA A LOS OJOS. § {a} on {x}. I’ve seen a lizard do more. On one leg. HOLDING EYE CONTACT.`,
    done: `¡{n} series! ¡Túmbate en el suelo! ¡AHÍ NO, QUE HAY COSAS! § {n} sets! Lie down on the floor! NOT THERE, THAT’S WHERE I SLEEP!
«{t}» terminado. No me caes mal. Es lo más bonito que he dicho este año. § “{t}”, finished. I don’t hate you. That’s the nicest thing I’ve said all year.
¡Se acabó! {n} series y nadie ha llamado a la policía. ¡Qué día más raro! § That’s it! {n} sets and nobody called the cops. What a weird day!
{n} series. Te daría un premio, pero solo tengo una lata. Está abierta. No sé quién la abrió. § {n} sets. I’d give you a trophy, but all I’ve got is a can. It’s open. I don’t know who opened it.`,
    doneup: `¡Has mejorado! ¡HAS MEJORADO! ¡He abrazado a un desconocido! ¡HA GRITADO! § You improved! YOU IMPROVED! I hugged a stranger! HE SCREAMED!
Ejercicios que suben: {n}. ¡Los he contado con los dedos de los pies! ¡CASI NO ME LLEGAN! § Lifts that went up: {n}. I counted on my toes! I NEARLY RAN OUT!
¡Mejor que la última vez! ¡Lo sabía! ¡No lo sabía! ¡HE APOSTADO EN TU CONTRA! § Better than last time! I knew it! I didn’t know it! I BET AGAINST YOU!`,
    donedown: `{x} ha bajado a {a}. Respiro. Cuento hasta diez. ¡UNO! ¡YA ESTÁ! ¡VETE A DORMIR! § {x} fell to {a}. I’m breathing. I’m counting to ten. ONE! THAT’S ENOUGH! GO TO BED!
Hoy no ha salido. ¿Sabes qué hago yo cuando no me sale? ¡TAMPOCO LO SÉ, ME DESPIERTO EN OTRO SITIO! ¡Come algo! § Today was a mess. You know what I do then? NEITHER DO I, I JUST WAKE UP SOMEWHERE ELSE! Eat something!
¿{a} en {x} después de {b}? Vale. VALE. No estoy gritando, ES MI CARA. § {a} on {x} after {b}? Fine. FINE. I’m not yelling, THIS IS MY FACE.`,
    donepr: `¡TE LLEVAS UN RÉCORD! ¡{x}, {a}! ¡Lo ha oído el desierto entero! ¡Y el sheriff! ¡CORRE! § YOU’RE LEAVING WITH A RECORD! {x}, {a}! The whole desert heard it! So did the sheriff! RUN!
Récord en {x}: {a}. Hoy me ducho para celebrarlo. Así de serio es esto. § Record on {x}: {a}. I’m going to shower to celebrate. That’s how serious this is.
¡{a} en {x}! ¡He tocado el claxon hasta que me han echado del aparcamiento! ¡NO ERA MI COCHE! § {a} on {x}! I honked until they threw me out of the parking lot! IT WASN’T MY CAR!`,
    legs: `¡{n} SERIES DE PIERNA! ¡ES LO MÁS BONITO QUE ME HA PASADO! ¡Y HE VISTO NACER UN COYOTE! § {n} LEG SETS! MOST BEAUTIFUL THING I’VE EVER SEEN! AND I ONCE SAW A COYOTE BEING BORN!
{n} series de pierna. Mañana bajarás las escaleras de culo. ¡CON LA CABEZA ALTA! § {n} leg sets. Tomorrow you go downstairs on your butt. HEAD HELD HIGH!
¡Pierna! ¡{n} series! ¡Ya puedes derribar una puerta! ¡NO DIGO CUÁL! § Legs! {n} sets! You could kick a door down now! I’M NOT SAYING WHICH ONE!`,
    run: `{c} minutos de cardio. ¿Huías de mí? ¡BIEN! ¡Es lo que recomienda todo el mundo! § {c} minutes of cardio. Running from me? GOOD! Everyone recommends it!
¡{c} minutos! ¡Eso también es pierna! ¡NO ME LLEVES LA CONTRARIA, QUE TENGO UN CACTUS! § {c} minutes! That counts as legs too! DON’T ARGUE WITH ME, I HAVE A CACTUS!
{c} minutos sudando. En el desierto a eso lo llamamos ir a por el correo. Y NUNCA HAY CORREO. § {c} minutes of sweat. In the desert we call that checking the mail. THERE’S NEVER ANY MAIL.`,
    short: `¿YA? ¡Si no me ha dado tiempo ni a enfadarme! ¡ESPERA! ¡AHORA SÍ! § DONE? I didn’t even have time to get angry! WAIT! THERE IT IS!
Entreno corto. Mi psicólogo dice que está bien. Mi psicólogo ha cambiado de número. § Short workout. My therapist says that’s fine. My therapist also changed his number.
Has hecho menos que mi lavadora. ¡Está rota! ¡Y ESTÁ EN UN RÍO! § You did less than my washing machine. It’s broken! IT’S IN A RIVER!`,
    wkgood: `¡{n} la semana pasada! ¡Voy a barrer la caravana en tu honor! ¡TENÍA SUELO! § {n} last week! I swept the trailer in your honor! IT HAS A FLOOR!
{n}. No tengo quejas. Qué sensación más rara. ¿Esto es la felicidad? QUÍTAMELA. § {n}. No complaints. What is this feeling? Is this happiness? GET IT OFF ME.
¡Semana de {n}! ¡Te nombro mi contacto de emergencia! ¡VAS A RECIBIR LLAMADAS! § A week of {n}! You’re my emergency contact now! YOU WILL GET CALLS!`,
    wkmid: `{n} la semana pasada. Bien. BIEN. ¡He dicho bien! ¿POR QUÉ TIEMBLA TODO? § {n} last week. Good. GOOD. I said good! WHY IS EVERYTHING SHAKING?
Semana normalita, {n}. Lo normal me da miedo. Nadie normal vive tan cerca de mí. § Average week, {n}. Average scares me. Nobody average lives this close to me.
{n}. Te pongo una pegatina de un cactus. Mediano. NO TE LA HAS GANADO GRANDE. § {n}. You get a cactus sticker. Medium. YOU DIDN’T EARN THE BIG ONE.`,
    wkbad: `¿{n}? ¿TÚ, que haces {m}? ¡Le he ladrado al perro del vecino por tu culpa! ¡Y HE GANADO! § {n}? YOU, the {m} person? I barked at the neighbor’s dog because of you! I WON!
Semana de {n}. No estoy enfadado. Estoy en el tejado, sin camiseta, pero no enfadado. § A week of {n}. I’m not angry. I’m on the roof with no shirt on, but I’m not angry.
{n}. Hasta el cactus ha hecho más, y lleva quieto desde marzo. ME CAE MEJOR QUE TÚ. § {n}. The cactus did more, and he hasn’t moved since March. I LIKE HIM MORE THAN YOU.`,
    wkzero: `¡CERO! ¡CERO DÍAS! ¡Lo he escrito en la arena con el coche! ¡YA NO TENGO COCHE! § ZERO! ZERO DAYS! I wrote it in the sand with my car! I NO LONGER HAVE A CAR!
Nada la semana pasada. He entrenado yo por ti. Me he hecho daño en sitios que no conocía. Vuelve. § Nothing last week. I trained for you. I hurt places I’d never met. Come back.
¿Una semana entera sin venir? Necesito tumbarme. Y luego levantarme. ¡Y LUEGO IR A BUSCARTE! § A whole week off? I need to lie down. Then get up. THEN COME AND FIND YOU!`,
    noleg: `¡UNA SEMANA SIN PIERNA! ¡A MÍ! ¡Que mi casa la aguantan CUATRO PATAS Y UNA ES UNA PIEDRA! § A WEEK WITHOUT LEGS! ME! My house stands on FOUR LEGS AND ONE OF THEM IS A ROCK!
Cero series de pierna. ¡Pídeles perdón! ¡En voz alta! ¡QUE TE OIGA LA GENTE! § Zero leg sets. Apologize to them! Out loud! I WANT PEOPLE TO HEAR IT!
Sin pierna la semana pasada. He mirado al horizonte una hora. El horizonte se ha ido. § No legs last week. I stared at the horizon for an hour. The horizon left.`,
    gone: `¡{d}! ¡{d} SIN VENIR! ¡Yo ya había hecho las paces con mi rabia! ¡NOS HEMOS VUELTO A PELEAR! § {d}! {d} AWAY! Me and my anger had made up! WE’RE FIGHTING AGAIN!
{d}. He puesto otro plato en la mesa por si vienes. No tengo mesa. ES EL SUELO. § {d}. I set an extra plate at the table in case you come. I don’t have a table. IT’S THE FLOOR.
Llevas {d} sin entrenar. O vuelves o voy a buscarte. En bata. HACE VIENTO. § {d} without training. Come back or I’m coming to get you. In my bathrobe. IT’S WINDY.`,
    yes: `¡OTRA MÁS! > ¡ASÍ SE HABLA! ¡No, para, descansa! ¡DESCANSA O TE GRITO! § ONE MORE! > THAT’S THE SPIRIT! No, stop, rest! REST OR I’LL SCREAM!
Me das miedo > Gracias. Es la primera cosa bonita que me dicen hoy. § You scare me > Thanks. Nicest thing I’ve heard all day.`,
    no: `Tranquilízate > ¡ESTOY TRANQUILÍSIMO! ¡PREGÚNTALE A LA SILLA! ¡AH, NO, QUE LA TIRÉ! § Calm down > I’M EXTREMELY CALM! ASK THE CHAIR! OH WAIT, I THREW IT!
Mañana lo arreglo > ¡Eso quería oír! ¡Lo he grabado! ¡LO GRABO TODO! § I’ll fix it tomorrow > That’s what I wanted to hear! I recorded it! I RECORD EVERYTHING!` },
  goran: {
    half: `Primo, vas por la mitad. ¿Ves qué rápido pasa cuando te llamo ocho veces? § Cousin, you’re halfway! See how time flies when I call you eight times?
Mitad hecha, primo. Bebe agua. De la botella, no como en la boda. § Half done, cousin. Drink water. From the bottle, not like at the wedding.
¡La mitad! Primo, yo a estas alturas ya tendría una lesión y un abogado. § Halfway! Cousin, by now I’d have an injury and a lawyer.`,
    pr: `¡PRIMO! ¡{a} en {x}! ¡Se lo he contado a toda la familia! ¡Hasta a los que no nos hablan! § COUSIN! {a} on {x}! I told the whole family! Even the ones who don’t talk to us!
Récord en {x}, primo: {a}. En mi pueblo te harían alcalde. El último duró dos días. § Record on {x}, cousin: {a}. Back home they’d make you mayor. The last one lasted two days.
¡{a} en {x}! ¡Nunca lo habías hecho! ¡Hoy invito yo! ¡Con tu tarjeta! § {a} on {x}! You’ve never done that! Tonight’s on me! With your card!
Primo, {x}, {a}. He frenado el taxi en seco. El pasajero te felicita. Desde el suelo. § Cousin, {x}, {a}. I slammed the brakes on the taxi. My passenger says congrats. From the floor.`,
    down: `Primo… {x}, {a}. La otra vez, {b}. ¿Es amor, es la cena o le debes dinero a alguien? § Cousin… {x}, {a}. Last time, {b}. Is it love, is it dinner, or do you owe somebody money?
Primo, no me río. {a} en {x}. JAJA. Me río. Va el taxi entero riéndose. § Cousin, I’m not laughing. {a} on {x}. HA. I’m laughing. The whole taxi is laughing.
¿De {b} a {a}? A la familia le diré que eras otro con el mismo nombre. § {b} to {a}? I’ll tell the family it was someone else with your name.
{x} floja hoy, primo: {a}. Mi maletero pesa más. No preguntes qué llevo. Son bolos. § Weak {x} today, cousin: {a}. My trunk weighs more. Don’t ask what’s in it. It’s bowling balls.
Primo, {a} en {x}. Mi abuela levantaba eso para darnos con la zapatilla. § Cousin, {a} on {x}. My grandma lifted more than that just to throw a slipper at us.`,
    done: `¡Primo, terminado! {n} series. Estoy en la puerta. Llevo aquí desde la tercera. § Cousin, done! {n} sets. I’m outside. I’ve been outside since set three.
«{t}» hecho. Paso a buscarte en cinco minutos. O en cuarenta. Tengo que recuperar el taxi. § “{t}” done. I’ll pick you up in five minutes. Or forty. I have to get the taxi back.
{n} series, primo. Yo me he llevado dos multas. Los dos hemos sufrido. § {n} sets, cousin. I got two parking tickets. We both suffered.
Buen trabajo, primo. Ahora no mires atrás y sube al coche despacio. Es broma. Más o menos. § Good work, cousin. Now don’t look back and get in the car slowly. I’m kidding. Mostly.`,
    doneup: `¡Primo, mejor que la última vez! El del kebab te ha puesto tu nombre a una salsa. § Cousin, better than last time! The kebab guy named a sauce after you.
Ejercicios que han subido: {n}. ¡A mi taxi no sube tanta gente! ¡Y a veces ni bajan! § Lifts that went up: {n}. That’s more pickups than my taxi got all night!
Hoy vas para arriba, primo. Buen momento para pedirte un favor. Necesito un sofá. Tuyo. Un mes. § You’re on the way up, cousin. Good time to ask a favor. I need a couch. Yours. For a month.`,
    donedown: `Hoy no ha ido, primo. {x}: {a}. Yo un día estampé el taxi contra otro taxi mío. Se supera. § Not your day, cousin. {x}: {a}. I once crashed my taxi into my other taxi. You get past it.
{x} ha bajado, primo. No pasa nada. También ha bajado mi nota de conductor. Ya es negativa. § {x} went down, cousin. No drama. So did my driver rating. It’s negative now.
De {b} a {a}. Primo, eso se cura con sopa, con sueño y sin contárselo a tu tía. § {b} to {a}. Cousin, the cure is soup, sleep, and not telling your aunt.`,
    donepr: `¡Récord, primo! {x}, {a}. ¡Voy en dirección contraria tocando el claxon! § Record, cousin! {x}, {a}. I’m honking down the avenue! Wrong way, but honking!
{a} en {x}. Primo, esto se celebra. Conozco un sitio. Me dejan entrar otra vez. § {a} on {x}. Cousin, we celebrate. I know a place. They let me back in.
Primo, he puesto tu récord de {x} en mi currículum. § Cousin, I put your {x} record on my résumé.`,
    legs: `{n} series de pierna, primo. Hoy conduzco yo. Siempre es mala noticia, pero siéntate. § {n} leg sets, cousin. I’ll drive tonight. That’s always bad news, but sit down.
Pierna hecha: {n} series. Mañana te recojo en la puerta. Dentro de la puerta. No frena bien. § Legs done: {n} sets. Tomorrow I’ll pick you up at the door. Through the door. The brakes aren’t great.
¡{n} series de pierna! Primo, contigo ya no hace falta gato para cambiar la rueda. § {n} leg sets! Cousin, now I don’t need a jack to change a tire. I have you.`,
    run: `¡{c} minutos, primo! ¿Podías hablar? Entonces ¿por qué no me cogías el teléfono? § {c} minutes, cousin! Could you talk while you did it? Then why didn’t you pick up?
{c} minutos de cardio. Yo corrí igual una vez. No era por deporte. § {c} minutes of cardio. I ran like that once. It wasn’t for sport.
Primo, {c} minutos. En mi taxi serían dos semáforos y una discusión. § Cousin, {c} minutes. In my taxi that’s two red lights and an argument.`,
    short: `¿Tan corto, primo? No me ha dado tiempo ni a aparcar mal. § So short, cousin? I didn’t even have time to park illegally.
Cortito, primo. Vale. Tú entras y sales rápido. Hay gente que pagaría por eso. § Short one, cousin. Fine. In and out fast. There are people who’d pay for that skill.
Primo, eso no es un entreno. Eso es ir a por el cargador que te dejaste. § Cousin, that’s not a workout. That’s going back for your phone charger.`,
    wkgood: `¡{n} la semana pasada, primo! ¡Ya presumo de ti en el semáforo con desconocidos! § {n} last week, cousin! I’m bragging about you to strangers at red lights!
Semana de {n}. Eres el orgullo de la familia. El puesto estaba libre desde lo mío. § A week of {n}. You’re the pride of the family. The job’s been open since what I did.
{n}, primo. Y ni una vez me has cogido el teléfono. Frialdad de profesional. § {n}, cousin. And you never once picked up. Ice cold. Professional.`,
    wkmid: `{n} la semana pasada. Bien, primo. Ni medalla ni zapatilla. § {n} last week. Good, cousin. No medal, no slipper.
Semana de {n}. Ni frío ni calor, primo. Como la calefacción del taxi. Rota. § A week of {n}. Not hot, not cold, cousin. Like the heater in my taxi. Broken.
{n}, primo. Vamos despacio y con música alta. Como cuando me persiguen. § {n}, cousin. We’re going slow with loud music. Like when I’m being followed.`,
    wkbad: `Primo, {n}. Tú haces {m}. ¿Me evitas a mí o al gimnasio? Contesta con cuidado. § Cousin, {n}. You do {m}. Are you avoiding me or the gym? Answer carefully.
Semana de {n}, primo. He pisado yo más el juzgado que tú el gimnasio. § A week of {n}, cousin. I spent more time in traffic court than you did in the gym.
De {m} a {n}. Primo, así no llegamos ni al coche. Y lo tengo en doble fila. § From {m} to {n}. Cousin, at this rate we won’t even reach the car. It’s double-parked.`,
    wkzero: `¡Primo! ¡Cero días! ¡He llamado a los hospitales! ¡A la bolera! ¡A TU MADRE! § Cousin! Zero days! I called the hospitals! The bowling alley! YOUR MOTHER!
Ni una vez la semana pasada. Primo, quince minutos andando. Voy contigo. Te cuento mi divorcio. § Not once last week. Cousin, a fifteen-minute walk. I’ll come. I’ll tell you about my divorce.
Cero, primo. En mi pueblo por eso te dan un burro y no te preguntan. § Zero, cousin. Back home they’d hand you a donkey and stop asking questions.`,
    noleg: `Primo, una semana sin pierna. En la boda te pondremos en la mesa del fondo. § Cousin, a week without legs. At the wedding you’re sitting at the back table.
Nada de pierna la semana pasada. Luego me pides taxi para ir al baño. § No legs last week. And then you call me a taxi to go to the bathroom.
¿Y las piernas, primo? Me han llamado ellas. Lloraban. Les he dado mi número. § And your legs, cousin? They called me. They were crying. I gave them my number.`,
    gone: `Primo, {d} sin entrenar. ¿Te escondes? Conozco un sótano muy bueno. § Cousin, {d} without training. Are you hiding? I know a great basement.
{d}, primo. Sal a andar un rato. Llevo el coche al lado, despacio. No es raro. § {d}, cousin. Come out for a walk. I’ll drive next to you, slowly. It’s not weird.
Hace {d}, primo. He llorado en el taxi. El cliente también. Cinco estrellas. § {d}, cousin. I cried in the taxi. So did the customer. Five stars.`,
    yes: `¡Vamos, primo! > ¡VAMOS! Estoy abajo. El portero ya me conoce. No le caigo bien. § Let’s go, cousin! > LET’S GO! I’m downstairs. The doorman knows me now. He’s not a fan.
Hoy no puedo salir > Vale, primo. Te llamo en diez minutos. Y en once. § I can’t go out tonight > Okay, cousin. I’ll call in ten minutes. And in eleven.`,
    no: `Tenía sueño, primo > Yo también, y voy conduciendo. ¡Es broma! ¡Estoy en doble fila! § I was tired, cousin > Me too, and I’m driving. Kidding! I’m double-parked!
No se lo digas a la familia > Primo… ya hay camisetas. § Don’t tell the family > Cousin… there are already T-shirts.` },
  tony: {
    half: `La mitad cobrada. Si te vas ahora, los intereses los pongo yo. § Half of it paid. Walk out now and I set the interest rate.
Vas por la mitad. Aquí es donde los aficionados piden la cuenta. Tú pides otra ronda de series. § Halfway. This is where amateurs ask for the check. You order another round of sets.
Medio turno hecho. Péinate y sigue. En mi local no se suda feo. § Half the shift done. Fix your hair and carry on. Nobody sweats ugly in my club.`,
    pr: `{x}, {a}. Récord. Cerrad la sala VIP, que llega el dueño. § {x}, {a}. Record. Clear the VIP room, the owner just walked in.
{a} en {x}. Nunca lo habías firmado. Tu precio acaba de subir, y ya eras caro. § {a} on {x}. You’d never signed for that before. Your price just went up, and you weren’t cheap.
Máximo histórico en {x}: {a}. Mi competencia ha llamado para rendirse. § All-time high on {x}: {a}. My competition just called to surrender.
{x}: {a}. Ahora entras en los sitios y la música baja sola. § {x}: {a}. From now on you walk in and the music turns itself down.`,
    down: `{x}: de {b} a {a}. En mi despacho a eso lo llamamos «siéntate un momento». § {x}: from {b} to {a}. In my office we call that “close the door, take a seat.”
¿{a} en {x}? He despedido plantas por menos. § {a} on {x}? I’ve fired houseplants for less.
{x} en rebajas: hoy {a}, antes {b}. Yo no piso las rebajas. Mando a alguien. § {x} is on sale: {a} today, was {b}. I don’t do sales. I send someone.
{a}. La otra vez, {b}. Mi contable se ha reído, y no se reía desde la inspección. § {a}. Last time, {b}. My accountant laughed. He hasn’t laughed since the audit.
Hoy {x} te ha regateado hasta dejarte en {a}. Y encima se ha llevado la camisa. § {x} haggled you down to {a} today. And it left with your shirt.`,
    done: `«{t}» cerrado. {n} series. Todo legal, para variar. § “{t}” closed. {n} sets. All legal, for a change.
{n} series. Has cumplido. No sabes la de gente que no puede decir eso. Ya no puede. § {n} sets. You delivered. You’d be surprised how many people can’t say that. Anymore.
Un día normal, bien hecho: {n} series. Así se paga una mansión. Así, y con dos sociedades. § An ordinary day done right: {n} sets. That’s how you pay for a mansion. That and two shell companies.
Turno terminado. Mañana, misma hora. No es una pregunta. § Shift’s over. Same time tomorrow. That wasn’t a question.`,
    doneup: `Ejercicios con beneficio hoy: {n}. Me aflojo la corbata. Que nadie se acostumbre. § Lifts in profit today: {n}. I’m loosening my tie. Nobody get used to it.
«{t}» cierra por encima de la última vez. Quiero esa gráfica en mármol. § “{t}” closes above last time. I want that chart in marble.
Hoy has ganado más de lo que has gastado. Aquí eso solo lo hacía yo. § You made more than you spent today. Around here that used to be just me.`,
    donedown: `{x} cierra en {a}, por debajo de {b}. Un mal día no hunde un imperio. Mi cuñado, casi. § {x} closes at {a}, below {b}. One bad day won’t sink an empire. My brother-in-law almost did.
Hoy pérdidas. Pero has venido. La lealtad la pago mejor que el talento. § Losses today. But you showed up. I pay better for loyalty than for talent.
Día flojo en caja. Cena, duerme y mañana abrimos como si nada. En este negocio, disimular es media vida. § Slow night at the register. Eat, sleep, and tomorrow we open like nothing happened. Half this business is a straight face.`,
    donepr: `Récord en {x}: {a}. Ponte la camisa buena. La que se ve desde el puerto. § Record on {x}: {a}. Wear the good shirt. The one you can see from the harbor.
{x}, {a}. No es suerte. A la suerte la eché yo del local en persona. § {x}, {a}. That’s not luck. I had luck thrown out of the club years ago.
Has cerrado con récord en {x}. Champán para todos. Lo pagan en la mesa cuatro. No lo saben. § You closed with a record on {x}. Champagne for everyone. Table four is paying. They don’t know yet.`,
    legs: `{n} series de pierna. Una villa sin pilares es una piscina con vistas al juzgado. § {n} leg sets. A villa without pillars is just a pool with a lawsuit.
Pierna: {n} series. Has diversificado. Eso sí que no lo rastrea nadie. § Legs: {n} sets. You diversified. That’s what smart money does.
{n} series de pierna. Mañana bajas de la lancha en brazos de alguien. Elige bien. § {n} leg sets. Tomorrow someone carries you off the speedboat. Choose wisely.`,
    run: `{c} minutos de cardio. El corazón es el único empleado que nunca me ha pedido nada. § {c} minutes of cardio. The heart is the only employee who’s never asked me for a raise.
{c} minutos. Has recorrido la ciudad que será tuya. Yo ya he hablado con el alcalde. § {c} minutes. You just toured the city you’re going to own. I’ve already spoken to the mayor.
Cardio, {c} minutos. Un buen traje también tiene que saber correr. Créeme. § Cardio, {c} minutes. A good suit has to know how to run. Trust me.`,
    short: `Media jornada. Lo descuento de tu próxima isla. § Half a shift. I’m taking it out of your next island.
Un entreno pequeño. Mi primer negocio también lo era. Era una silla. § A small workout. So was my first business. It was a chair.
Has entrado, has firmado y te has ido por detrás. Así cierro yo los tratos. § You came in, signed, and left through the back. That’s how I close deals.`,
    wkgood: `{n} la semana pasada. Con dos como tú me compro la isla de al lado. Y al vecino. § {n} last week. With two of you I’d buy the island next door. And the neighbor.
Semana de {n}. Has sido puntual. La última persona así ahora tiene un yate. Mío, pero lo tiene. § A week of {n}. Always on time. The last person like that drives a yacht now. Mine, but still.
{n}. La ciudad ya te saluda. Tú no saludes a todos, que se malacostumbran. § {n}. The whole city says hi now. Don’t say it back to everyone. It spoils them.`,
    wkmid: `{n} la semana pasada. Negocio estable. Estable es lo que dicen antes de cerrar. § {n} last week. Stable business. “Stable” is what they say right before they close.
Semana correcta: {n}. Correcto paga el alquiler. Yo no alquilo. § Decent week: {n}. Decent pays the rent. I don’t rent.
{n}. Eres un buen segundo. Yo me comí a mi jefe siendo segundo. En el organigrama. § {n}. You make a good number two. I used to be number two. Ask who’s number one now.`,
    wkbad: `{n} la semana pasada. Tu contrato dice {m}. Lo tengo delante. Y tengo toda la noche. § {n} last week. Your contract says {m}. I have it right here. I also have all night.
De {m} a {n}. ¿Vacaciones? Qué bonito. ¿Quién te las firmó? § From {m} to {n}. A vacation? Lovely. Who signed off on that?
Semana de {n}. Me preguntan si trabajas aquí. Yo también me lo pregunto. § A week of {n}. People ask me if you work here. I’ve been wondering too.`,
    wkzero: `Persiana bajada toda la semana. Yo abrí el día de mi propia boda. En las dos. § Shutter down all week. I opened on my own wedding day. Both times.
Cero días. He puesto una planta en tu silla. Ya la he ascendido. § Zero days. I put a plant in your chair. I’ve already promoted it.
Una semana cerrado. No me enfado. Solo he mandado que cambien la cerradura. Vuelve y te doy la copia. § A week closed. I’m not mad. I just had the locks changed. Come back and I’ll give you a key.`,
    noleg: `Una semana sin pierna. Todo el dinero en un solo negocio. He visto a gente acabar vendiendo cocos. § A week without legs. All your money in one business. I’ve seen people end up selling coconuts.
Sin pierna. Mucha fachada, y sabes quién compra fachadas vacías: yo, y a mitad de precio. § No legs. All storefront, no store. You know who buys those? Me. At half price.
La semana pasada no invertiste en pierna. El mercado lo sabe. El mercado soy yo. § You put nothing into legs last week. The market knows. I am the market.`,
    gone: `{d} con las luces apagadas. La competencia ya ha preguntado por el local. § Lights off for {d}. The competition is already asking about the lease.
{d} sin pasar por el despacho. Tengo tu café aquí. Lo está vigilando un señor muy grande. § {d} away from the office. Your coffee’s still here. A very large man is guarding it.
Llevas {d} sin abrir. Hoy basta con algo corto. O puedes explicármelo en persona. § {d} without opening. Something short will do today. Or you can explain it to me in person.`,
    yes: `¿Y mi aumento? > Está en el espejo. De perfil se ve mejor. Cierra al salir. § What about my raise? > It’s in the mirror. Looks better from the side. Shut the door on your way out.
Mañana, misma hora > Me gusta cómo hablas. No lo hagas mucho. § Same time tomorrow > I like how you talk. Don’t do it too much.`,
    no: `Fue un mal día > No tengo de esos. Los vendí. § It was a bad day > I don’t have those. I sold them.
Necesito vacaciones > Domingo. De cuatro a cuatro y diez. § I need a vacation > Sunday. Four to four-ten.` },
  tray: {
    half: `Vas por el segundo plato. Quien se va ahora no prueba el postre. El postre es mío, pero tú sigue. § You’re on the main course. Leave now and you miss dessert. It’s my dessert, but stay.
Mitad hecha. Yo también: me queda medio bocadillo y no lo comparto. § Half done. Me too: half a sandwich left, and I’m not sharing.
Medio entreno. Como en el bufé: el error es parar cuando todavía estás de pie. § Half a workout. It’s like a buffet: the mistake is stopping while you can still stand.`,
    pr: `¡{x}, {a}! ¡Récord! ¡Camarero, otra bandeja! ¡Y una para esta persona! § {x}, {a}! Record! Waiter, another tray! And one for my friend here!
{a} en {x}. El plato más grande que has pedido, y no has dejado ni la guarnición. § {a} on {x}. The biggest order of your life and you didn’t even leave the fries.
Récord en {x}: {a}. He soltado el tenedor. La última vez que lo hice fue por un incendio. § Record on {x}: {a}. I put my fork down. Last time I did that, there was a fire.
{x}, tamaño ilegal: {a}. Me lo pones para llevar y para enseñar. § {x}, illegal size: {a}. Wrap it up, I want to show people.`,
    down: `{x}: {a}. Antes, {b}. ¿Te pongo el menú infantil? Trae un juguete. § {x}: {a}. Before, {b}. Want the kids’ menu? It comes with a toy.
De {b} a {a}. Eso no es una serie. Eso es lo que te dan en el súper con un palillo. § From {b} to {a}. That’s not a set. That’s a free sample on a toothpick.
¿{a} en {x}? Mi bandeja pesa más. Y la llevo con una mano y con la otra te juzgo. § {a} on {x}? My tray weighs more. I carry it one-handed and judge you with the other.
{x} sin queso, sin salsa y sin vergüenza: {a}. § {x}, hold the cheese, hold the sauce, hold the effort: {a}.
Has dejado {x} a medias: {a}, y la otra vez {b}. En mi mesa por eso te levantan la silla. § You left {x} half-eaten: {a}, and {b} last time. At my table, that costs you your chair.`,
    done: `{n} series. Ahora proteína, que el músculo no se hace con buenas intenciones. § {n} sets. Now protein. Muscle isn’t made of good intentions.
«{t}» servido y recogido. Me voy a cenar. Otra vez. § “{t}”, served and cleared. I’m going to dinner. Again.
{n} series. Te has ganado tu plato. El mío ni lo mires, que muerdo. § {n} sets. You earned your plate. Don’t even look at mine. I bite.
Entreno acabado. Apunta la comida o me presento en tu cocina con una cuchara. § Workout over. Log your food or I’m showing up in your kitchen with a spoon.`,
    doneup: `Ejercicios que han crecido hoy: {n}. Así, así. Que no quepan en la caja. § Lifts that grew today: {n}. That’s it. I want them so big the box won’t close.
«{t}», con más cantidad que la última vez. Mis felicitaciones al chef. El chef eres tú. No llores. § “{t}”, a bigger portion than last time. Compliments to the chef. That’s you. Don’t cry.
Has repetido, y más grande. Me emociono, y no es la cebolla. Vale, la cebolla también. § Second helping, and bigger. I’m tearing up, and it’s not the onions. Okay, it’s also the onions.`,
    donedown: `{x} se ha quedado en {a}. ¿Qué has comido hoy? ¿Una hoja? ¿Una hoja de qué? § {x} stayed at {a}. What did you eat today? A leaf? A leaf of WHAT?
Hoy la cocina estaba cerrada. Cena bien, y si dudas, cena otra vez. § The kitchen was closed today. Have a proper dinner. If in doubt, have another.
De {b} a {a}. Un plato de arroz y ocho horas. Y no me digas que «picaste algo», que me pongo triste. § {b} to {a}. A plate of rice and eight hours of sleep. And don’t tell me you “grabbed a snack.” That’s how people get hurt.`,
    donepr: `Récord en {x}: {a}. Hoy el postre es obligatorio. Lo pone en la ley. En la mía. § Record on {x}: {a}. Dessert is mandatory tonight. It’s the law. My law.
{x}, {a}. Le he puesto tu nombre a una hamburguesa. Doble, con malas ideas. § {x}, {a}. I named a burger after you. It’s a double, with bad ideas on top.
Te vas con récord en {x}. Pide lo que quieras. Pagas tú, pero yo lo celebro. § You’re leaving with a record on {x}. Order anything. You’re paying, but I’m celebrating.`,
    legs: `{n} series de pierna. El muslo, lo mejor del pollo. Y se lo digo a la cara a la pechuga. § {n} leg sets. The thigh is the best part of the chicken. I’d say it to the breast’s face.
Pierna, {n} series. Eso da un hambre que no debería ser legal. § Legs, {n} sets. That kind of hunger shouldn’t be legal.
{n} series de pierna. Siéntate. Si puedes. No te levantes: ya me como yo lo tuyo. § {n} leg sets. Sit down. If you can. Don’t get up, I’ll eat yours for you.`,
    run: `{c} minutos de cardio. Yo una vez corrí así. Se iba el camión de los helados. § {c} minutes of cardio. I ran like that once. The ice cream truck was leaving.
{c} minutos. Yo tardo eso en leer la carta. Y luego pido la carta entera. § {c} minutes. That’s how long I take to read the menu. Then I order the menu.
Cardio, {c} minutos. Bebe, repón, y si alguien te ofrece solo una ensalada, me llamas. § Cardio, {c} minutes. Drink, refuel, and if anybody offers you just a salad, call me.`,
    short: `Eso ha sido una aceituna. ¿Y el entreno? § That was an olive. Where’s the workout?
Entreno de avión: pequeño, triste y con envoltorio. § Airplane workout: tiny, sad, and mostly packaging.
Corto. ¿Se te quemaba algo en casa? Porque si es comida, voy yo. § Short. Something burning at home? If it’s food, I’ll go.`,
    wkgood: `{n} la semana pasada. Menú completo, y has rebañado el plato. Me caso. § {n} last week. Full menu, and you mopped the plate with bread. I’m in love.
Semana de {n}. Te he puesto en mi mesa. Hay lista de espera desde 2009. § A week of {n}. You’re at my table now. There’s been a waiting list since 2009.
{n} entrenando. Tienes barra libre de mi respeto. No incluye bebidas. § {n} of training. My respect is all-you-can-eat. Drinks not included.`,
    wkmid: `{n} la semana pasada. Ración mediana. Existe, y me duele decirlo en voz alta. § {n} last week. A medium. They exist, and it hurts to say it out loud.
Semana de {n}. Está bueno. Le falta sal, salsa y dos días. § A week of {n}. It’s good. Needs salt, sauce, and two more days.
{n}. Buen plato. ¿Y la guarnición? No me hagas hablar con cocina. § {n}. Nice plate. Where’s the side? Don’t make me talk to the kitchen.`,
    wkbad: `Sueles pedir {m} y has pedido {n}. ¿Quién te ha hecho daño? § You usually order {m} and you ordered {n}. Who hurt you?
Semana de {n}. He visto galletas de arroz con más emoción. § A week of {n}. I’ve seen rice cakes with more passion.
De {m} a {n}. Me has dejado con la mesa puesta y la servilleta al cuello. Como una pareja en una serie. § From {m} to {n}. You left me at the table with my napkin on. Everyone in the restaurant saw.`,
    wkzero: `Cero días. La nevera te ha visto más que el gimnasio, y dice que os miráis raro. § Zero days. The fridge saw more of you than the gym did. It says you two have a thing.
Semana sin entrenar. Hasta yo me he movido: habían sacado croquetas al fondo. § A week without training. Even I moved. They’d put out nachos across the room.
Nada la semana pasada. Venga, un aperitivo: veinte minutos. Nadie se arrepiente de un aperitivo. § Nothing last week. Come on, an appetizer: twenty minutes. Nobody ever regretted an appetizer.`,
    noleg: `Una semana sin pierna. Pides medio pollo y te quedas con la mitad mala. § A week without legs. You ordered half a chicken and kept the wrong half.
Cero pierna. Te has comido el relleno de la galleta y has escondido las tapas. § No legs. You licked the cream out of the cookie and hid the evidence.
¿Pierna? No venía en tu pedido. Quiero hablar con el encargado. El encargado eres tú. § Legs? Missing from your order. I’d like to speak to the manager. You are the manager.`,
    gone: `{d} sin entrenar. Eso en la nevera ya tiene pelo. § {d} without training. In a fridge, that grows fur.
{d}. Te guardaba un sitio en la barra. He puesto una sandía. Aguanta más que tú. § {d}. I was saving your spot at the bar. I put a watermelon there. It’s been more reliable.
Hace {d}. Vuelve con algo ligero. Y tráete algo de comer, que ya que vienes. § {d}. Come back with something light. And bring food, since you’re coming anyway.`,
    yes: `¿Qué ceno? > Huevos, arroz y lo que quede de mi bandeja. O sea, huevos y arroz. § What’s for dinner? > Eggs, rice, and whatever’s left on my tray. So, eggs and rice.
Tengo hambre > Por fin alguien que habla mi idioma. Siéntate. Ahí no, ahí van las patatas. § I’m hungry > Finally, someone who speaks my language. Sit. Not there, that’s for the fries.`,
    no: `No había comido > No vuelvas a decirme eso sin avisar. Estaba de pie. § I hadn’t eaten > Never say that to me without warning. I was standing up.
Deja mi plato en paz > ¿Qué plato? § Leave my plate alone > What plate?` },
  luz: {
    half: `Mitad del plan. Nadie sospecha nada. No mires a la cámara. § Half the plan. Nobody suspects a thing. Don’t look at the camera.
Vamos por la mitad y a tiempo. Si alguien pregunta, no nos conocemos. § Halfway and on schedule. If anyone asks, we’ve never met.
Media ruta hecha. Agua, dos respiraciones y no toques nada que no hayas venido a levantar. § Half the road done. Water, two breaths, and don’t touch anything you didn’t come to lift.`,
    pr: `{x}, {a}. Récord. Eso no estaba en el plan. Me gusta cuando te sales del plan. Una vez. § {x}, {a}. Record. That wasn’t in the plan. I like it when you go off plan. Once.
{a} en {x}. Tu mejor serie. No sonrías todavía, que aún estamos dentro. § {a} on {x}. Your best set. Don’t smile yet, we’re still inside.
Lo de {x} no nos lo va a creer nadie. {a}. Menos mal que por una vez quiero pruebas. § Nobody’s going to believe {x}. {a}. For once in my life, I’m glad there’s evidence.
Récord: {x}, {a}. Muy bien. Ahora cara de que esto te pasa todos los días. § Record: {x}, {a}. Nice. Now act like that happens every day.`,
    down: `{x}: {a}. La otra vez, {b}. ¿Ese era el plan B? Porque llevaba escrita la Z. § {x}: {a}. Last time, {b}. Was that plan B? It had a big Z on it.
De {b} a {a}. No me río. Es que me ha entrado una pestaña. En la boca. § From {b} to {a}. I’m not laughing. I have something in my eye. It’s a joke about you.
Con {a} en {x} no abrimos ni la bolsa de patatas del motel. § With {a} on {x}, we couldn’t crack open the motel vending machine.
{x} te ha visto venir, ha puesto la alarma y ha apagado la luz: {a}. § {x} saw you coming, set the alarm and turned off the lights: {a}.
¿{a}? Tú eras la fuerza del equipo. Voy a releer tu currículum. § {a}? You were supposed to be the muscle. I’m rereading your résumé.`,
    done: `«{t}», hecho. {n} series y salimos por la puerta principal, como la gente decente. § “{t}”, done. {n} sets, and we walk out the front door like decent people.
{n} series. Trabajo limpio. No has dejado ni excusas. § {n} sets. Clean job. You didn’t even leave an excuse behind.
Fuera. {n} series y ni una sirena. Me estoy empezando a preocupar. § We’re out. {n} sets and not one siren. It’s making me nervous.
«{t}» terminado. A dormir. Y duerme con las zapatillas cerca. § “{t}”, finished. Get some sleep. Keep your shoes by the bed.`,
    doneup: `Mejor que la última vez. Te lo digo una vez. Si lo repites en público, lo negaré. § Better than last time. I’ll say it once. Repeat it in public and I’ll deny it.
Ejercicios que suben: {n}. A este ritmo elegimos nosotros la ciudad. § Lifts going up: {n}. At this rate, we get to pick the city.
«{t}» ha salido redondo. Hoy te dejo tocar la radio. § “{t}” went perfectly. Tonight you’re allowed to touch the radio.`,
    donedown: `{x} se ha torcido: {a}. He salido de cosas peores en un carrito de golf. Mañana seguimos. § {x} went sideways: {a}. I’ve gotten out of worse in a golf cart. We go again tomorrow.
Hoy hemos salido por la ventana del baño. {x}, de {b} a {a}. La próxima, por la puerta. § Today we left through the bathroom window. {x}, {b} to {a}. Next time, the door.
Mal día. Nadie ha visto nada, nadie sabe nada. Duerme ocho horas. § Bad day. Nobody saw anything, nobody knows anything. Sleep eight hours.`,
    donepr: `Récord en {x}: {a}. Hoy conduces tú. No te emociones, llevo yo las llaves. § Record on {x}: {a}. You can drive tonight. Don’t get excited, I’m keeping the keys.
{x}, {a}. Sabía que podías. Tenía otro plan por si no, pero lo sabía. § {x}, {a}. I knew you could. I had a backup plan in case you couldn’t, but I knew.
Nos vamos con {a} en {x}. El mejor botín de la semana, y encima es tuyo de verdad. § We’re leaving with {a} on {x}. Best haul of the week, and you actually own it.`,
    legs: `{n} series de pierna. Bien. El plan de huida acaba de mejorar mucho. § {n} leg sets. Good. Our getaway plan just got a lot better.
Pierna, {n} series. Mañana nada de saltar vallas. Entramos con la llave, como señores. § Legs, {n} sets. No jumping fences tomorrow. We’ll use a key, like adults.
{n} series de pierna. Eso no se finge. Y mira que sé fingir. § {n} leg sets. You can’t fake that. And I can fake anything.`,
    run: `{c} minutos de cardio. Ya no nos coge nadie. Ni a pie ni con multa. § {c} minutes of cardio. Nobody’s catching us now. On foot, anyway.
{c} minutos. Buen ritmo, sin mirar atrás. Lo has hecho antes, ¿verdad? § {c} minutes. Good pace, never looked back. You’ve done this before, haven’t you?
Cardio hecho: {c} minutos. Ya no necesito dejar el coche tan cerca. § Cardio done: {c} minutes. I don’t need to park so close anymore.`,
    short: `Entrar y salir en nada. O ha sido perfecto o se te ha olvidado para qué venías. § In and out in no time. Either that was flawless or you forgot why we came.
Ni las cámaras te han visto. La encargada tampoco. ¿Seguro que has entrenado? § The cameras didn’t even catch you. Neither did the staff. Are you sure you trained?
Corto. Yo ni había apagado el motor. § Short. I hadn’t even turned off the engine.`,
    wkgood: `{n} la semana pasada. Con alguien así me voy a cualquier sitio. Ve haciendo la maleta. § {n} last week. I’d go anywhere with someone like that. Pack a bag.
Semana de {n}. Has cumplido tu parte. La última persona que me falló sigue esperando en aquella gasolinera. § A week of {n}. You held up your end. The last person who didn’t is still waiting at that gas station.
{n}. Me fío de ti. Es la frase más peligrosa que conozco. § {n}. I trust you. That’s the most dangerous sentence I know.`,
    wkmid: `{n} la semana pasada. Avanzamos. A la velocidad de quien no quiere que lo paren. § {n} last week. We’re moving. At the speed of people who don’t want to get pulled over.
Semana de {n}. El plan aguanta. Con cinta adhesiva, pero aguanta. § A week of {n}. The plan’s holding. With duct tape, but it’s holding.
{n}. No está mal. Con eso llegamos al estado de al lado. Yo quería el mar. § {n}. Not bad. That gets us one state over. I wanted the ocean.`,
    wkbad: `Quedamos en {m} y viniste {n}. Me dejaste con el motor en marcha y dos cafés. § We said {m} and you came {n}. You left me with the engine running and two coffees.
Semana de {n}. ¿Eso era pasar desapercibido? Enhorabuena, no te vio ni el gimnasio. § A week of {n}. Were you laying low? Congrats, not even the gym saw you.
De {m} a {n}. El plan tenía más días. Lo sé porque lo escribí yo. Con tu letra. § From {m} to {n}. The plan had more days. I know because I wrote it. In your handwriting.`,
    wkzero: `Cero días. Esperé en el sitio acordado con la gorra ridícula. Hasta que cerraron. § Zero days. I waited at the meeting point in that stupid hat. Until they closed.
Una semana desaparecida. Como coartada, un diez. Como entreno, un cero. § A week off the map. As an alibi, ten out of ten. As training, zero.
Nada la semana pasada. Plan nuevo: hoy, veinte minutos, y yo no he visto nada. § Nothing last week. New plan: twenty minutes today, and I never saw a thing.`,
    noleg: `Una semana sin pierna. Si hay que correr, te quiero mucho, pero no te espero. § A week without legs. If we have to run, I love you, but I’m not waiting.
Falta la pierna. Era un tercio del plan y todo el plan de huida. § Legs are missing. They were a third of the plan and all of the getaway.
Cero pierna. ¿Y quién empuja el coche cuando se pare? Yo soy la que piensa. § No legs. So who pushes the car when it dies? I’m the brains.`,
    gone: `{d} sin noticias. Si te han pillado, no digas mi nombre. Si estás en el sofá, tampoco. § {d} without a word. If they caught you, don’t say my name. If you’re on the couch, same.
{d}. El plan sigue en la mesa del motel. La de la limpieza ya ha hecho correcciones. § {d}. The plan’s still on the motel table. The cleaning lady has started making edits.
Llevas {d} fuera del mapa. Algo corto hoy y no hago preguntas. § {d} off the map. Do something short today and I won’t ask questions.`,
    yes: `¿Cuál es el siguiente paso? > Dormir. Y no comprarte nada caro esta semana. § What’s the next move? > Sleep. And don’t buy anything flashy this week.
Hacemos buen equipo > No lo digas tan alto. La gente que lo dice acaba separándose en un aparcamiento. § We make a good team > Not so loud. People who say that end up splitting in a parking lot.`,
    no: `Improvisé > Se notó. Se notó desde fuera del edificio. § I improvised > It showed. It showed from outside the building.
La próxima sale bien > Más te vale. Solo tengo un pasaporte más. § Next time it’ll work > It better. I’ve only got one passport left.` } };
