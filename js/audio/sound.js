// All sounds are made in code (no audio files): pet voices, effects, a soft music box and a lullaby.
// The one exception is the spoken words, which voice.js hands over as recordings.
// Tablets only allow sound after the first tap, so start() is called by the Play button.
import { TUNES, PLAYLISTS } from '../../data/tunes.js';

let ac = null;
let out = null;
let musicGain = null;
let comp = null;
let noiseBuf = null;
const on = { sound: true, music: true };

export function start() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    comp = ac.createDynamicsCompressor();
    comp.connect(ac.destination);
    out = ac.createGain();
    out.gain.value = 0.8;
    out.connect(comp);
    musicGain = ac.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(comp);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(music, 120);
  }
  resume();
}

export function resume() {
  if (ac && ac.state !== 'running') ac.resume().catch(() => {});
}
export function pause() {
  if (ac && ac.state === 'running') ac.suspend().catch(() => {});
}

export function setSound(v) { on.sound = v; }
export function setMusic(v) { on.music = v; }

// One note: glides through freqs over dur seconds.
function tone(freqs, dur, { type = 'sine', vol = 0.2, at = 0, attack = 0.008, filter = 0, q = 1, to = out } = {}) {
  const t = ac.currentTime + at;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  const list = [].concat(freqs);
  o.frequency.setValueAtTime(list[0], t);
  list.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + (dur * (i + 1)) / (list.length - 1)));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (filter) {
    const f = ac.createBiquadFilter();
    f.type = q > 1 ? 'bandpass' : 'lowpass';
    f.frequency.value = filter;
    f.Q.value = q;
    o.connect(f);
    node = f;
  }
  node.connect(g).connect(to);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function noise(dur, { vol = 0.12, at = 0, from = 1200, to = from, q = 1 } = {}) {
  const t = ac.currentTime + at;
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.05);
}

const SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
const r = (a, b) => a + Math.random() * (b - a);

