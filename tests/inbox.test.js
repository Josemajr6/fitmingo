/* Messages and moods. */
let bad = 0; const ok = (n, c, x) => { print((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' ' + JSON.stringify(x))); if (!c) bad++; };
const H = 36e5, now = new Date(2026, 11, 30, 18, 0).getTime(), set = (n, r) => Array.from({ length: n }, () => ({ type: 'normal', weight_kg: 60, reps: r || 8 }));
const w = (h, title, n, id) => ({ id: id || 'w' + h, title: title === 'Squat (Barbell)' ? 'Pierna. ' : 'Torso', start_time: new Date(now - (h + 1) * H).toISOString(), end_time: new Date(now - h * H).toISOString(), exercises: [{ title, exercise_template_id: 'x', sets: set(n) }] });
let said = ''; const load = l => { said = ''; const D = Date.now; Date.now = () => now; Bridge.load(JSON.stringify(l), JSON.stringify({ bw: 80, scale: 1, unit: 'kg', name: '', face: {} })); Date.now = D; };
const box = (meal, t, hungry = true, mis = true) => JSON.parse(Bridge.inbox(t || now, meal || 0, hungry, mis, (said = Bridge.tell(said, t || now, '')))), moods = (hu, meal, sex, t) => JSON.parse(Bridge.moods(t || now, hu, meal, sex || 'm')).map(m => m.key);
const log = [w(26, 'Bench Press (Barbell)', 20), w(50, 'Bench Press (Barbell)', 20), w(98, 'Bench Press (Barbell)', 20), ...[8, 10, 12, 15, 17, 19].map(d => w(d * 24, 'Bench Press (Barbell)', 20))];
for (const l of [0, 1]) {
  Lang.cur = l; load(log); const b = box(now - 7 * H); print(b.map(m => `${new Date(m.t).toString().slice(0, 21)} ${m.from}: ${m.text}`).join('\n'));
  ok('no gaps in the text', b.every(m => m.text && !/[{}|]|undefined|NaN|i_|n_h/.test(m.text)), b);
  ok('unique ids, in order, none from the future', new Set(b.map(m => m.id)).size === b.length && b.every((m, i) => m.t <= now && (!i || b[i - 1].t <= m.t)));
  ok('each answer has a comeback', b.every(m => m.replies.length === m.retorts.length));
  ok('all four write', new Set(b.map(m => m.from)).size >= 3 && b.some(m => m.from === 'boss') && b.some(m => m.from === 'gran'), b.map(m => m.from));
  const c = box(now - 7 * H, now + 2 * H), same = c.filter(m => b.some(x => x.id === m.id && x.text === m.text && x.t === m.t)).length; ok('nothing already sent changes two hours later', same === b.length, [same, b.length]);
  ok('people have names', JSON.parse(Bridge.people()).every(p => p.name && !p.name.startsWith('c_') && !p.about.startsWith('ab_')));
}
Lang.cur = 0;
ok('leg job done writes once', (load([w(2, 'Squat (Barbell)', 9), ...log]), box().filter(m => /^d.*legs$/.test(m.id)).length === 1), box().map(m => m.id));
ok('pumped, then sore legs', moods(0, 0).includes('md_pump') && moods(0, 0, 'm', now + 30 * H).includes('md_legs'), moods(0, 0));
ok('hunger comes first', moods(2, now - 30 * H)[0] === 'hungry2' && moods(0, now - H).includes('md_fed'));
ok('two moods at most', moods(1, now - 7 * H, 'f', new Date(2026, 11, 31, 2).getTime()).length === 2);
ok('no missions or hunger when turned off', box(0, now, false, false).every(m => m.from !== 'gran' && m.from !== 'boss'));
load([w(-.01, 'Bench Press (Barbell)', 9, 'new'), ...log]); ok('a workout saved this minute gets its message', box().some(m => m.id === 'w' + Math.floor((now - .99 * H) / 6e4) && m.t <= now) && moods(0, 0).includes('md_pump'), box().map(m => m.id));
load([w(24 * 11, 'Bench Press (Barbell)', 20), w(24 * 13, 'Bench Press (Barbell)', 20)]); ok('the desk notices', box().filter(m => m.from === 'desk' && m.id[0] === 's').length === 1, box().map(m => m.id));
/* Somebody with a long history who has just started with the app: one hello today, the rest little by little. */
{ Lang.cur = 0; load(log); const J0 = new Date(2026, 11, 28, 17, 0).getTime(), D = 24 * H; let st = '', most = 0; const day = (n, h) => { const t = new Date(2026, 11, 28 + n, h).getTime(); st = Bridge.tell(st, t, '', J0); return JSON.parse(Bridge.inbox(t, 0, true, true, st, J0)); };
  const first = day(0, 18); ok('first day: only hello', first.length === 1 && first[0].id === 'h0', first.map(m => m.id)); const who = [0, 1, 2, 3].map(n => new Set(day(n, 20).map(m => m.from)).size); print('people per day: ' + who.join(', ')); ok('one more person a day at most', who.every((n, i) => !i || n - who[i - 1] <= 1) && who[3] > 1, who); ok('nothing from before they joined', day(4, 20).every(m => m.t >= J0));
  load([]); st = ''; ok('never trained: only hello', day(0, 18).length === 1 && day(2, 20).length === 1, day(2, 20)); Lang.cur = 0; load(log);
  st = ''; ok('meals off: grandma never writes', JSON.parse(Bridge.inbox(J0 + 5 * D, 0, false, true, '', J0)).every(m => m.from !== 'gran')); ok('hello does not ring', !Bridge.rings('h0', false)); }
load([]); ok('empty log, empty inbox', box().length === 0 && moods(0, 0).length === 0, box());
print(bad ? bad + ' FAILED' : 'ALL PASSED');
