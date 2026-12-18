// Saving. Everything stays on the tablet, in this browser. Two copies are kept, so a save that
// is cut off halfway never loses the pets.
import { newState, repair } from './rules.js';

const KEY = 'petopia-save';
const SPARE = 'petopia-save-spare';

function read(key) {
  try {
    return repair(JSON.parse(localStorage.getItem(key)));
  } catch {
    return null;
  }
}

export function load() {
  return read(KEY) || read(SPARE) || newState();
}

export function save(state) {
  try {
    const text = JSON.stringify(state);
    const old = localStorage.getItem(KEY);
    if (old && old !== text) localStorage.setItem(SPARE, old);
    localStorage.setItem(KEY, text);
    return true;
  } catch {
    return false;
  }
}

export function wipe() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(SPARE);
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
