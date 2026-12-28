// Every tune in the game. All of them were written for PETopia.
// How to read one: each number is a note, counting up the scale from 0 (7 is the same note as 0, one octave higher).
// "4:2" holds it for 2 beats, "-" is a rest, and "|" ends a bar. `low` is the bass note under each bar.
// A tune has two parts, played in the order of `form`.
// sound: box (music box), wood (marimba), flute, pluck (strings) or bell. beat: seconds, so smaller is faster.
// chords: soft notes inside each bar, as [beat, steps above the bass note]. key: moves the tune up or down.
const OOMPAH = [[1, 2], [2, 4]];                      // for tunes with 3 beats in a bar
const STEPS = [[1, 2], [2, 4], [3, 2]];
const BOUNCE = [[1, 2], [1, 4], [3, 2], [3, 4]];

const read = (text) => text.split('|').flatMap((bar) => bar.trim().split(/\s+/).map((n) => {
  const [step, beats = 1] = n.split(':');
  return [step === '-' ? null : Number(step), Number(beats)];
}));
const low = (text) => text.trim().split(/\s+/).map(Number);

function tune({ a, b, lowA, lowB, form = 'AABA', beat, sound = 'box', bar = 4, key = 0, vol = 0.06, chords = [] }) {
  const part = { A: [read(a), low(lowA)], B: [read(b), low(lowB)] };
  return { beat, sound, bar, key, vol, chords, notes: [...form].flatMap((p) => part[p][0]), bass: [...form].flatMap((p) => part[p][1]) };
}

