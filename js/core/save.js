// Saving. Everything stays on the tablet, in this browser. Each child has their own save, and two
// copies of it are kept, so a save that is cut off halfway never loses the pets.
import { newState, repair } from './rules.js';

export const PLAYERS = [1, 2, 3, 4];
const WHO = 'petopia-who';
// Player 1 keeps the name used before there were players, so older saves simply carry on.
const key = (n) => (n === 1 ? 'petopia-save' : `petopia-save-${n}`);
const spare = (n) => `${key(n)}-spare`;

function read(k) {
  try {
    return repair(JSON.parse(localStorage.getItem(k)));
  } catch {
    return null;
  }
}

// A player's saved game, or null if there is none.
export const peek = (n) => read(key(n)) || read(spare(n));
export const players = () => PLAYERS.filter((n) => peek(n)?.pets.length);

let who = 1;
export const current = () => who;

export function choose(n) {
  who = PLAYERS.includes(n) ? n : 1;
  try { localStorage.setItem(WHO, String(who)); } catch { /* private browsing: only this visit */ }
}

export function load() {
  return peek(who) || newState();
}

// Start with whoever played last.
export function first() {
  const all = players();
  const last = Number(localStorage.getItem(WHO));
  who = all.includes(last) ? last : all[0] || 1;
  return load();
}

export function save(state) {
  try {
    state.seen = Date.now();
    const text = JSON.stringify(state);
    const old = localStorage.getItem(key(who));
    if (old && old !== text) localStorage.setItem(spare(who), old);
    localStorage.setItem(key(who), text);
    return true;
  } catch {
    return false;
  }
}

export function wipe() {
  localStorage.removeItem(key(who));
  localStorage.removeItem(spare(who));
}

// Ask the browser not to clear the save when the tablet runs low on space.
export function keep() {
  navigator.storage?.persist?.().catch(() => {});
}

export function backupFile(state) {
  return new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
}

export async function readBackup(file) {
  try {
    return repair(JSON.parse(await file.text()));
  } catch {
    return null;
  }
}
