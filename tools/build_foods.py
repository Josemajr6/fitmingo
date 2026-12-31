"""Writes public/foods.js from USDA FoodData Central (public domain, CC0).
Usage: python3 -I tools/build_foods.py FOLDER   (FOLDER holds JSON answers of /foods/list, /foods/search or /foods)"""
import json, pathlib, sys
# id, Spanish, English, usual portion in grams
ROWS = '''1750340|Manzana|Apple|180
1105314|Plátano|Banana|120
746771|Naranja|Orange|150
2710832|Mandarina|Mandarin|80
2346409|Fresas|Strawberries|150
2346411|Arándanos|Blueberries|80
2346412|Uvas|Grapes|120
2710831|Kiwi|Kiwi|75
2710833|Mango|Mango|150
2346398|Piña|Pineapple|150
746773|Pera|Pear|170
325430|Melocotón|Peach|150
2710816|Melón|Honeydew melon|200
2710824|Aguacate|Avocado|100
746782|Leche entera|Whole milk|250
746778|Leche semidesnatada|Reduced fat milk (2%)|250
746776|Leche desnatada|Skimmed milk|250
1999630|Bebida de soja|Soy milk|250
2257046|Bebida de avena|Oat milk|250
2259793|Yogur natural|Plain yogurt|125
2647437|Yogur desnatado|Nonfat yogurt|125
330137|Yogur griego 0 %|Greek yogurt, nonfat|170
2259794|Yogur griego|Greek yogurt, whole|170
328841|Queso cottage|Cottage cheese|150
329370|Mozzarella|Mozzarella|30
328637|Queso cheddar|Cheddar cheese|30
2259796|Queso feta|Feta cheese|40
325036|Queso parmesano|Parmesan|15
2647442|Queso fresco|Queso fresco|60
2346396|Copos de avena|Rolled oats|50
2758993|Pan blanco|White bread|60
2758994|Pan integral|Whole wheat bread|60
2758996|Tortilla de trigo|Flour tortilla|50
2758997|Tortilla de maíz|Corn tortilla|30
168878|Arroz blanco cocido|White rice, cooked|180
2512381|Arroz blanco (en seco)|White rice, dry|70
169737|Pasta cocida|Pasta, cooked|200
2758998|Pasta (en seco)|Pasta, dry|80
170440|Patata cocida|Boiled potato|200
170698|Patatas fritas|French fries|120
2346401|Patata (cruda)|Potato, raw|200
2346404|Boniato (crudo)|Sweet potato, raw|200
2644288|Garbanzos de bote|Chickpeas, canned|150
2644285|Alubias negras de bote|Black beans, canned|150
2644283|Lentejas (en seco)|Lentils, dry|70
321358|Hummus|Hummus|50
171534|Pechuga de pollo a la plancha|Grilled chicken breast|150
2646170|Pechuga de pollo (cruda)|Chicken breast, raw|180
2646171|Contramuslo de pollo (crudo)|Chicken thigh, raw|180
2759001|Fiambre de pavo|Sliced turkey|60
332397|Jamón cocido|Sliced ham|60
746785|Carne picada de pavo hecha|Ground turkey, cooked|150
2514743|Carne picada de ternera 90/10 (cruda)|Ground beef 90/10, raw|150
2514744|Carne picada de ternera 80/20 (cruda)|Ground beef 80/20, raw|150
2646172|Entrecot de ternera (crudo)|Ribeye steak, raw|200
2727574|Solomillo bajo de ternera (crudo)|Top sirloin, raw|200
2646169|Solomillo de cerdo (crudo)|Pork tenderloin, raw|180
749420|Beicon|Bacon|20
746781|Chorizo cocinado|Chorizo, cooked|50
2759005|Salami|Salami|30
334194|Atún al natural|Tuna in water|80
2684441|Salmón (crudo)|Salmon, raw|150
2684444|Bacalao (crudo)|Cod, raw|180
2684443|Gambas (crudas)|Shrimp, raw|120
173424|Huevo cocido|Boiled egg|50
173423|Huevo frito|Fried egg|50
748967|Huevo (crudo)|Egg, raw|50
747997|Clara de huevo|Egg white|100
747447|Brócoli|Broccoli|150
1999633|Espinacas|Spinach|60
746769|Lechuga|Lettuce|60
1999634|Tomate|Tomato|120
2346406|Pepino|Cucumber|100
2258590|Pimiento rojo|Red pepper|100
2258586|Zanahoria|Carrot|80
790646|Cebolla|Onion|80
2685568|Calabacín|Zucchini|150
1999629|Champiñones|White mushrooms|100
332791|Aceitunas|Green olives|30
2346393|Almendras|Almonds|25
2346394|Nueces|Walnuts|25
2515374|Anacardos|Cashews|25
2515379|Pistachos|Pistachios|25
2262072|Crema de cacahuete|Peanut butter|20
2710819|Semillas de chía|Chia seeds|15
746784|Azúcar|Sugar|8
747693|Kétchup|Ketchup|15
332282|Salsa de tomate|Tomato pasta sauce|100
746777|Salsa mexicana|Salsa|40
2003597|Zumo de naranja|Orange juice|250
333008|Galletas de avena|Oatmeal cookies|40
'''
found = {}
def walk(x):
    if isinstance(x, list): [walk(i) for i in x]
    elif isinstance(x, dict):
        if 'fdcId' in x and 'foodNutrients' in x: found[x['fdcId']] = x
        walk(x.get('foods', [])); walk(x.get('SurveyFoods', []))