export const TUNES = {
  // ---------- daytime ----------
  sunny: tune({
    beat: 0.34,
    a: '0 2 4:2 | 5 4 2:2 | 1 2 3:2 | 2 1 0:2 | 4 5 7:2 | 5 4 2:2 | 1 3 2 1 | 0:3 -', lowA: '0 5 4 0 0 5 4 0',
    b: '3:2 5 3 | 2:2 4 2 | 1 2 3 1 | 2:3 - | 3:2 5 7 | 4:2 7 4 | 5 4 3 1 | 4:3 -', lowB: '3 0 1 5 3 0 1 4',
  }),
  skipping: tune({
    beat: 0.3, sound: 'wood', key: 2, chords: BOUNCE,
    a: '4 2 4 5 | 4:2 1:2 | 5 4 2 0 | 3:2 - 3 | 4 2 4 7 | 6 4 1:2 | 3 2 1 -1 | 0:3 -', lowA: '0 4 5 3 0 4 4 0',
    b: '7 7 6 5 | 4:2 2:2 | 5 5 4 3 | 2:3 - | 3 3 2 1 | 4 5 6:2 | 7 6 5 3 | 4:2 1:2', lowB: '5 0 3 0 1 4 3 4',
  }),
  waltz: tune({
    beat: 0.38, bar: 3, key: -2, chords: OOMPAH, form: 'ABA',
    a: '4:2 5 | 4:2 2 | 3:2 4 | 3:3 | 2:2 3 | 2:2 0 | 1:2 2 | 1:3 | 4:2 5 | 4:2 7 | 5:2 7 | 5:3 | 4 5 4 | 3:2 1 | 0:3 | -:3', lowA: '0 0 3 1 5 5 4 4 0 0 3 3 0 4 0 0',
    b: '7:2 6 | 5:3 | 6:2 5 | 4:3 | 5:2 4 | 3:3 | 4 3 2 | 1:3', lowB: '5 3 4 0 3 1 0 4',
  }),
  pawsteps: tune({
    beat: 0.32, sound: 'pluck', chords: STEPS,
    a: '0 0 2 4 | 5:2 4:2 | 2 4 2 1 | -3:2 1:2 | 2 2 4 5 | 7:2 5:2 | 4 2 1 2 | 0:3 -', lowA: '0 5 0 4 0 3 4 0',
    b: '5 5 7 5 | 4:2 2:2 | 5 5 7 8 | 9:3 - | 7 7 5 4 | 5 4 2:2 | 1 1 2 4 | 1:3 -', lowB: '3 0 3 0 0 5 4 4',
  }),
  picnic: tune({
    beat: 0.42, sound: 'flute', key: -3, chords: STEPS,
    a: '2:1.5 3:0.5 4:2 | 5 4 2:2 | 1:1.5 2:0.5 3:2 | 4 3 1:2 | 2:1.5 3:0.5 4 7 | 5 7 5:2 | 4 2 3 1 | 0:3 -', lowA: '0 5 1 4 0 3 4 0',
    b: '5:2 4 3 | 4:2 2:2 | 3:2 2 1 | 2:3 - | 5:2 6 7 | 8:2 4:2 | 7 6 5 3 | 4:3 -', lowB: '3 0 1 5 3 4 3 4',
  }),
  hopscotch: tune({
    beat: 0.33, sound: 'wood', key: 5, vol: 0.055, chords: BOUNCE,
    a: '0:0.5 1:0.5 2 4 2 | 3:0.5 4:0.5 5 3:2 | 2:0.5 3:0.5 4 2 0 | 1 -1 1:2 | 0:0.5 1:0.5 2 4 7 | 5:0.5 6:0.5 7 5:2 | 4:0.5 5:0.5 4 3 1 | 0 2 0 -', lowA: '0 3 0 4 0 3 4 0',
    b: '7 5 7 5 | 4:0.5 5:0.5 4 2:2 | 5 3 5 3 | 2:0.5 3:0.5 2 0:2 | 1 3 5 3 | 2 4 7:2 | 6:0.5 5:0.5 4 3 1 | 4:2 -3:2', lowB: '3 0 3 5 1 0 4 4',
  }),

  // ---------- the pond and the farm ----------
  ripples: tune({
    beat: 0.42, bar: 3, sound: 'bell', key: -2, form: 'ABA',
    a: '0 2 4 | 7:3 | 5 3 5 | 4:3 | 2 4 6 | 5:3 | 3 1 3 | 2:3 | 0 2 4 | 7:2 8 | 9 7 5 | 7:3 | 5 4 3 | 1 2 -1 | 0:3 | -:3', lowA: '0 0 3 0 2 5 1 0 0 0 5 3 3 4 0 0',
    b: '5 7 9 | 8:3 | 4 6 8 | 7:3 | 3 5 7 | 6:2 5 | 4 3 1 | 4:3', lowB: '5 4 4 0 3 2 4 4',
  }),
  hoedown: tune({
    beat: 0.27, sound: 'pluck', key: -5, chords: BOUNCE, form: 'AABBA',
    a: '0 2 4 2 | 5 4 2:2 | 0 2 4 2 | 1:2 -3:2 | 0 2 4 2 | 5 7 5:2 | 4 3 2 1 | 0:2 0 -', lowA: '0 5 0 4 0 3 4 0',
    b: '7 7 5 4 | 5 4 2:2 | 4 4 2 0 | 1 2 1:2 | 7 7 5 4 | 5 4 2:2 | 1 2 3 1 | 0:2 0 -', lowB: '0 5 0 4 0 5 4 0',
  }),

  // ---------- the magic forest ----------
  forest: tune({
    beat: 0.46,
    a: '4 6 8:2 | 7 5 4:2 | 2 4 5:2 | 4 1 2:2 | -:2 2 4 | 7:2 6 4 | 5:2 1 2 | 0:3 -', lowA: '0 5 3 0 0 3 1 0',
    b: '0:2 2 4 | 6:2 4:2 | 4:2 3 1 | 2:3 - | 5:2 7 8 | 7:2 4:2 | 5 4 2 1 | 4:3 -', lowB: '0 4 4 2 3 0 5 4',
  }),
  fireflies: tune({
    beat: 0.5, sound: 'bell', chords: STEPS, vol: 0.055,
    a: '5:2 4 5 | 7:3 - | 4:2 2 4 | 5:3 - | 2:2 1 2 | 4:2 2:2 | 1:2 2 1 | 0:2 -2:2', lowA: '5 0 0 3 5 0 1 5',
    b: '9:2 7:2 | 8 7 5:2 | 7:2 4:2 | 5:3 - | 3:2 5:2 | 4 2 4:2 | 1:2 3:2 | 2:3 -', lowB: '5 1 0 3 3 0 1 2',
  }),
  mushrooms: tune({
    beat: 0.34, sound: 'wood', key: -3, chords: [[1, 4], [3, 4]],
    a: '3 - 5 - | 4 5 4:2 | 3 - 6 - | 5:3 - | 1 - 3 - | 2 3 2:2 | 1 2 -1:2 | 0:3 -', lowA: '3 0 4 3 1 5 4 0',
    b: '7 - 5 - | 6 5 4:2 | 5 - 3 - | 4:3 - | 3 - 1 - | 2 1 0:2 | 1 3 5 3 | 4:3 -', lowB: '3 4 3 0 1 5 1 4',
  }),

  // ---------- bedtime ----------
  lullaby: tune({
    beat: 0.62, vol: 0.075,
    a: '4:1.5 2:0.5 0:2 | 2 3 1:2 | 3:1.5 1:0.5 -1:2 | 1 2 0:2', lowA: '0 4 4 0',
    b: '5:1.5 4:0.5 3:2 | 4 3 2:2 | 3:1.5 2:0.5 1:2 | 4:3 -', lowB: '3 0 1 4',
  }),
  starlight: tune({
    beat: 0.66, vol: 0.07, sound: 'bell', key: -4,
    a: '7:2 6 4 | 5:3 - | 4:2 3 2 | 1:3 - | 2:2 3 4 | 5:2 5 4 | 3 2 1 2 | 0:3 -', lowA: '0 3 0 4 0 3 4 0',
    b: '5:2 7 5 | 4:3 - | 5:2 4 3 | 2:3 - | 3:2 4 5 | 4:2 2:2 | 1 2 3 1 | 4:3 -', lowB: '3 0 3 5 3 0 1 4', form: 'ABA',
  }),
  cradle: tune({
    beat: 0.6, bar: 3, vol: 0.07, sound: 'flute', key: -5,
    a: '2:2 4 | 2:2 0 | 1:2 3 | 2:3 | 5:2 4 | 3:2 2 | 1 2 -1 | 0:3', lowA: '0 5 4 0 3 1 4 0',
    b: '5:2 7 | 4:2 2 | 5:2 4 | 3:3 | 4:2 2 | 3:2 1 | 2 1 0 | 1:3', lowB: '3 0 3 1 0 1 5 4',
  }),
};

// What plays where.
export const PLAYLISTS = {
  room: ['sunny', 'skipping', 'waltz', 'pawsteps', 'picnic', 'hopscotch'],
  garden: ['picnic', 'hopscotch', 'sunny', 'waltz', 'skipping'],
  pond: ['ripples', 'waltz', 'picnic', 'pawsteps'],
  farm: ['hoedown', 'skipping', 'hopscotch', 'pawsteps'],
  forest: ['forest', 'fireflies', 'mushrooms'],
  night: ['lullaby', 'starlight', 'cradle'],
};
