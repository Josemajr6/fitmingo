"""Builds public/body.json from react-native-body-highlighter (MIT). Usage: python3 -I tools/build_body.py FOLDER"""
import json, re, sys
from pathlib import Path
src, out = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "ios/Fitmingo"
KEY = {"chest": "chest", "obliques": "abdominals", "abs": "abdominals", "biceps": "biceps", "triceps": "triceps", "neck": "neck", "trapezius": "traps", "deltoids": "shoulders",
       "adductors": "adductors", "quadriceps": "quadriceps", "calves": "calves", "forearm": "forearms", "lower-back": "lower_back", "hamstring": "hamstrings"}
res = {}
for sex, name, wrap in (("m", "body", "Male"), ("f", "bodyFemale", "Female")):
    w = (src / f"components/Svg{wrap}Wrapper.tsx").read_text()
    for side in ("front", "back"):
        t = (src / f"assets/{name}{side.title()}.ts").read_text()
        outline = re.search(r'side === "%s" && \(\s*<Path.*?\sd="([^"]+)"' % side, w, re.S)[1]
        parts = []
        for m in re.finditer(r'slug: "([^"]+)"(.*?)(?=slug:|\Z)', t, re.S):
            for group in re.findall(r"(?:left|right|common): \[(.*?)\]", m[2], re.S):
                paths = re.findall(r'"([Mm][^"]+)"', group)
                for i, p in enumerate(paths):
                    k = KEY.get(m[1], "")
                    if m[1] == "upper-back": k = "lats" if len(p) == max(map(len, paths)) else "upper_back"
                    if m[1] == "gluteal": k = "glutes" if len(p) == max(map(len, paths)) else "glutes abductors"
                    parts.append([k, p])
                    if m[1] in ("upper-back", "gluteal"): print(sex, m[1], i, k, len(p), p[:40])
        res.setdefault(sex, {})[side] = {"outline": outline, "parts": parts}
for v in (v for s in res.values() for v in s.values()):  # our parser has no exponents
    fix = lambda p: re.sub(r"-?[\d.]+e-?\d+", lambda m: f"{float(m[0]):.5f}", p)
    v["outline"] = fix(v["outline"]); v["parts"] = [[k, fix(p)] for k, p in v["parts"]]
(out / "body.json").write_text(json.dumps(res, separators=(",", ":")))
(out / "body-license.txt").write_text((src / "LICENSE").read_text())
bad = [x for x in re.findall(r"[A-Za-z]", "".join(p for s in res.values() for v in s.values() for p in [v["outline"]] + [q[1] for q in v["parts"]])) if x not in "MmLlHhVvCcSsQqAaZz"]
print("raros:", set(bad), (out / "body.json").stat().st_size)
