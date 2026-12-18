// The rules of the game: wishes, coins, friendship, buying and adopting.
// Nothing here draws, makes sound or reads the clock, so tools/test-rules.mjs can check it on its own.
import { BAL } from '../../data/balance.js';
import { ITEMS, FOODS } from '../../data/items.js';
import { SPECIES, COLLARS } from '../../data/pets.js';

export const SAVE_VERSION = 1;
export const WISHES = ['food', 'bath', 'play', 'cuddle', 'sleep'];

export function newState() {
  return {
    v: SAVE_VERSION,
    coins: 0,
    pets: [],
    owned: [],
    nextId: 1,
    energy: BAL.treatEnergy,
    bestTreats: 0,
    restUntil: 0,
    settings: { sound: true, music: true, voice: true, sleepyMinutes: 0 },
  };
}

export function adoptPrice(state) {
  return BAL.adoptPrices[state.pets.length] ?? null; // null: the house is full
}

export function adopt(state, species, coat, name, rng = Math.random) {
  const price = adoptPrice(state);
  if (price === null || state.coins < price || !SPECIES[species]) return null;
  state.coins -= price;
  const first = state.pets.length === 0;
  const pet = {
    id: state.nextId++,
    species,
    coat,
    name,
    collar: COLLARS[(state.nextId - 2) % COLLARS.length],
    favorite: FOODS[Math.floor(rng() * FOODS.length)].id,
    foundFavorite: false,
    friend: 0,
    wish: null,
    wishIn: BAL.wishFirst,
    // The very first pet asks for a snack, a bath, then a game, so every activity is met early.
    queue: first ? ['food', 'bath', 'play', 'cuddle'] : [],
    recent: [],
    cool: {},
  };
  state.pets.push(pet);
  return pet;
}

function chooseWish(pet, rng) {
  if (pet.queue.length) return pet.queue.shift();
  // Never the same as the last two wishes; bedtime only now and then.
  const options = WISHES.filter((w) => !pet.recent.slice(-2).includes(w) && (w !== 'sleep' || !pet.recent.includes('sleep')));
  return options[Math.floor(rng() * options.length)];
}

// Move time forward. Returns the pets that just started wishing for something.
export function tick(state, dt, rng = Math.random) {
  const started = [];
  let wishing = state.pets.filter((p) => p.wish).length;
  for (const pet of state.pets) {
    for (const k of Object.keys(pet.cool)) {
      pet.cool[k] -= dt;
      if (pet.cool[k] <= 0) delete pet.cool[k];
    }
    if (pet.wish) continue;
    pet.wishIn -= dt;
    if (pet.wishIn > 0 || wishing >= BAL.maxWishes) continue;
    pet.wish = chooseWish(pet, rng);
    wishing++;
    started.push(pet);
  }
  return started;
}

export const heartsOf = (pet) => BAL.hearts.filter((h) => pet.friend >= h).length;

// Care for a pet. Every kind of care is welcome; a granted wish pays most.
export function care(state, pet, kind, { food = null, rng = Math.random } = {}) {
  const before = heartsOf(pet);
  const wish = pet.wish === kind;
  let coins = 0;
  let favorite = false;
  let discovered = false;
  if (wish) {
    coins = BAL.wishCoins;
    pet.friend += BAL.friendWish;
    pet.wish = null;
    pet.wishIn = BAL.wishMin + rng() * (BAL.wishMax - BAL.wishMin);
    pet.recent = [...pet.recent, kind].slice(-4);
    state.energy = Math.min(BAL.treatEnergy, state.energy + 1);
    pet.cool[kind] = BAL.extraCooldown;
  } else if (!pet.cool[kind]) {
    coins = BAL.extraCoins;
    pet.friend += BAL.friendExtra;
    pet.cool[kind] = BAL.extraCooldown;
  }
  if (food && food === pet.favorite) {
    favorite = true;
    discovered = !pet.foundFavorite;
    pet.foundFavorite = true;
    if (coins) pet.friend += BAL.friendFavorite;
  }
  state.coins += coins;
  const after = heartsOf(pet);
  return { coins, wish, favorite, discovered, heartUp: after > before ? after : 0 };
}

// Coins for a round of the treat game.
export function finishTreats(state, caught) {
  let coins = BAL.treatTired;
  if (state.energy >= 1) {
    state.energy -= 1;
    coins = Math.min(BAL.treatMax, BAL.treatBase + Math.floor(caught / BAL.treatPer));
  }
  state.coins += coins;
  const best = caught > state.bestTreats;
  if (best) state.bestTreats = caught;
  return { coins, best };
}

export function buy(state, id) {
  const item = ITEMS.find((i) => i.id === id);
  if (!item || state.owned.includes(id) || state.coins < item.price) return null;
  state.coins -= item.price;
  state.owned.push(id);
  return item;
}

// Make any saved or restored data safe to play. Returns null if it isn't a PETopia save.
export function repair(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.pets) || !(raw.v >= 1)) return null;
  const base = newState();
  const num = (v, d) => (Number.isFinite(v) && v >= 0 ? v : d);
  const state = {
    ...base,
    coins: Math.floor(num(raw.coins, 0)),
    nextId: num(raw.nextId, 1),
    energy: Math.min(BAL.treatEnergy, num(raw.energy, BAL.treatEnergy)),
    bestTreats: num(raw.bestTreats, 0),
    restUntil: num(raw.restUntil, 0),
    owned: ITEMS.map((i) => i.id).filter((id) => Array.isArray(raw.owned) && raw.owned.includes(id)),
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
  for (const p of raw.pets.slice(0, BAL.adoptPrices.length)) {
    if (!p || !SPECIES[p.species]) continue;
    const id = num(p.id, state.nextId);
    state.nextId = Math.max(state.nextId, id + 1);
    state.pets.push({
      id,
      species: p.species,
      coat: SPECIES[p.species].coats[p.coat] ? p.coat : 0,
      name: String(p.name || SPECIES[p.species].name).slice(0, 14),
      collar: COLLARS.includes(p.collar) ? p.collar : COLLARS[0],
      favorite: FOODS.some((f) => f.id === p.favorite) ? p.favorite : FOODS[0].id,
      foundFavorite: !!p.foundFavorite,
      friend: num(p.friend, 0),
      wish: WISHES.includes(p.wish) ? p.wish : null,
      wishIn: num(p.wishIn, BAL.wishFirst),
      queue: Array.isArray(p.queue) ? p.queue.filter((w) => WISHES.includes(w)) : [],
      recent: Array.isArray(p.recent) ? p.recent.filter((w) => WISHES.includes(w)).slice(-4) : [],
      cool: {},
    });
  }
  return state;
}