const SOUNDS = {
  tap: () => tone([520, 720], 0.09, { vol: 0.13 }),
  pop: () => tone([r(500, 700), r(1100, 1500)], 0.08, { vol: 0.18 }),
  coin: () => { tone(1318, 0.09, { type: 'triangle', vol: 0.14 }); tone(1760, 0.2, { type: 'triangle', vol: 0.14, at: 0.06 }); },
  buy: () => [0, 2, 4, 7].forEach((n, i) => tone(SCALE[n], 0.35, { type: 'triangle', vol: 0.16, at: i * 0.09 })),
  heart: () => [4, 6, 7].forEach((n, i) => tone(SCALE[n], 0.5, { vol: 0.14, at: i * 0.12 })),
  fanfare: () => [0, 2, 4, 7, 4, 7].forEach((n, i) => tone([SCALE[n]], 0.4, { type: 'triangle', vol: 0.16, at: i * 0.13 })),
  no: () => tone([330, 262], 0.22, { vol: 0.12 }),
  munch: () => { for (let i = 0; i < 4; i++) noise(0.09, { vol: 0.22, at: i * 0.2, from: 900, to: 400, q: 2 }); },
  lap: () => tone([420, 900], 0.06, { vol: 0.07 }),
  splash: () => noise(0.5, { vol: 0.28, from: 1800, to: 500 }),
  scrub: () => noise(0.12, { vol: 0.09, from: r(2200, 3200), to: 2600, q: 2 }),
  shower: () => noise(2, { vol: 0.12, from: 4200, to: 3600, q: 0.6 }),
  shake: () => { for (let i = 0; i < 7; i++) noise(0.06, { vol: 0.12, at: i * 0.075, from: 1600, to: 900, q: 2 }); },
  boing: () => tone([170, 420, 240], 0.32, { type: 'triangle', vol: 0.24 }),
  hop: () => tone([280, 480], 0.1, { vol: 0.09 }),
  bonk: () => tone([240, 150], 0.1, { type: 'triangle', vol: 0.2 }),
  rustle: () => noise(0.35, { vol: 0.12, from: 3800, to: 2600, q: 0.8 }),
  click: () => tone([900, 500], 0.04, { type: 'square', vol: 0.05 }),
  sparkle: () => { for (let i = 0; i < 5; i++) tone(r(1500, 3000), 0.22, { vol: 0.05, at: i * 0.06 }); },
  bird: () => { for (let i = 0; i < 3; i++) tone([2400, 3300, 2700], 0.11, { vol: 0.06, at: i * 0.17 }); },
  purr: () => tone([62, 70, 62], 0.5, { type: 'sawtooth', vol: 0.12, filter: 320, attack: 0.1 }),
  yawn: () => tone([300, 560, 260], 0.95, { type: 'triangle', vol: 0.13, attack: 0.25 }),
  bubble: () => tone([300, r(700, 1000)], 0.12, { vol: 0.06 }),
  woof: () => [0, 0.2].forEach((at) => { tone([430, 560, 260], 0.13, { type: 'sawtooth', vol: 0.3, filter: 900, at }); noise(0.07, { vol: 0.08, at, from: 900, to: 500 }); }),
  mew: () => tone([620, 900, 820, 520], 0.5, { type: 'sawtooth', vol: 0.34, filter: 1500, q: 2.2, attack: 0.06 }),
  yip: () => [0, 0.17].forEach((at) => tone([760, 1350, 900], 0.12, { type: 'triangle', vol: 0.2, at })),
  roar: () => { tone([170, 330, 290, 150], 0.6, { type: 'sawtooth', vol: 0.3, filter: 780, attack: 0.09 }); noise(0.5, { vol: 0.07, from: 520, to: 260, q: 1.2 }); },
  hum: () => tone([240, 330, 300, 250], 0.45, { type: 'triangle', vol: 0.26, attack: 0.06 }),
  pour: () => noise(1.3, { vol: 0.13, from: 2600, to: 3400, q: 1.4 }),
  dig: () => { for (let i = 0; i < 4; i++) noise(0.1, { vol: 0.16, at: i * 0.18, from: 700, to: 300, q: 1.5 }); },
  grow: () => [0, 2, 4].forEach((n, i) => tone([SCALE[n] * 0.8, SCALE[n]], 0.25, { vol: 0.12, at: i * 0.1 })),
  whee: () => tone([420, 1050, 620], 0.7, { vol: 0.12, attack: 0.05 }),
  shutter: () => { noise(0.05, { vol: 0.3, from: 3000, to: 2000 }); noise(0.07, { vol: 0.25, at: 0.11, from: 2200, to: 1200 }); },
  cheer: () => { for (let i = 0; i < 26; i++) noise(0.05, { vol: 0.1, at: r(0, 1.4), from: r(1200, 2600), to: 1500, q: 2 }); [0, 4, 7].forEach((n, i) => tone(SCALE[n], 0.6, { type: 'triangle', vol: 0.13, at: 0.1 + i * 0.12 })); },
  quack: () => [0, 0.19].forEach((at) => tone([520, 640, 420], 0.14, { type: 'sawtooth', vol: 0.2, filter: 1250, q: 3, at })),
  cheep: () => [0, 0.12].forEach((at) => tone([2100, 2900, 2300], 0.08, { vol: 0.09, at })),
  ribbit: () => [0, 0.16].forEach((at, i) => tone([150 + i * 50, 230 + i * 70], 0.12, { type: 'square', vol: 0.13, filter: 800, at })),
  cluck: () => [0, 0.13, 0.26, 0.4].forEach((at, i) => tone(i === 3 ? [620, 980, 700] : [520, 420], i === 3 ? 0.22 : 0.07, { type: 'triangle', vol: 0.17, at })),
  baa: () => { for (let i = 0; i < 6; i++) tone([460 - i * 12, 430 - i * 12], 0.09, { type: 'sawtooth', vol: 0.2, filter: 1100, q: 1.6, at: i * 0.085 }); },
  moo: () => tone([150, 185, 175, 128], 1, { type: 'sawtooth', vol: 0.3, filter: 520, attack: 0.12 }),
  chug: () => { noise(0.09, { vol: 0.14, from: 260, to: 160, q: 1.2 }); tone([95, 70], 0.09, { type: 'triangle', vol: 0.16 }); },
  honk: () => [0, 0.2].forEach((at) => tone([392, 392], 0.15, { type: 'square', vol: 0.08, filter: 1400, at })),
  squelch: () => { noise(0.22, { vol: 0.24, from: 500, to: 180, q: 3 }); tone([180, 320, 140], 0.2, { vol: 0.1 }); },
  heartbeat: () => [0, 0.19].forEach((at, i) => tone([72 - i * 10, 48], 0.16, { vol: 0.5 - i * 0.12, at })),
  squeak: () => [0, 0.15].forEach((at) => tone([1150, 1700, 1250], 0.1, { vol: 0.12, at })),
};

export function play(name) {
  if (!ac || !on.sound || ac.state !== 'running') return;
  SOUNDS[name]?.();
}

export function note(i) {
  if (!ac || !on.sound || ac.state !== 'running') return;
  tone(SCALE[i % 8], 0.6, { type: 'triangle', vol: 0.2 });
  tone(SCALE[i % 8] * 2, 0.3, { vol: 0.05 });
}

// ---------- spoken words ----------
let voices = [];
let quietAt = 0; // when the last word will have been said

export const talking = () => !!ac && ac.currentTime < quietAt;

