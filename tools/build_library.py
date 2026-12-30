"""Builds public/library.js from hevy-map.txt (Hevy title | animation | Spanish name) and steps.json.
A ~ before the animation means it shows a similar movement, not that exact exercise. - means no animation."""
import json, pathlib, re
here = pathlib.Path(__file__).parent; data = json.loads((here / 'steps.json').read_text())
KEY = {'quads': 'quadriceps', 'abs': 'abdominals', 'obliques': 'abdominals', 'upper-back': 'upper_back', 'lower-back': 'lower_back', 'front-delts': 'shoulders', 'side-delts': 'shoulders', 'rear-delts': 'shoulders', 'rotator-cuff': 'shoulders', 'serratus': None, 'hip-flexors': None}
CARDIO = {'Aerobics', 'Air Bike', 'Boxing', 'Climbing', 'Cycling', 'Elliptical Trainer', 'HIIT', 'Hiking', 'Jump Rope', 'Pilates', 'Rowing Machine', 'Running', 'Skating', 'Skiing', 'Snowboarding', 'Spinning', 'Sprints', 'Stair Machine (Floors)', 'Stair Machine (Steps)', 'Swimming', 'Treadmill', 'Walking', 'Battle Ropes', 'High Knees', 'High Knee Skips', 'Jumping Jack'}
MAIN = {'Chest Fly (Band)': 'chest', 'Frog Jumps': 'quadriceps', 'Front Raise (Suspension)': 'shoulders', 'Hammer Curl (Band)': 'biceps', 'Jump Shrug': 'traps', 'Kettlebell Around the World': 'abdominals', 'Kettlebell Curl': 'biceps', 'Leg Press Horizontal (Machine)': 'quadriceps', 'Overhead Dumbbell Lunge': 'quadriceps', 'Overhead Plate Raise': 'shoulders', 'Plate Curl': 'biceps', 'Plate Press': 'chest', 'Press Under': 'shoulders', 'Seated Chest Flys (Cable)': 'chest', 'Single Arm Cable Crossover': 'chest', 'Single Leg Standing Calf Raise (Barbell)': 'calves', 'Squat (Suspension)': 'quadriceps', 'Sumo Squat (Kettlebell)': 'quadriceps', 'Warm Up': 'full_body', 'Yoga': 'full_body', 'Stretching': 'full_body', 'Burpee': 'full_body', 'Burpee Over the Bar': 'full_body', 'Farmers Walk': 'forearms', 'Deadlift (Barbell)': 'glutes'}
TIME = {'Yoga', 'Pilates', 'Warm Up', 'Stretching', 'HIIT', 'Aerobics', 'Climbing', 'Boxing', 'Battle Ropes', 'Jump Rope'}
uniq = lambda xs: list(dict.fromkeys(x for x in xs if x))
rows, moves = [], {}
for line in (here / 'hevy-map.txt').read_text().splitlines():
    en, id, es = line.split('|'); near = id.startswith('~'); id = id.lstrip('~'); m = data.get(id)
    first = uniq(KEY.get(x, x) for x in m['primary']) if m else []; rest = [x for x in uniq(KEY.get(x, x) for x in m['secondary']) if x not in first] if m else []
    main = 'cardio' if en in CARDIO else MAIN.get(en) or (first[0] if first else 'other')
    if main not in first: first = [main] if en in MAIN else first
    rest = [x for x in rest if x not in first]
    w = m['metrics'] if m else ['weight', 'reps']; kind = 'time' if en in TIME else 'cardio' if en in CARDIO or 'distance' in w and en not in ('Farmers Walk',) and 'weight' not in w else 'time' if w == ['duration'] else 'reps' if w == ['reps'] else 'weight'
    rows.append([en, es, '' if id == '-' else id, int(near), main, kind, first, rest])
    if m: moves[id] = [m['es'], m['en']]
j = lambda x: json.dumps(x, ensure_ascii=False, separators=(',', ':'))
out = '/* Made by tools/build_library.py. Steps and muscles: Open Exercises Dataset by Laurent Wu, CC BY 4.0, translated to Spanish by us.\n   Row: Hevy title, Spanish name, animation, 1 when it shows a similar movement, main muscle, how it is logged, muscles, helping muscles. */\n'
out += 'window.Library = { rows: [\n' + ',\n'.join(map(j, rows)) + '\n], steps: {\n' + ',\n'.join(j(k) + ':' + j(v) for k, v in sorted(moves.items())) + '\n} };\n'
(here.parent / 'public/library.js').write_text(out); print(len(rows), 'exercises,', len(moves), 'animations')