for f in pathlib.Path(sys.argv[1]).glob('*.json'): walk(json.loads(f.read_text()))
extra = pathlib.Path(__file__).with_name('foods_extra.txt'); rows = ROWS + (extra.read_text() if extra.exists() else '')
out, missing = [], []
for line in rows.strip().splitlines():
    i, es, en, g = line.split('|'); f = found.get(int(i))
    if not f: missing.append(line); continue
    n = {}
    for x in f['foodNutrients']:
        k = x.get('number') or x.get('nutrientNumber') or x.get('nutrient', {}).get('number'); v = x.get('amount', x.get('value'))
        if v is not None: n[str(k)] = v
    p, c, t = (max(0, n.get(k, 0)) for k in ('203', '205', '204')); kcal = n.get('208') or n.get('958') or n.get('957') or 4 * p + 4 * c + 9 * t
    out.append([es, en, round(kcal), round(p, 1), round(c, 1), round(t, 1), int(g)])
    if '203' not in n or '204' not in n or abs(kcal - (4 * p + 4 * c + 9 * t)) > max(25, kcal * .3): print('check', en, f['description'], n.get('203'), n.get('205'), n.get('204'), kcal)
# Dishes USDA does not have, worked out from their ingredients.
by = {r[0]: r for r in out}
def ingredient(name):
    if not name.isdigit(): return by[name][2:6]
    n = {str(x.get('number') or x.get('nutrientNumber') or x.get('nutrient', {}).get('number')): x.get('amount', x.get('value')) for x in found[int(name)]['foodNutrients']}
    p, c, t = (n.get(k) or 0 for k in ('203', '205', '204')); return [n.get('208') or n.get('958') or n.get('957') or 4 * p + 4 * c + 9 * t, p, c, t]
for line in pathlib.Path(__file__).with_name('recipes.txt').read_text().splitlines():
    if not line or line[0] == '#': continue
    es, en, g, w, parts = line.split('|'); parts = [x.split(':') for x in parts.split(';')]
    v = [sum(ingredient(k)[c] * float(m) for k, m in parts) / float(w) for c in range(4)]
    row = [es, en, round(v[0])] + [round(x, 1) for x in v[1:]] + [int(g)]; out.append(row); by[es] = row
for at in (0, 1):
    seen = [r[at] for r in out]; print('repeated names:', sorted({x for x in seen if seen.count(x) > 1}))
text = '/* Per 100 g: [Spanish, English, kcal, protein, carbs, fat, usual portion in g]. Source: USDA FoodData Central, public domain; dishes in tools/recipes.txt are worked out from their ingredients. Made by tools/build_foods.py. */\nvar FOODS = [\n' + ',\n'.join(json.dumps(r, ensure_ascii=False) for r in out) + '\n];\n'
(pathlib.Path(__file__).parent.parent / 'public/foods.js').write_text(text); print(len(out), 'foods; missing', missing)
