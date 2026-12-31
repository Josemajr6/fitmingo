![Fitmingo: your gym is a video game](docs/cover.png)

# Fitmingo for Hevy

**Every set you log in [Hevy](https://www.hevyapp.com) levels up a character, and a cast of badly behaved trainers has something to say about it.**

[Try the demo](https://fitmingo.vercel.app), no account needed. Native iPhone app and web app, in English and Spanish.

> **Travis:** Zero leg sets. Apologize to them! Out loud! I WANT PEOPLE TO HEAR IT!
> **You:** Calm down
> **Travis:** I’M EXTREMELY CALM! ASK THE CHAIR! OH WAIT, I THREW IT!

## What it does

![Your Hevy log, as character stats](docs/stats.png)

**Stats.** Strength, Cardio and Discipline go from level 1 to 5, worked out only from workouts you really logged.

![Trainers with opinions](docs/trainers.png)

**Trainers.** Seven of them, each with their own way of being unbearable. They text you about the set you just did, the legs you skipped and the record you broke. You can answer back. They will too. Any message can be shared as a picture.

![Missions, rewards, one traffic cone](docs/missions.png)

**Missions.** Pick a trainer and follow a six-mission campaign with real training goals. You win clothes, chains and backgrounds for your character. They can't be bought.

![Log a set, get judged](docs/train.png)

**Training.** Start one of your Hevy routines or an empty workout, tick off sets, rest with a timer and collect medals. The workout is saved to your Hevy account. Routines are still created and changed in Hevy.

![Characters in 3D, made of code](docs/characters.png)

**Characters.** Modelled and lit by one small program that runs on the phone's graphics chip and in the browser. There are no 3D files. Start from one of 16 characters or from a photo read on the device, choose among 510 pieces and colors, and sculpt the face with 23 sliders, from jaw to attitude. Turn the head with a finger.

**And also:** a food diary that needs no API key, and 9:16 videos of your stats, drawn on your device.

## How the scores work

| Stat | Data | 100 points |
|---|---|---|
| Strength | Best set per movement in 90 days as an estimated one-rep max (Epley, up to 12 reps), divided by bodyweight. Average of the best three of five movements. | Bench 1.5×, squat 2×, deadlift 2.5×, overhead press 1×, pull 1.5× bodyweight |
| Cardio | Minutes in 28 days (70 points) and longest session (30 points) | 150 min a week and one 60 min session |
| Discipline | Different training days in 28 days | 16 days |

Every 20 points is a level. This is a game score, not a fitness test: machines and dumbbells are converted with rough factors and marked "approx", and custom exercise names may not count.

## Privacy

- There is no database and no analytics.
- The Hevy secret stays on the server. Tokens live in HttpOnly cookies on the web and in the Keychain on the iPhone.
- Workouts are cached only on your device and erased when you disconnect.
- Photos and meals are read on the device and are never uploaded.

## Run it

Needs Python 3.9 or later and nothing else.

```bash
cp .env.example .env
python3 dev.py        # http://localhost:8765
```

The demo works straight away. To connect real accounts, fill in `.env` with an OAuth app from the [Hevy developer portal](https://developers.hevy.com/apps). The redirect URI is `BASE_URL` + `/api/callback`. Scopes: `modify-workout`, `read-routine`, `read-exercise` and `read-profile`.

For the iPhone app, open `ios/Fitmingo.xcodeproj` (iOS 17 or later, no packages), pick a simulator and run. Set `SERVER_URL` to your deployed address before a Release build.

## How it is built

No frameworks and no dependencies. The rules, jokes, drawings and videos are plain JavaScript shared by both apps: the browser runs them directly, and the SwiftUI app runs the same files in JavaScriptCore and paints them with Core Graphics and Metal.

| Where | What |
|---|---|
| `api/index.py` | The whole backend: sign-in with Hevy and a thin proxy |
| `public/engine.js` | Scores and levels |
| `public/quests.js`, `inbox.js` | Missions and messages, worked out from the log each time |
| `public/voices.js`, `coach.js`, `lines.js`, `say-*.js` | What the trainers say, and when |
| `public/face.js`, `art.js`, `reel.js` | Characters, icons and videos, all drawn in code |
| `public/head.js`, `solid.js` | The 3D characters, and how the browser runs them (`Sculptor.swift` on the iPhone) |
| `public/library.js`, `moves/` | Exercise list, steps and animations |
| `ios/Fitmingo` | The native screens |

Tests run with what macOS already has:

```bash
python3 -m unittest tests/server_test.py
for t in exercises coach moment quests inbox food video medals limits face; do sh tests/exercises.sh $t; done
sh tests/syntax.sh
```

## Credits

- Exercise animations, muscles and steps: [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The author made the animations with AI. We adjusted brightness and crop, and translated the steps into Spanish.
- Muscle map: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by Hicham ELABBASSI, MIT (copy in `public/body-license.txt`).
- Food values: [FoodData Central](https://fdc.nal.usda.gov), U.S. Department of Agriculture, public domain.

Independent project made with the public Hevy API. Not affiliated with Hevy or any game studio. All characters are invented.