// Turns one recording into something that can be played. (Older tablets need the long form.)
export const decode = (bytes) => new Promise((ok, no) => { if (ac) ac.decodeAudioData(bytes, ok, no); else no(); });

// Plays recordings one after another. False if sound can't play yet.
export function talk(clips) {
  if (!ac) return false;
  resume();
  hush();
  let at = ac.currentTime + 0.02;
  voices = clips.map((buffer) => {
    const s = ac.createBufferSource();
    s.buffer = buffer;
    s.connect(comp);
    s.start(at);
    at += buffer.duration;
    return s;
  });
  quietAt = at;
  return true;
}

export function hush() {
  for (const s of voices) s.stop();
  voices = [];
  quietAt = 0;
}

// ---------- music ----------
// The tunes are in data/tunes.js. Each place has its own list, played in a new order every time round.
const freq = (step, key = 0) => {
  const n = ((step % 7) + 7) % 7;
  return [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88][n] * Math.pow(2, Math.floor(step / 7) + 1 + key / 12);
};
const GAP = 2.2; // quiet seconds between two tunes

// How each instrument plays one note: f = pitch, sec = how long the note lasts in the tune.
const PLAY = {
  box: (f, sec, vol, o) => { tone(f, 1.1, { ...o, type: 'triangle', vol }); tone(f * 2, 0.5, { ...o, vol: vol * 0.35 }); },
  wood: (f, sec, vol, o) => { tone(f, 0.42, { ...o, vol: vol * 1.5, attack: 0.004 }); tone(f * 4, 0.09, { ...o, vol: vol * 0.3, attack: 0.002 }); },
  flute: (f, sec, vol, o) => { tone(f, sec * 1.1 + 0.12, { ...o, vol: vol * 1.15, attack: 0.06 }); tone(f * 2, sec + 0.1, { ...o, vol: vol * 0.16, attack: 0.09 }); },
  pluck: (f, sec, vol, o) => { tone(f, 0.55, { ...o, type: 'triangle', vol: vol * 1.2, attack: 0.003 }); tone(f * 3, 0.12, { ...o, vol: vol * 0.16, attack: 0.002 }); },
  bell: (f, sec, vol, o) => { tone(f, 1.7, { ...o, vol: vol * 1.1, attack: 0.012 }); tone(f * 3, 0.5, { ...o, vol: vol * 0.14 }); },
};

let list = 'room';  // where the pets are, or 'night'
let song = null;    // the tune playing now
let songId = '';
let order = [];     // the tunes still to come, before the list is shuffled again
let idx = 0;
let nextAt = 0;
let beats = 0;

export function setTune(name) {
  if (list === name) return;
  list = name;
  order = [];
  if (!PLAYLISTS[name].includes(songId)) song = null; // a tune that belongs here too simply plays on
}

// Shuffle, but never play the same tune twice in a row.
function nextSong() {
  if (!order.length) {
    order = PLAYLISTS[list].map((id) => ({ id, r: Math.random() })).sort((a, b) => a.r - b.r).map((o) => o.id);
    if (order.length > 1 && order[0] === songId) order.push(order.shift());
  }
  songId = order.shift();
  song = TUNES[songId];
  idx = 0;
  beats = 0;
}

// Which tune is playing (for testing).
export const nowPlaying = () => songId;

function music() {
  if (!ac || ac.state !== 'running') return;
  musicGain.gain.setTargetAtTime(on.music ? 1 : 0, ac.currentTime, 0.4);
  if (!on.music) { nextAt = 0; return; }
  if (nextAt < ac.currentTime) nextAt = ac.currentTime + 0.15;
  if (!song) { nextSong(); nextAt = ac.currentTime + 0.4; }
  while (nextAt < ac.currentTime + 0.5) {
    const at = nextAt - ac.currentTime;
    const { key, beat, vol, bar, notes, bass, chords } = song;
    const [step, len] = notes[idx];
    if (step !== null) PLAY[song.sound](freq(step, key), len * beat, vol, { at, to: musicGain });
    // Low notes and chords under the tune, in every bar that starts (or goes on) during this note.
    for (const [when, up, long] of [[0, -7, true], ...chords]) {
      for (let b = Math.floor(beats / bar) * bar + when; b < beats + len; b += bar) {
        if (b < beats) continue;
        const root = bass[Math.floor(b / bar)];
        tone(freq(root + (long ? up : up - 7), key), long ? 1.8 : 0.5, { vol: vol * (long ? 0.9 : 0.42), at: at + (b - beats) * beat, attack: long ? 0.05 : 0.02, to: musicGain });
      }
    }
    beats += len;
    nextAt += len * beat;
    if (++idx === notes.length) { nextSong(); nextAt += GAP; }
  }
}
