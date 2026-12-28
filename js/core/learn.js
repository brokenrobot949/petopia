// The rules of the learning moments: which question to ask, when a pet has one to ask, and what a lesson pays.
// Like rules.js, nothing here draws, makes sound or reads the clock. There is no way to fail a question.
import { BAL } from '../../data/balance.js';
import { SUMS, WORDS, WORD_LEVELS } from '../../data/learn.js';
import { playing, heartsOf } from './rules.js';

const any = (list, rng) => list[Math.floor(rng() * list.length)];
const mixed = (list, rng) => list.map((v) => [rng(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
export const wordOf = (id) => WORDS.find((w) => w.id === id);

// The two sorts of question take turns, unless a grown-up picked one. Null when learning is switched off.
export function kindFor(state, turn) {
  const { learn } = state.settings;
  return learn === 'off' ? null : learn === 'both' ? ['adding', 'words'][(state.learn.rounds + turn) % 2] : learn;
}

// Three numbers in a row, one of them right, so that guessing from how they look doesn't help.
export function sumQuestion(level, { avoid = [], rng = Math.random } = {}) {
  const { least, most } = SUMS[level];
  const all = [];
  for (let a = 1; a <= 9; a++) for (let b = 1; b <= 9; b++) if (a + b >= least && a + b <= most) all.push([a, b]);
  const fresh = all.filter(([a, b]) => !avoid.includes(`${a}+${b}`) && !avoid.includes(`${b}+${a}`));
  const [a, b] = any(fresh.length ? fresh : all, rng);
  const from = Math.max(1, a + b - Math.floor(rng() * 3));
  return { kind: 'adding', key: `${a}+${b}`, a, b, answer: a + b, choices: [from, from + 1, from + 2] };
}

export function wordQuestion(level, { avoid = [], rng = Math.random } = {}) {
  const { tier, alike } = WORD_LEVELS[level];
  const known = WORDS.filter((w) => w.tier <= tier);
  const fresh = known.filter((w) => !avoid.includes(w.id));
  const word = any(fresh.length ? fresh : known, rng);
  const clash = (v, w) => v === w || !!v.not?.includes(w.id) || !!w.not?.includes(v.id);
  const picked = [word];
  for (const w of mixed(known, rng)) {
    if (picked.length === 3) break;
    if (picked.some((p) => clash(p, w))) continue;
    if (alike ? w.sort === word.sort : picked.every((p) => p.sort !== w.sort)) picked.push(w);
  }
  return { kind: 'words', key: word.id, answer: word.id, choices: mixed(picked, rng).map((w) => w.id) };
}

export const question = (state, kind, o) => (kind === 'adding' ? sumQuestion : wordQuestion)(state.learn[kind].level, o);

// Remember how it went. firstTry: right straight away, without any help. Returns 1, 0 or -1: harder, the same, or easier.
export function answered(state, kind, firstTry) {
  const l = state.learn[kind];
  const top = (kind === 'adding' ? SUMS : WORD_LEVELS).length - 1;
  l.run = firstTry ? Math.max(0, l.run) + 1 : Math.min(0, l.run) - 1;
  const step = l.run >= BAL.learnUp ? 1 : l.run <= -BAL.learnDown ? -1 : 0;
  if (!step) return 0;
  const was = l.level;
  l.run = 0;
  l.level = Math.min(top, Math.max(0, was + step));
  return l.level - was;
}

const pause = (state, rng) => { state.learn.wait = BAL.ideaMin + rng() * (BAL.ideaMax - BAL.ideaMin); };

// Now and then a pet has a question to ask. It waits a little while, and if nobody has time the idea simply goes away.
// Returns { pet, on } when an idea comes (on) or goes, otherwise null.
export function ponder(state, dt, rng = Math.random) {
  const out = playing(state);
  const thinker = state.pets.find((p) => p.idea > 0);
  if (thinker) {
    thinker.idea = out.includes(thinker) && state.settings.learn !== 'off' ? Math.max(0, thinker.idea - dt) : 0;
    if (thinker.idea > 0) return null;
    pause(state, rng);
    return { pet: thinker, on: false };
  }
  if (state.settings.learn === 'off') return null;
  state.learn.wait = Math.max(0, state.learn.wait - dt);
  const free = state.learn.wait > 0 ? [] : out.filter((p) => !p.wish);
  if (!free.length) return null;
  const pet = any(free, rng);
  pet.idea = BAL.ideaStays;
  return { pet, on: true };
}

// A lesson begins. Returns true if the pet had asked for it.
export function beginLesson(state, pet, rng = Math.random) {
  const asked = pet.idea > 0;
  for (const p of state.pets) p.idea = 0;
  pause(state, rng);
  return asked;
}

// Coins and friendship for a finished lesson. When a pet asked for it, it always pays in full. Otherwise it shares its
// energy with the treat game, so that playing over and over pays less.
export function finishLesson(state, pet, asked) {
  const before = heartsOf(pet);
  const full = asked || state.energy >= 1;
  if (full && !asked) state.energy -= 1;
  const coins = full ? BAL.learnCoins : BAL.treatTired;
  state.coins += coins;
  state.learn.rounds++;
  pet.friend += full ? BAL.friendWish : BAL.friendExtra;
  const after = heartsOf(pet);
  return { coins, heartUp: after > before ? after : 0 };
}
