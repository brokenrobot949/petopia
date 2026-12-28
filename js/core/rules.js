// The rules of the game: wishes, coins, friendship, buying and adopting.
// Nothing here draws, makes sound or reads the clock, so tools/test-rules.mjs can check it on its own.
import { BAL } from '../../data/balance.js';
import { ITEMS, FOODS, SEEDS, PLOTS } from '../../data/items.js';
import { OUTFITS, SLOTS } from '../../data/outfits.js';
import { TRICKS } from '../../data/tricks.js';
import { SPECIES, COLLARS } from '../../data/pets.js';
import { isPlace, SEASONS } from '../../data/places.js';
import { SUMS, WORD_LEVELS } from '../../data/learn.js';

export const SAVE_VERSION = 5;
export const WISHES = ['food', 'bath', 'play', 'cuddle', 'sleep', 'vet'];
const SELDOM = ['sleep', 'vet']; // wishes that only come now and then
export const NESTS = 3;
export const LEARN = ['both', 'adding', 'words', 'off']; // what a grown-up can choose for the learning moments

const emptyPlot = () => ({ seed: null, stage: 0, dry: false, wait: 0 });
const bare = () => Object.fromEntries(SLOTS.map((s) => [s, null]));

export function newState() {
  return {
    v: SAVE_VERSION,
    coins: 0,
    pets: [],
    resting: [],       // ids of the pets napping in the pet house; everyone else is out playing
    owned: [],
    clothes: [],       // outfits bought; any pet may wear them
    place: 'room',     // where the pets are (data/places.js)
    plots: Array.from({ length: PLOTS }, emptyPlot),
    nests: Array.from({ length: NESTS }, (_, i) => i * 12), // seconds until each hen lays; 0 means there is an egg
    eggs: 0,           // eggs picked up so far
    chicks: 0,         // chicks hatched
    nextId: 1,
    energy: BAL.treatEnergy,
    bestTreats: 0,
    restUntil: 0,
    learn: { adding: { level: 0, run: 0 }, words: { level: 0, run: 0 }, rounds: 0, wait: BAL.ideaFirst }, // see js/core/learn.js
    seen: 0,           // when the game was last saved, so the garden can grow in between
    settings: { sound: true, music: true, voice: true, sleepyMinutes: 0, season: 'auto', learn: 'both' },
  };
}

export function adoptPrice(state) {
  if (state.pets.length >= BAL.familyMax) return null; // no room for any more
  return BAL.adoptPrices[state.pets.length] ?? BAL.adoptMore;
}

// The pets that are out and about. The others nap: they wish for nothing, and nothing about them ever changes.
export const playing = (state) => state.pets.filter((p) => !state.resting.includes(p.id)).slice(0, BAL.roomMax);

// Choose who is out. There is always at least one, and never more than fit in the room.
export function choosePlaying(state, ids) {
  const out = state.pets.filter((p) => ids.includes(p.id));
  if (!out.length || out.length > BAL.roomMax) return false;
  state.resting = state.pets.filter((p) => !out.includes(p)).map((p) => p.id);
  return true;
}

// What to offer a pet. A pet from an older save may love something its kind isn't usually given: that goes on its own menu.
export function menu(pet) {
  const { foods } = SPECIES[pet.species];
  return foods.includes(pet.favorite) ? foods : foods.map((f, i) => (i === 1 + (pet.id % (foods.length - 1)) ? pet.favorite : f));
}

export function adopt(state, species, coat, name, rng = Math.random) {
  const price = adoptPrice(state);
  if (price === null || state.coins < price || !SPECIES[species]) return null;
  state.coins -= price;
  const first = state.pets.length === 0;
  const full = playing(state).length >= BAL.roomMax;
  const { foods } = SPECIES[species];
  const pet = {
    id: state.nextId++,
    species,
    coat,
    name,
    collar: COLLARS[(state.nextId - 2) % COLLARS.length],
    favorite: foods[Math.floor(rng() * foods.length)],
    foundFavorite: false,
    friend: 0,
    wish: null,
    wishIn: BAL.wishFirst,
    idea: 0,           // seconds left to ask the question it has thought of
    // The very first pet asks for a snack, a bath, then a game, so every activity is met early.
    queue: first ? ['food', 'bath', 'play', 'cuddle'] : [],
    recent: [],
    cool: {},
    wear: bare(),
    tricks: {},        // trick id: tries so far
  };
  state.pets.push(pet);
  if (full) state.resting.push(pet.id); // until the child has chosen who goes for a nap
  return pet;
}

