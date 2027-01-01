<div align="center">

<a href="https://fitmingo.vercel.app"><img src="docs/readme/hero.svg" width="100%" alt="Fitmingo. Your gym is a video game. Ten cartoon trainers blink and look at you."></a>

### [Try the demo](https://fitmingo.vercel.app) · [Meet the trainers](#meet-the-trainers) · [For the judges](#for-the-judges) · [Run it](#run-it)

Every set you log in [Hevy](https://www.hevyapp.com) levels up a character.<br>
Seven badly behaved trainers have something to say about it.

Native iPhone app and web app, in English and Spanish. The demo needs no account.

https://github.com/user-attachments/assets/4bf07e31-73c0-452a-99fd-4e4963608ec0

<sub>24 seconds. Turn the sound on.</sub>

</div>

## It reads your log

<img src="docs/readme/stats.svg" width="100%" alt="The Boss says: I read your whole log. Sit down.">

Connect Hevy and Strength, Cardio and Discipline go from level 1 to 5, worked out only from workouts you really logged. Then somebody brings up the 166 upper body sets. And the 6 for legs.

<table>
  <tr>
    <td width="50%"><img src="docs/stats.png" alt="Your Hevy log, as character stats"></td>
    <td width="50%"><img src="docs/missions.png" alt="Missions, rewards, one traffic cone"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/trainers.png" alt="Trainers with opinions"></td>
    <td width="50%"><img src="docs/train.png" alt="Log a set, get judged"></td>
  </tr>
</table>

## Meet the trainers

<img src="docs/readme/trainers.svg" width="100%" alt="Grandma says: Seven trainers. Zero manners.">

They text you about the set you just did, the legs you skipped and the record you broke. You can answer back. They will too.

<table>
  <tr>
    <td width="28%"><img src="docs/readme/travis.svg" width="100%" alt=""></td>
    <td width="72%"><b>Travis Lunge</b> · Legs<br><br>“You did less than my washing machine. It’s broken! IT’S IN A RIVER!”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/charly.svg" width="100%" alt=""></td>
    <td width="72%"><b>Charly Irons</b> · Strength<br><br>“You came by, shook hands and left. Even politicians stay longer.”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/goran.svg" width="100%" alt=""></td>
    <td width="72%"><b>Cousin Goran</b> · Cardio<br><br>“So short, cousin? I didn’t even have time to park illegally.”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/tony.svg" width="100%" alt=""></td>
    <td width="72%"><b>Tony Palmetto</b> · Showing up<br><br>“A small workout. So was my first business. It was a chair.”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/tray.svg" width="100%" alt=""></td>
    <td width="72%"><b>Big Tray</b> · Food<br><br>“That was an olive. Where’s the workout?”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/luz.svg" width="100%" alt=""></td>
    <td width="72%"><b>Luz Marea</b> · All-rounder<br><br>“The cameras didn’t even catch you. Neither did the staff. Are you sure you trained?”</td>
  </tr>
  <tr>
    <td width="28%"><img src="docs/readme/tito.svg" width="100%" alt=""></td>
    <td width="72%"><b>Uncle Dumbbell</b> · Insults, mostly<br><br>“That’s it? I’ve waited longer for toast.”</td>
  </tr>
</table>

There are 13,251 lines like these about 436 exercises, all written in both languages. They tease about the numbers, the effort and the excuses. Never about bodies.

## Missions

<img src="docs/readme/missions.svg" width="100%" alt="Travis shouts: Six leg sets! Then the cone!">

Pick a trainer and follow a six-mission campaign with real training goals. Pass one and you win something for your character: clothes, chains, backgrounds, a traffic cone. They can’t be bought.

![Characters, drawn in code](docs/characters.png)

Start from one of 16 characters and mix 558 pieces and colors. Touch the part of the face you want to change.

## Training

<img src="docs/readme/training.svg" width="100%" alt="Charly says: Log it, or it never happened.">

- **Log it here, keep it in Hevy.** Start one of your Hevy routines or an empty workout. It is saved to your Hevy account.
- **See how it’s done.** 373 exercise animations, with steps and muscles.
- **Rest, then get judged.** A timer, medals for your records, and a message when you least need it.
- **Eat.** A food diary that needs no API key.
- **Share it.** Any message becomes a picture, and your stats become a 9:16 video, made on your device.

## For the judges

1. **Open the [demo](https://fitmingo.vercel.app).** Travis has already seen the data. It is invented, his reaction is not.
2. **Open his messages and talk back.** He has an answer.
3. **Go to Missions,** start “Trailer and squats”, tick six leg sets and collect your cone.
4. **Connect your own account.** You don’t need Hevy Pro.

## What it does with Hevy

<img src="docs/readme/hevy.svg" width="100%" alt="The front desk says: We touch nothing until you press save.">

| Request | Why |
|---|---|
| `GET /v1/workouts` | Your stats, missions, records and every joke |
| `GET /v1/routines` | Start one of your routines |
| `GET /v1/exercise_templates` | Names and muscles, including your own exercises |
| `GET /v1/user/info` | Only to know if you have Hevy Pro, so we never give away its features |
| `POST /v1/workouts` | Save the workout you just did |
| `PUT /v1/workouts/{id}` | Save your changes to one |

Routines are still created and changed in Hevy.

## How the scores work

<img src="docs/readme/scores.svg" width="100%" alt="Tony says: Numbers don’t lie. You do.">

| Stat | Data | 100 points |
|---|---|---|
| **Strength** | Best set per movement in 90 days as an estimated one-rep max (Epley, up to 12 reps), divided by bodyweight. Average of the best three of five movements. | Bench 1.5×, squat 2×, deadlift 2.5×, overhead press 1×, pull 1.5× bodyweight |
| **Cardio** | Minutes in 28 days (70 points) and longest session (30 points) | 150 min a week and one 60 min session |
| **Discipline** | Different training days in 28 days | 16 days |

Every 20 points is a level. This is a game score, not a fitness test: machines and dumbbells are converted with rough factors and marked “approx”, and custom exercise names may not count.

## Your data

<img src="docs/readme/privacy.svg" width="100%" alt="Luz says: I was never here. Neither was your data.">

- There is no database and no analytics.
- The Hevy secret stays on the server. Tokens live in HttpOnly cookies on the web and in the Keychain on the iPhone.
- Workouts are cached only on your device and erased when you disconnect.
- Photos and meals are read on the device and are never uploaded.

## Run it

<img src="docs/readme/run.svg" width="100%" alt="Cousin Goran shouts: Cousin! It only needs Python!">

Python 3.9 or later. Nothing to install.

```bash
cp .env.example .env
python3 dev.py        # http://localhost:8765
```

The demo works straight away.

<details>
<summary><b>Connect real Hevy accounts</b></summary>

Fill in `.env` with an OAuth app from the [Hevy developer portal](https://developers.hevy.com/apps). The redirect URI is `BASE_URL` + `/api/callback`. Scopes: `modify-workout`, `read-routine`, `read-exercise` and `read-profile`.

</details>

<details>
<summary><b>Open the iPhone app</b></summary>

Open `ios/Fitmingo.xcodeproj` (iOS 17 or later, no packages), pick a simulator and run. Set `SERVER_URL` to your deployed address before a Release build.

</details>

<details>
<summary><b>Run the tests</b></summary>

They run with what macOS already has:

```bash
python3 -m unittest tests/server_test.py
for t in exercises coach moment quests inbox food video medals limits face engine; do sh tests/exercises.sh $t; done
sh tests/syntax.sh
```

</details>

## How it is built

No frameworks, no dependencies and no image files for the characters: every face is drawn by code. The rules, jokes, drawings and videos are plain JavaScript shared by both apps. The browser runs them directly, and the SwiftUI app runs the same files in JavaScriptCore and paints them with Core Graphics and Metal.

| Where | What |
|---|---|
| `api/index.py` | The whole backend: sign-in with Hevy and a thin proxy |
| `public/engine.js` | Scores and levels |
| `public/quests.js`, `inbox.js` | Missions and messages, worked out from the log each time |
| `public/voices.js`, `coach.js`, `lines.js`, `say-*.js` | What the trainers say, and when |
| `public/cast.js` | The trainers, and how they talk, blink and shout |
| `public/face.js`, `art.js`, `reel.js` | Your character, icons and videos |
| `public/library.js`, `moves/` | Exercise list, steps and animations |
| `ios/Fitmingo` | The native screens |

## Credits

- Exercise animations, muscles and steps: [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The author made the animations with AI. We adjusted brightness and crop, and translated the steps into Spanish.
- Muscle map: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by Hicham ELABBASSI, MIT (copy in `public/body-license.txt`).
- Video music: “Miami Viceroy” by Kevin MacLeod ([incompetech.com](https://incompetech.com)), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), shortened.
- Food values: [FoodData Central](https://fdc.nal.usda.gov), U.S. Department of Agriculture, public domain.

## License

The code is here to be read, run and judged, not reused: see [LICENSE](LICENSE). Third-party material keeps its own license.

Independent project made with the public Hevy API. Not affiliated with Hevy or any game studio. All characters are invented.
