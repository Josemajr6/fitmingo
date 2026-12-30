#!/usr/bin/env python3
"""Writes the app's own sounds. Every note is computed here, so there is nothing to license.
Run: python3 tools/build_sounds.py"""
import math, os, random, struct, subprocess, tempfile, wave
R = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', 'ios', 'Fitmingo', 'Sounds')
note = lambda n: 440 * 2 ** ((n - 69) / 12)

def mallet(f, d, v=.5):
    """A wooden bar: the fundamental plus two short, slightly sharp overtones."""
    return [v * min(1, i / 60) * (math.sin(2 * math.pi * f * i / R) * math.exp(-i / R * 9) + .45 * math.sin(2 * math.pi * f * 3.93 * i / R) * math.exp(-i / R * 28) + .18 * math.sin(2 * math.pi * f * 9.2 * i / R) * math.exp(-i / R * 60)) for i in range(int(d * R))]
def bass(f, d, v=.5):
    """A round synth bass with a quick drop in pitch."""
    out, ph = [], 0
    for i in range(int(d * R)):
        t = i / R; ph += 2 * math.pi * f * (1 + 1.2 * math.exp(-t * 45)) / R
        out.append(v * min(1, i / 40) * math.exp(-t * 7) * math.tanh(1.8 * math.sin(ph)))
    return out
def brass(f, d, v=.3):
    """Three detuned saws, opened and closed like a filter."""
    out, n = [], int(d * R)
    for i in range(n):
        t = i / R; env = min(1, t / .02) * min(1, (n - i) / (R * .12)); top = int(3 + 7 * min(1, t / .06) * math.exp(-t * 2))
        out.append(v * env * sum(math.sin(2 * math.pi * f * k * c * t) / k for c in (.997, 1, 1.004) for k in range(1, top + 1)) / 3)
    return out
def shaker(d, v=.2, seed=1):
    r, last, out = random.Random(seed), 0, []
    for i in range(int(d * R)):
        x = r.uniform(-1, 1); out.append(v * (x - last) * .5 * min(1, i / 30) * math.exp(-i / R * 55)); last = x
    return out
def mix(*parts):
    """(start in seconds, samples) pairs."""
    n = max(int(s * R) + len(p) for s, p in parts); out = [0.0] * n
    for s, p in parts:
        k = int(s * R)
        for i, x in enumerate(p): out[k + i] += x
    return out

SOUNDS = {
    # a message arrives: three bars going up, then one back down
    'message': mix((0, mallet(note(79), .5)), (.085, mallet(note(84), .5)), (.17, mallet(note(91), .7)), (.30, mallet(note(88), .8, .35)), (0, shaker(.1, .12))),
    # our answer leaves
    'reply': mix((0, mallet(note(84), .25, .3)), (.06, mallet(note(88), .35, .3))),
    # a set is ticked
    'tick': mix((0, bass(note(45), .25, .55)), (0, shaker(.09, .3)), (.05, mallet(note(81), .4, .4))),
    # rest is over: two calls
    'rest': mix(*[(o + s, mallet(note(n), .5, .5)) for o in (0, .42) for s, n in ((0, 76), (.1, 76), (.2, 83))], (0, bass(note(40), .4, .4)), (.42, bass(note(40), .4, .4))),
    # a mission is done
    'mission': mix((0, bass(note(41), .5, .5)), (0, brass(note(65), .16)), (0, brass(note(69), .16)), (.2, brass(note(67), .16)), (.2, brass(note(71), .16)), (.4, brass(note(72), .75)), (.4, brass(note(76), .75)), (.4, brass(note(79), .75, .25)), (.4, bass(note(36), .8, .6)), (.4, mallet(note(96), .9, .25))),
    # a workout is saved: longer, it lands on a sixth chord
    'finish': mix((0, bass(note(38), .4, .6)), (.25, bass(note(38), .3, .45)), (.5, bass(note(43), .9, .6)), *[(0, brass(note(n), .22, .22)) for n in (62, 66, 69)], *[(.25, brass(note(n), .2, .22)) for n in (64, 67, 71)], *[(.5, brass(note(n), 1.2, .2)) for n in (67, 71, 74, 76)], *[(.5 + i * .07, mallet(note(n), .8, .25)) for i, n in enumerate((79, 83, 86, 88, 91))]),
    # changing screen: hardly there
    'tab': mix((0, mallet(note(72), .12, .16)), (0, shaker(.04, .08))),
}
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for name, x in SOUNDS.items():
        top = max(map(abs, x)); g = min(1, .82 / top); n = len(x); fade = int(.03 * R)
        x = [v * g * min(1, (n - i) / fade) for i, v in enumerate(x)]
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            with wave.open(f.name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes(b''.join(struct.pack('<h', int(v * 32767)) for v in x))
            subprocess.run(['afconvert', '-f', 'caff', '-d', 'ima4', f.name, os.path.join(OUT, name + '.caf')], check=True)
        print(f'{name}: {n / R:.2f} s, peak {top * g:.2f}')