function chooseWish(pet, rng) {
  if (pet.queue.length) return pet.queue.shift();
  // Never the same as the last two wishes; bedtime and check-ups only now and then.
  const options = WISHES.filter((w) => !pet.recent.slice(-2).includes(w) && (!SELDOM.includes(w) || !pet.recent.some((r) => SELDOM.includes(r))));
  return options[Math.floor(rng() * options.length)];
}

// Move time forward. Returns the pets that just started wishing for something.
export function tick(state, dt, rng = Math.random) {
  const started = [];
  const out = playing(state);
  let wishing = out.filter((p) => p.wish).length;
  for (const pet of out) {
    for (const k of Object.keys(pet.cool)) {
      pet.cool[k] -= dt;
      if (pet.cool[k] <= 0) delete pet.cool[k];
    }
    if (pet.wish || pet.idea > 0) continue; // one thought at a time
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

// Coins for a small game: finding the ducklings, or playing the mushroom song. Shares its energy with the treat game.
export function finishGame(state) {
  const full = state.energy >= 1;
  if (full) state.energy -= 1;
  const coins = full ? BAL.smallGame : BAL.treatTired;
  state.coins += coins;
  return { coins };
}

export function buy(state, id) {
  const item = ITEMS.find((i) => i.id === id);
  if (!item || state.owned.includes(id) || state.coins < item.price) return null;
  if (item.needs && !state.owned.includes(item.needs)) return null;
  state.coins -= item.price;
  state.owned.push(id);
  return item;
}

// ---------- outfits ----------

export function buyOutfit(state, id) {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o || state.clothes.includes(id) || state.coins < o.price) return null;
  state.coins -= o.price;
  state.clothes.push(id);
  return o;
}

// Put it on, or take it off if the pet is already wearing it. Returns true if it is now on.
export function wear(state, pet, id) {
  const o = OUTFITS.find((x) => x.id === id);
  if (!o || !state.clothes.includes(id)) return false;
  const on = pet.wear[o.slot] !== id;
  pet.wear[o.slot] = on ? id : null;
  return on;
}

// ---------- garden ----------
// A plant: planted (stage 0), watered, sprout (1), watered, then ready to pick (2). Nothing ever wilts.

export function plant(state, i, seed) {
  const p = state.plots[i];
  if (!p || p.seed || !SEEDS.some((s) => s.id === seed)) return false;
  Object.assign(p, { seed, stage: 0, dry: true, wait: 0 });
  return true;
}

export function water(state, i) {
  const p = state.plots[i];
  if (!p?.seed || !p.dry) return false;
  p.dry = false;
  p.wait = BAL.growSeconds;
  return true;
}

export const ready = (p) => !!p.seed && p.stage === 2;

// Let time pass in the garden. Returns the plants that just grew.
export function grow(state, dt) {
  const grown = [];
  state.plots.forEach((p, i) => {
    if (!p.seed || p.dry || p.stage === 2) return;
    p.wait -= dt;
    if (p.wait > 0) return;
    p.wait = 0;
    p.stage++;
    p.dry = p.stage < 2;
    grown.push(i);
  });
  return grown;
}

export function pickPlant(state, i) {
  const p = state.plots[i];
  if (!p || !ready(p)) return null;
  const seed = SEEDS.find((s) => s.id === p.seed);
  Object.assign(p, emptyPlot());
  state.coins += BAL.pickCoins;
  return { seed, coins: BAL.pickCoins };
}

// ---------- farm ----------
// Each hen lays an egg, then waits to be asked for the next one. Every few eggs a chick hatches instead.

// Let time pass on the farm. Returns the nests that just got an egg.
export function lay(state, dt) {
  if (!state.owned.includes('farm')) return [];
  const laid = [];
  state.nests = state.nests.map((wait, i) => {
    if (wait <= 0) return 0;
    if (wait - dt <= 0) laid.push(i);
    return Math.max(0, wait - dt);
  });
  return laid;
}

// Pick up an egg. Returns what came of it, or null if there isn't one yet.
export function pickEgg(state, i) {
  if (state.nests[i] !== 0 || !state.owned.includes('farm')) return null;
  state.nests[i] = BAL.eggSeconds;
  state.eggs++;
  state.coins += BAL.eggCoins;
  const chick = state.eggs % BAL.eggsPerChick === 0 && state.chicks < BAL.chickMax;
  if (chick) state.chicks++;
  return { coins: BAL.eggCoins, chick };
}

// ---------- tricks ----------

export const knows = (pet, id) => (pet.tricks[id] || 0) >= BAL.trickTries;

// Try a trick once. Returns how far the pet has come, or null if it isn't friends enough yet.
export function practice(pet, id) {
  const t = TRICKS.find((x) => x.id === id);
  if (!t || heartsOf(pet) < t.hearts) return null;
  const knew = knows(pet, id);
  if (!knew) pet.tricks[id] = (pet.tricks[id] || 0) + 1;
  return { tries: pet.tricks[id], knew, learned: !knew && knows(pet, id) };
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
    clothes: OUTFITS.map((o) => o.id).filter((id) => Array.isArray(raw.clothes) && raw.clothes.includes(id)),
    seen: num(raw.seen, 0),
    settings: { ...base.settings, ...(raw.settings || {}) },
  };
  if (isPlace(raw.place) && state.owned.includes(raw.place)) state.place = raw.place;
  if (!SEASONS.includes(state.settings.season)) state.settings.season = 'auto';
  if (!LEARN.includes(state.settings.learn)) state.settings.learn = 'both';
  const how = (kind, levels) => ({ level: Math.min(levels.length - 1, Math.floor(num(raw.learn?.[kind]?.level, 0))), run: Math.trunc(raw.learn?.[kind]?.run) || 0 });
  state.learn = { adding: how('adding', SUMS), words: how('words', WORD_LEVELS), rounds: Math.floor(num(raw.learn?.rounds, 0)), wait: Math.min(BAL.ideaMax, num(raw.learn?.wait, BAL.ideaFirst)) };
  state.nests = state.nests.map((wait, i) => Math.min(BAL.eggSeconds, num(raw.nests?.[i], wait)));
  state.eggs = Math.floor(num(raw.eggs, 0));
  state.chicks = Math.min(BAL.chickMax, Math.floor(num(raw.chicks, 0)));
  state.plots = state.plots.map((blank, i) => {
    const p = Array.isArray(raw.plots) ? raw.plots[i] : null;
    if (!p || !SEEDS.some((s) => s.id === p.seed)) return blank;
    const stage = [0, 1, 2].includes(p.stage) ? p.stage : 0;
    const wait = Math.min(BAL.growSeconds, num(p.wait, 0));
    return { seed: p.seed, stage, wait, dry: stage < 2 && (!!p.dry || wait === 0) };
  });
  for (const p of raw.pets.slice(0, BAL.familyMax)) {
    if (!p || !SPECIES[p.species]) continue;
    const id = num(p.id, state.nextId);
    state.nextId = Math.max(state.nextId, id + 1);
    state.pets.push({
      id,
      species: p.species,
      coat: SPECIES[p.species].coats[p.coat] ? p.coat : 0,
      name: String(p.name || SPECIES[p.species].name).slice(0, 14),
      collar: COLLARS.includes(p.collar) ? p.collar : COLLARS[0],
      favorite: FOODS.some((f) => f.id === p.favorite) ? p.favorite : SPECIES[p.species].foods[0],
      foundFavorite: !!p.foundFavorite,
      friend: num(p.friend, 0),
      wish: WISHES.includes(p.wish) ? p.wish : null,
      wishIn: num(p.wishIn, BAL.wishFirst),
      idea: 0,
      queue: Array.isArray(p.queue) ? p.queue.filter((w) => WISHES.includes(w)) : [],
      recent: Array.isArray(p.recent) ? p.recent.filter((w) => WISHES.includes(w)).slice(-4) : [],
      cool: {},
      wear: Object.fromEntries(SLOTS.map((s) => [s, OUTFITS.some((o) => o.slot === s && o.id === p.wear?.[s] && state.clothes.includes(o.id)) ? p.wear[s] : null])),
      tricks: Object.fromEntries(TRICKS.filter((t) => num(p.tricks?.[t.id], 0) > 0).map((t) => [t.id, Math.min(BAL.trickTries, Math.floor(p.tricks[t.id]))])),
    });
  }
  const napping = Array.isArray(raw.resting) ? raw.resting : [];
  const up = state.pets.filter((p) => !napping.includes(p.id));
  choosePlaying(state, (up.length ? up : state.pets).slice(0, BAL.roomMax).map((p) => p.id));
  return state;
}
