# Fitmingo for Hevy

Your Hevy training, turned into the stats screen of a video game character. Strength, Cardio and Discipline go from level 1 to 5 using only what you really logged. Independent add-on, not affiliated with Hevy or any game studio.

- **See it:** scores, 12-week trend, upper/leg balance and a coach who jokes about your real numbers.
- **Notice it:** upper body against legs, week by week, in one mirrored chart.
- **Act on it:** three weekly missions built from your own gaps, and the exact sets that would take you to the next level.
- **Be it:** a character creator with 14 categories. It can start from a photo, read on the device: you mark both eyes and the chin, and it samples the colour of each face zone: no AI, no uploads, nothing saved.
- **Train (iOS):** start a Hevy routine or an empty workout. 401 of Hevy's 428 listed exercises have an animation (373 clips; about 27 are marked in the app as a very similar movement), plus muscles, steps, history, charts and records. Add sets, warm-ups and drop sets, swap or reorder exercises, and rest with a timer. Create and edit routines too.
- **Eat (iOS):** a few questions give a daily calorie and macro target that includes the hours you really train in Hevy. Type "2 eggs and rice" and the app works it out from its own food table, search the list, or take a photo on iPhones with Apple Intelligence. It all runs on the phone: no API keys and no meal ever leaves it. Go too long without eating and your character is Hungry.
- **Get messages (iOS):** the coach texts you when rest is over, when you are hungry and when a mission is still open.
- **Share it:** three 11-second 9:16 videos cut to an original beat, showing real numbers, sets and training days, made on the device.

Spanish and English, kg and lb. A demo character works without an account.

## Run it

Needs Python 3.9+ and nothing else.

    cp .env.example .env
    python3 dev.py        # http://localhost:8765

Fill in `.env` with an OAuth app from https://developers.hevy.com/apps. The redirect URI is `BASE_URL` + `/api/callback`. Scopes: `modify-workout` (read history, save workouts), `modify-routine` (read, create and edit routines), `read-exercise` (the full exercise list) and `read-profile` (whether the account is Hevy Pro; without it Hevy still refuses a fifth routine on free accounts, and history stays at three months). With only `read-routine` instead of the last two, everything works except saving routines and browsing exercises you have never used.

The web app has the same sections as the iOS app: stats, training, missions, food and video. It follows the device's language, and the layout switches to a sidebar on a computer. Alerts show only while the page is open, and meal photos can only be analysed in the iOS app.

## The iOS app

`ios/Fitmingo.xcodeproj` is a native SwiftUI app (iOS 17 or later, no packages). Start the server above, open the project, pick a simulator and run.

- Scores, missions, drawings and videos come from the same scripts as the web version (`public/*.js`), run by JavaScriptCore and painted with Core Graphics.
- Videos are rendered on the phone: 1080 x 1920, 30 frames a second, with an original soundtrack.
- Sign-in uses the system web sheet. The Hevy secret stays on the server; the tokens live in the Keychain and the app talks to Hevy directly.
- Photos are read on the phone with Vision to build an editable character. They are never stored or sent.
- `Widget/` is a Home Screen widget with the three levels and the weekly mission.

Before a Release build, set `SERVER_URL` to the deployed address.

## How scores work

| Stat | Data | 100 points |
|---|---|---|
| Strength | Best set per movement in 90 days, Epley estimated 1RM (12 reps max), divided by bodyweight. Average of the best three of five movements. | Bench 1.5×, squat 2×, deadlift 2.5×, overhead press 1×, pull 1.5× bodyweight |
| Cardio | Cardio minutes in 28 days (70 points) and longest session (30 points) | 150 min per week and a 60 min session |
| Discipline | Different training days in 28 days | 16 days |

Every 20 points is a level.

**Missions** reset on Monday. Targets come from the 28 days before that Monday, so they never move mid-week: 8 leg or upper sets when the split is lopsided, about 15% more cardio than your average (20 to 150 min), and 2 to 4 training days.

**Limits.** This is a game score, not a fitness test. Machines and dumbbells are converted with rough factors and marked "approx". Exercises are recognised by name, in English and Spanish, so custom names may not count. Cardio without a duration does not count. Hevy's API has no heart rate, so Stamina measures volume, not VO₂ max.

## Privacy

There is no database. Tokens live in HttpOnly cookies and the client secret stays on the server. Workouts are cached only on the user's device and are erased on disconnect. No analytics.

Meals stay on the phone. AI analysis is optional and only sends the photo and text of that meal, straight to the provider you picked. Hevy data is never sent to an AI.

## Tests

    python3 -m unittest tests/server_test.py
    /System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc public/engine.js public/demo.js tests/engine.test.js
    sh tests/exercises.sh
    sh tests/exercises.sh food
    sh tests/syntax.sh

Code map: `api/index.py` is the backend, `public/engine.js` the scoring, the web screens are `public/core.js` (shared helpers and routes), `home.js`, `train.js`, `quest.js` (missions and messages), `meals.js`, `character.js`, `clips.js` and `app.js` (start and alerts), `public/reel.js` the videos, `public/face.js` the character, `public/library.js` the exercise list and steps (generated by `tools/build_library.py` from `tools/hevy-map.txt` and `tools/steps.json`), `public/exercises.js` the exercise lookup, `public/moves/` the animations (shared with the iOS app), and `public/art.js` the scenery.

## Credits

Exercise animations, muscles and steps: [Open Exercises Dataset](https://github.com/laurentwu/open-exercises-dataset) by Laurent Wu, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The author made the animations with AI. We adjusted brightness and crop in the app and translated the steps into Spanish.

Food values: [FoodData Central](https://fdc.nal.usda.gov), U.S. Department of Agriculture, public domain. `tools/build_foods.py` builds the list.

Muscle map: [react-native-body-highlighter](https://github.com/HichamELBSI/react-native-body-highlighter) by Hicham ELABBASSI, MIT licence (copy in `public/body-license.txt`). `tools/build_body.py` converts it.

## Messages and sounds

Four made-up contacts write to the character: the coach, the Boss (missions), the front desk (absences) and Grandma (food). `public/inbox.js` works every message out from the log, so only what was read and answered is stored, on the phone. Test: `sh tests/exercises.sh inbox`.

The sounds are our own. `tools/build_sounds.py` computes every note and writes them to `ios/Fitmingo/Sounds`.
