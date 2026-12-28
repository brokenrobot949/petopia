// Checks the game rules and the pace of earning. Dev-only.  Run:  node tools/test-rules.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newState, adopt, adoptPrice, playing, choosePlaying, menu, tick, care, buy, buyOutfit, wear, finishTreats, repair, heartsOf, plant, water, grow, ready, pickPlant, practice, knows, lay, pickEgg, finishGame, WISHES } from '../js/core/rules.js';
import { BAL } from '../data/balance.js';
import { ITEMS, FOODS, SEEDS } from '../data/items.js';
import { OUTFITS, SLOTS } from '../data/outfits.js';
import { PLACES, SEASONS, SEASON_THING, seasonOf } from '../data/places.js';
import { TRICKS } from '../data/tricks.js';
import { SPECIES, NAMES } from '../data/pets.js';
import { TUNES, PLAYLISTS } from '../data/tunes.js';
import { SUMS, WORDS, WORD_LEVELS } from '../data/learn.js';
import { kindFor, sumQuestion, wordQuestion, question, answered, ponder, beginLesson, finishLesson, wordOf } from '../js/core/learn.js';
import * as lines from '../data/lines.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const seeded = (s) => () => ((s = Math.imul(s ^ (s >>> 15), s | 1) + 0x6d2b79f5) >>> 0) / 4294967296;
let n = 0;
const test = (name, fn) => { fn(); n++; console.log('ok  ' + name); };

test('first pet is free and wishes for a snack, a bath, then a game', () => {
  const s = newState();
  const p = adopt(s, 'puppy', 0, 'Biscuit', () => 0);
  assert.equal(s.coins, 0);
  const seen = [];
  for (let i = 0; i < 400 && seen.length < 3; i++) {
    for (const w of tick(s, 0.5)) { seen.push(w.wish); }
    if (p.wish) care(s, p, p.wish);
  }
  assert.deepEqual(seen, ['food', 'bath', 'play']);
});

test('a granted wish pays, extra care pays less, repeating it pays nothing', () => {
  const s = newState();
  const p = adopt(s, 'bunny', 1, 'Pip');
  p.wish = 'food';
  assert.equal(care(s, p, 'food').coins, BAL.wishCoins);
  assert.equal(care(s, p, 'food').coins, 0);
  assert.equal(care(s, p, 'play').coins, BAL.extraCoins);
  assert.equal(care(s, p, 'play').coins, 0);
  tick(s, BAL.extraCooldown + 1);
  p.wish = null;
  assert.equal(care(s, p, 'play').coins, BAL.extraCoins);
});

test('favorite food is discovered once', () => {
  const s = newState();
  const p = adopt(s, 'kitten', 0, 'Luna', () => 0);
  const other = FOODS.find((f) => f.id !== p.favorite).id;
  assert.equal(care(s, p, 'food', { food: other }).favorite, false);
  assert.equal(care(s, p, 'food', { food: p.favorite }).discovered, true);
  assert.equal(care(s, p, 'food', { food: p.favorite }).discovered, false);
});

test('cannot overspend, buy twice or adopt more than a family holds', () => {
  const s = newState();
  adopt(s, 'puppy', 0, 'A');
  assert.equal(adopt(s, 'puppy', 0, 'B'), null);
  assert.equal(buy(s, 'ball'), null);
  s.coins = 1000;
  assert.ok(buy(s, 'ball'));
  assert.equal(buy(s, 'ball'), null);
  assert.ok(adopt(s, 'kitten', 0, 'B'));
  assert.ok(adopt(s, 'bunny', 0, 'C'));
  assert.ok(adopt(s, 'fox', 0, 'D'));
  assert.ok(adopt(s, 'panda', 0, 'E'));
  assert.equal(s.pets.length, 5);
  assert.equal(s.coins, 1000 - 10 - 30 - 80 - 130 - 180);
  s.coins = BAL.adoptMore - 1;
  assert.equal(adopt(s, 'lion', 0, 'F'), null);
  s.coins = 99999;
  while (s.pets.length < BAL.familyMax) { assert.equal(adoptPrice(s), BAL.adoptMore); assert.ok(adopt(s, 'lion', 0, 'F')); }
  assert.equal(adoptPrice(s), null);
  assert.equal(adopt(s, 'bunny', 0, 'G'), null);
  assert.equal(new Set(s.pets.map((p) => p.id)).size, BAL.familyMax);
});

// A family of n pets.
const family = (n) => { const s = newState(); s.coins = 99999; for (let i = 0; i < n; i++) adopt(s, Object.keys(SPECIES)[i % 6], i % 3, NAMES[i]); return s; };

test('five pets play at a time; a new one naps until there is room, and nobody is ever lost', () => {
  const s = family(5);
  assert.equal(playing(s).length, 5);
  assert.deepEqual(s.resting, []);
  const sixth = adopt(s, 'lion', 0, 'Sunny');
  assert.equal(playing(s).length, BAL.roomMax);
  assert.ok(!playing(s).includes(sixth));
  const ids = s.pets.map((p) => p.id);
  assert.equal(choosePlaying(s, ids), false, 'six do not fit');
  assert.equal(choosePlaying(s, []), false, 'somebody has to stay');
  assert.equal(choosePlaying(s, [999]), false);
  assert.deepEqual(s.resting, [sixth.id], 'a choice that does not work changes nothing');
  assert.ok(choosePlaying(s, [ids[5], ids[1]]));
  assert.deepEqual(playing(s).map((p) => p.id), [ids[1], ids[5]]);
  assert.equal(s.pets.length, 6);
  const seventh = adopt(s, 'bunny', 0, 'Pip');
  assert.ok(playing(s).includes(seventh), 'there was room for this one');
});

test('napping pets wish for nothing and keep everything they had', () => {
  const s = family(8);
  choosePlaying(s, [s.pets[6].id, s.pets[7].id]);
  s.pets[0].friend = 30;
  s.pets[0].wish = 'bath';
  const before = structuredClone(s.pets.slice(0, 6));
  const wishers = new Set();
  const rng = seeded(3);
  for (let i = 0; i < 2000; i++) for (const p of tick(s, 1, rng)) { wishers.add(p.id); care(s, p, p.wish, { rng }); }
  assert.deepEqual([...wishers].sort(), [s.pets[6].id, s.pets[7].id].sort());
  assert.deepEqual(s.pets.slice(0, 6), before);
  assert.deepEqual(repair(structuredClone(s)).resting, s.resting, 'who is napping is saved');
  assert.deepEqual(repair(structuredClone(s)), repair(repair(structuredClone(s))));
});

test('a save where too many pets, or none, are out is put right', () => {
  const s = family(9);
  s.resting = [];
  let back = repair(structuredClone(s));
  assert.deepEqual([back.pets.length, playing(back).length, back.resting.length], [9, 5, 4]);
  s.resting = s.pets.map((p) => p.id);
  back = repair(structuredClone(s));
  assert.equal(playing(back).length, 5);
  for (const odd of ['x', null, [77, 'cat', null]]) assert.equal(playing(repair({ ...structuredClone(s), resting: odd })).length, 5);
});

test('every kind of pet has its own menu, and its favorite is always on it', () => {
  const known = new Set(FOODS.map((f) => f.id));
  for (const [id, sp] of Object.entries(SPECIES)) {
    assert.equal(new Set(sp.foods).size, 5, id);
    for (const f of sp.foods) assert.ok(known.has(f), `${id} ${f}`);
    for (let i = 0; i < 40; i++) { const s = newState(); const p = adopt(s, id, 0, 'A'); assert.ok(sp.foods.includes(p.favorite)); assert.deepEqual(menu(p), sp.foods); }
  }
  for (const f of FOODS) assert.ok(Object.values(SPECIES).some((sp) => sp.foods.includes(f.id)), `nobody eats ${f.id}`);
  assert.equal(new Set(Object.values(SPECIES).map((sp) => sp.foods.join())).size, Object.keys(SPECIES).length);
  // A pet from before there were menus keeps the favorite it had, wherever that came from.
  for (let id = 1; id < 9; id++) for (const [species, sp] of Object.entries(SPECIES)) for (const favorite of ['biscuit', 'fishy', 'carrot', 'berry', 'cheese']) {
    const m = menu({ id, species, favorite });
    assert.ok(m.includes(favorite) && m.length === 5 && new Set(m).size === 5 && m[0] === sp.foods[0], `${species} ${favorite}`);
  }
});

test('every tune adds up, fits its chords, and every place has enough of them', () => {
  for (const [id, t] of Object.entries(TUNES)) {
    let at = 0;
    const main = []; // the first and the longest note of each bar: at least one of them belongs to the chord underneath
    for (const [step, len] of t.notes) {
      assert.ok(len > 0 && (step === null || (Number.isInteger(step) && step >= -7 && step <= 14)), `${id}: ${step}:${len}`);
      const bar = Math.floor(at / t.bar);
      if (step !== null) { main[bar] ||= [step, step, len]; if (len > main[bar][2]) main[bar] = [main[bar][0], step, len]; }
      assert.ok((at % t.bar) + len <= t.bar, `${id}: a note runs over the end of bar ${Math.floor(at / t.bar) + 1}`);
      at += len;
    }
    main.forEach(([first, long], i) => assert.ok([first, long].some((s) => [0, 2, 4, 6].includes((((s - t.bass[i]) % 7) + 7) % 7)), `${id}: bar ${i + 1} clashes with its chord`));
    assert.equal(at, t.bar * t.bass.length, `${id} has ${at} beats for ${t.bass.length} bars`);
    const seconds = at * t.beat;
    assert.ok(seconds > 25 && seconds < 90, `${id} lasts ${seconds.toFixed(0)} seconds`);
    assert.ok(Object.values(PLAYLISTS).some((l) => l.includes(id)), `${id} is never played`);
  }
  for (const p of PLACES) assert.ok(PLAYLISTS[p.id].length >= 3, p.id);
  for (const l of Object.values(PLAYLISTS)) for (const id of l) assert.ok(TUNES[id], id);
  const minutes = Object.values(TUNES).reduce((sum, t) => sum + (t.bass.length * t.bar * t.beat) / 60, 0);
  console.log(`    ${Object.keys(TUNES).length} tunes, ${minutes.toFixed(1)} minutes of music`);
});

test('garden things need the garden first', () => {
  const s = newState();
  s.coins = 500;
  assert.equal(buy(s, 'pool'), null);
  assert.equal(s.coins, 500);
  assert.ok(buy(s, 'garden'));
  assert.ok(buy(s, 'pool'));
});

test('a plant needs water twice, never wilts, and can be picked once', () => {
  const s = newState();
  assert.ok(plant(s, 0, 'carrots'));
  assert.equal(plant(s, 0, 'flower'), false, 'one plant at a time');
  assert.equal(plant(s, 9, 'flower'), false);
  grow(s, 99999);
  assert.equal(s.plots[0].stage, 0, 'waits for water for as long as it takes');
  for (const stage of [1, 2]) {
    assert.ok(water(s, 0));
    assert.equal(water(s, 0), false, 'already wet');
    assert.deepEqual(grow(s, BAL.growSeconds - 1), []);
    assert.deepEqual(grow(s, 2), [0]);
    assert.equal(s.plots[0].stage, stage);
  }
  assert.ok(ready(s.plots[0]));
  assert.equal(water(s, 0), false);
  assert.equal(pickPlant(s, 0).seed.food, 'carrot');
  assert.equal(s.coins, BAL.pickCoins);
  assert.equal(pickPlant(s, 0), null);
  assert.ok(plant(s, 0, 'berries'));
});

test('outfits are bought once, shared by every pet, one per place on the body', () => {
  const s = newState();
  const a = adopt(s, 'puppy', 0, 'A');
  assert.equal(wear(s, a, 'crown'), false, 'not bought yet');
  assert.equal(buyOutfit(s, 'crown'), null);
  s.coins = 100;
  assert.ok(buyOutfit(s, 'crown'));
  assert.equal(buyOutfit(s, 'crown'), null);
  buyOutfit(s, 'bow');
  assert.equal(wear(s, a, 'crown'), true);
  assert.equal(wear(s, a, 'bow'), true);
  assert.equal(a.wear.head, 'bow');
  assert.equal(wear(s, a, 'bow'), false);
  assert.equal(a.wear.head, null);
});

test('tricks take a few tries, then are known for good; hard ones need friendship', () => {
  const s = newState();
  const p = adopt(s, 'puppy', 0, 'A');
  assert.equal(practice(p, 'dance'), null);
  for (let i = 1; i <= BAL.trickTries; i++) assert.equal(practice(p, 'sit').learned, i === BAL.trickTries);
  assert.ok(knows(p, 'sit'));
  assert.equal(practice(p, 'sit').learned, false);
  p.friend = 999;
  assert.equal(practice(p, 'dance').tries, 1);
});

// Exactly what version 0.1.0 wrote.
const STAGE_1 = {
  v: 1, coins: 17, nextId: 3, energy: 1, bestTreats: 21, restUntil: 0, owned: ['ball', 'bed', 'piano'],
  pets: [
    { id: 1, species: 'puppy', coat: 1, name: 'Biscuit', collar: '#ef5d7a', favorite: 'berry', foundFavorite: true, friend: 33, wish: 'bath', wishIn: 4, queue: ['play'], recent: ['food', 'cuddle'], cool: { food: 12 } },
    { id: 2, species: 'bunny', coat: 2, name: 'Clover', collar: '#3fa7d6', favorite: 'carrot', foundFavorite: false, friend: 5, wish: null, wishIn: 9, queue: [], recent: [], cool: {} },
  ],
  settings: { sound: true, music: false, voice: true, sleepyMinutes: 20 },
};

test('a stage 1 save keeps everything and gains the new parts', () => {
  const s = repair(JSON.parse(JSON.stringify(STAGE_1)));
  for (const k of ['coins', 'nextId', 'bestTreats', 'owned']) assert.deepEqual(s[k], STAGE_1[k], k);
  assert.deepEqual(s.settings, { ...STAGE_1.settings, season: 'auto', learn: 'both' });
  STAGE_1.pets.forEach((old, i) => { for (const k of ['id', 'species', 'coat', 'name', 'collar', 'favorite', 'foundFavorite', 'friend', 'wish']) assert.deepEqual(s.pets[i][k], old[k], k); });
  assert.deepEqual(s.clothes, []);
  assert.equal(s.place, 'room');
  assert.equal(s.plots.length, 3);
  assert.deepEqual(s.pets[0].tricks, {});
  assert.deepEqual(Object.keys(s.pets[0].wear), SLOTS);
  s.coins = 100;
  buyOutfit(s, 'cape'); wear(s, s.pets[0], 'cape'); buy(s, 'garden'); plant(s, 1, 'flower'); practice(s.pets[0], 'sit');
  s.place = 'garden';
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))), repair(s), 'a stage 2 save comes back the same');
  const back = repair(JSON.parse(JSON.stringify(s)));
  assert.equal(back.place, 'garden');
  assert.equal(back.pets[0].wear.back, 'cape');
  assert.equal(back.plots[1].seed, 'flower');
  assert.equal(back.pets[0].tricks.sit, 1);
});

// Exactly what version 0.2.1 wrote.
const STAGE_2 = JSON.parse('{"v":2,"coins":123,"pets":[{"id":1,"species":"puppy","coat":1,"name":"Biscuit","collar":"#ef5d7a","favorite":"carrot","foundFavorite":false,"friend":33,"wish":"cuddle","wishIn":3,"queue":["food","bath","play","cuddle"],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":"cape"},"tricks":{"sit":3}},{"id":2,"species":"fox","coat":0,"name":"Maple","collar":"#3fa7d6","favorite":"carrot","foundFavorite":false,"friend":0,"wish":null,"wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}}],"owned":["ball","garden","pool","piano"],"clothes":["cape","crown"],"place":"garden","plots":[{"seed":null,"stage":0,"dry":false,"wait":0},{"seed":"flower","stage":0,"dry":false,"wait":30},{"seed":null,"stage":0,"dry":false,"wait":0}],"nextId":3,"energy":2,"bestTreats":0,"restUntil":0,"seen":0,"settings":{"sound":true,"music":true,"voice":true,"sleepyMinutes":0}}');

test('a stage 2 save keeps everything and gains the farm, the seasons and the rest', () => {
  const s = repair(structuredClone(STAGE_2));
  assert.deepEqual([...s.owned].sort(), [...STAGE_2.owned].sort());
  assert.deepEqual([...s.clothes].sort(), [...STAGE_2.clothes].sort());
  for (const k of ['coins', 'place', 'plots', 'nextId', 'energy', 'bestTreats']) assert.deepEqual(s[k], STAGE_2[k], k);
  assert.deepEqual(s.pets, STAGE_2.pets.map((p) => ({ ...p, idea: 0 })));
  assert.deepEqual(s.settings, { ...STAGE_2.settings, season: 'auto', learn: 'both' });
  assert.equal(s.nests.length, 3);
  assert.deepEqual([s.eggs, s.chicks], [0, 0]);
  s.coins = 999;
  for (const id of ['pond', 'farm', 'forest', 'mud']) assert.ok(buy(s, id), id);
  lay(s, 9999); pickEgg(s, 1);
  s.place = 'farm';
  s.settings.season = 'winter';
  assert.deepEqual(repair(structuredClone(s)), repair(s), 'a stage 3 save comes back the same');
  const back = repair(structuredClone(s));
  assert.deepEqual([back.place, back.settings.season, back.eggs, back.nests], ['farm', 'winter', 1, s.nests]);
});

test('every place needs the garden, and its things need the place', () => {
  const s = newState();
  s.coins = 9999;
  for (const p of ['pond', 'farm', 'forest']) assert.equal(buy(s, p), null, p);
  buy(s, 'garden');
  for (const i of ITEMS.filter((o) => o.needs && o.needs !== 'garden')) assert.equal(buy(s, i.id), null, i.id);
  for (const p of ['pond', 'farm', 'forest']) assert.ok(buy(s, p), p);
  for (const i of ITEMS.filter((o) => !s.owned.includes(o.id))) assert.ok(buy(s, i.id), i.id);
});

test('hens lay one egg at a time, only on the farm; every few eggs is a chick', () => {
  const s = newState();
  assert.deepEqual(lay(s, 9999), [], 'no farm, no eggs');
  assert.equal(pickEgg(s, 0), null);
  s.owned.push('garden', 'farm');
  lay(s, 9999);
  assert.deepEqual(s.nests, [0, 0, 0]);
  assert.deepEqual(lay(s, 9999), [], 'waits to be collected');
  let chicks = 0;
  for (let n = 1; n <= 60; n++) {
    const got = pickEgg(s, n % 3);
    assert.equal(got.coins, BAL.eggCoins);
    if (got.chick) chicks++;
    assert.equal(pickEgg(s, n % 3), null, 'once each');
    lay(s, 9999);
  }
  assert.equal(s.chicks, BAL.chickMax);
  assert.equal(chicks, BAL.chickMax);
});

test('small games share their energy with the treat game', () => {
  const s = newState();
  adopt(s, 'puppy', 0, 'A');
  const paid = Array.from({ length: 6 }, () => finishGame(s).coins);
  assert.equal(paid[0], BAL.smallGame);
  assert.equal(paid.at(-1), BAL.treatTired);
  assert.equal(finishTreats(s, 999).coins, BAL.treatTired);
});

test('check-ups and bedtime are rare wishes, never close together', () => {
  const s = newState();
  const p = adopt(s, 'puppy', 0, 'A');
  const seen = [];
  const rng = seeded(5);
  while (seen.length < 400) { for (const w of tick(s, 1, rng)) seen.push(w.wish); if (p.wish) care(s, p, p.wish, { rng }); }
  const rare = seen.map((w, i) => (['vet', 'sleep'].includes(w) ? i : -1)).filter((i) => i >= 0);
  for (let i = 1; i < rare.length; i++) assert.ok(rare[i] - rare[i - 1] > 3, `${rare[i - 1]} and ${rare[i]}`);
  for (const w of WISHES) assert.ok(seen.includes(w), w);
});

test('the season follows the date, or stays where a grown-up put it', () => {
  assert.deepEqual([0, 3, 6, 9, 11].map((m) => seasonOf('auto', m)), ['winter', 'spring', 'summer', 'autumn', 'winter']);
  for (const s of SEASONS) { assert.equal(seasonOf(s, 6), s); assert.ok(SEASON_THING[s]); }
  assert.ok(SEASONS.includes(seasonOf('monsoon', 6)));
});

test('damaged new parts are put right', () => {
  const odd = repair({ ...structuredClone(STAGE_2), place: 'moon', nests: [-5, 'x'], eggs: -2, chicks: 900, settings: { season: 'monsoon' } });
  assert.equal(odd.place, 'room');
  assert.equal(odd.nests.length, 3);
  assert.ok(odd.nests.every((n) => Number.isFinite(n) && n >= 0));
  assert.ok(odd.eggs >= 0 && odd.chicks <= BAL.chickMax);
  assert.equal(odd.settings.season, 'auto');
  assert.equal(repair({ ...structuredClone(STAGE_2), place: 'farm' }).place, 'room', 'no farm, so back in the room');
  const raw = JSON.parse(JSON.stringify(STAGE_1));
  Object.assign(raw, { place: 'garden', clothes: ['cape', 'sword'], plots: [{ seed: 'bomb' }, { seed: 'flower', stage: 7, wait: -4 }, null] });
  raw.pets[0].wear = { head: 'cape', back: 'cape', face: 'glasses' };
  raw.pets[0].tricks = { sit: 99, fly: 3, spin: 'x' };
  const s = repair(raw);
  assert.equal(s.place, 'room', 'no garden, so back in the room');
  assert.deepEqual(s.clothes, ['cape']);
  assert.deepEqual(s.pets[0].wear, { head: null, face: null, neck: null, back: 'cape' });
  assert.deepEqual(s.pets[0].tricks, { sit: BAL.trickTries });
  assert.equal(s.plots[0].seed, null);
  assert.deepEqual(s.plots[1], { seed: 'flower', stage: 0, wait: 0, dry: true });
});

// A pretend browser store, to check that each child's game stays apart.
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const saves = await import('../js/core/save.js');

test('the old save becomes the first child, and children never touch each other', () => {
  store.set('petopia-save', JSON.stringify(STAGE_1));
  store.set('other-game', 'mine');
  const one = saves.first();
  assert.equal(saves.current(), 1);
  assert.equal(one.pets[0].name, 'Biscuit');
  assert.deepEqual(saves.players(), [1]);
  saves.choose(2);
  const two = saves.load();
  assert.equal(two.pets.length, 0);
  adopt(two, 'kitten', 0, 'Luna');
  saves.save(two);
  assert.deepEqual(saves.players(), [1, 2]);
  assert.equal(saves.peek(1).pets[0].name, 'Biscuit');
  assert.equal(saves.first().pets[0].name, 'Luna', 'opens with whoever played last');
  saves.wipe();
  assert.deepEqual(saves.players(), [1]);
  assert.equal(saves.first().pets[0].name, 'Biscuit');
  store.set('petopia-save', '{"v":1,"pets":[{"spec'); // cut off halfway
  store.set('petopia-save-spare', JSON.stringify(STAGE_1));
  assert.equal(saves.first().pets[0].name, 'Biscuit');
  assert.ok([...store.keys()].every((k) => k.startsWith('petopia-') || k === 'other-game'));
  assert.equal(store.get('other-game'), 'mine');
});

test('every id is unique and the prices make sense', () => {
  const ids = [...ITEMS, ...OUTFITS, ...SEEDS, ...FOODS].map((x) => x.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const x of [...ITEMS, ...OUTFITS]) assert.ok(x.price > 0 && x.say, x.id);
  for (const i of ITEMS) assert.ok(!i.needs || ITEMS.some((o) => o.id === i.needs));
  assert.ok(TRICKS.every((t) => t.hearts <= BAL.hearts.length));
  assert.ok(Object.values(SPECIES).filter((s) => !s.later).length === 3);
});

test('treat game pays in range, then less until pets are cared for', () => {
  const s = newState();
  const p = adopt(s, 'puppy', 0, 'A');
  assert.equal(finishTreats(s, 0).coins, BAL.treatBase);
  assert.equal(finishTreats(s, 999).coins, BAL.treatMax);
  assert.equal(finishTreats(s, 999).coins, BAL.treatTired);
  p.wish = 'cuddle';
  care(s, p, 'cuddle');
  assert.ok(finishTreats(s, 20).coins > BAL.treatTired);
});

test('adding questions stay single digit, fit their level and always offer the right number once', () => {
  const rng = seeded(5);
  SUMS.forEach(({ least, most }, level) => {
    const spots = new Set();
    for (let i = 0; i < 2000; i++) {
      const q = sumQuestion(level, { rng });
      assert.ok(q.a >= 1 && q.a <= 9 && q.b >= 1 && q.b <= 9 && q.answer === q.a + q.b, q.key);
      assert.ok(q.answer >= least && q.answer <= most, `${q.key} at level ${level}`);
      assert.ok(q.choices.length === 3 && new Set(q.choices).size === 3 && q.choices.every((c) => c >= 1), q.key);
      assert.equal(q.choices.filter((c) => c === q.answer).length, 1);
      spots.add(q.choices.indexOf(q.answer));
    }
    assert.equal(spots.size, 3, 'the right number moves around');
  });
  for (let i = 0; i < 200; i++) assert.ok(!['1+1', '1+2', '2+1'].includes(sumQuestion(0, { avoid: ['1+1', '1+2'], rng }).key), 'asked again too soon');
});

test('word questions show three different pictures, and only one can be right', () => {
  const rng = seeded(9);
  assert.equal(new Set(WORDS.map((w) => w.id)).size, WORDS.length);
  for (const w of WORDS) for (const x of w.not || []) assert.ok(wordOf(x), `${w.id} is kept away from ${x}, which is not a word`);
  WORD_LEVELS.forEach(({ tier, alike }, level) => {
    const asked = new Set();
    for (let i = 0; i < 4000; i++) {
      const q = wordQuestion(level, { rng });
      const three = q.choices.map(wordOf);
      assert.ok(new Set(q.choices).size === 3 && q.choices.includes(q.answer), `${q.key}: ${q.choices}`);
      assert.ok(three.every((w) => w.tier <= tier));
      for (const v of three) for (const w of three) assert.ok(!v.not?.includes(w.id), `${v.id} next to ${w.id}`);
      assert.equal(new Set(three.map((w) => w.sort)).size, alike ? 1 : 3, `${q.key}: ${q.choices}`);
      asked.add(q.key);
    }
    assert.equal(asked.size, WORDS.filter((w) => w.tier <= tier).length, 'every word comes up');
  });
});

test('questions get harder after good runs and easier after help, within limits', () => {
  const s = newState();
  for (let i = 0; i < BAL.learnUp - 1; i++) assert.equal(answered(s, 'adding', true), 0);
  assert.equal(answered(s, 'adding', true), 1);
  assert.equal(s.learn.adding.level, 1);
  assert.equal(s.learn.words.level, 0, 'words are kept apart');
  answered(s, 'adding', true);
  for (let i = 0; i < BAL.learnDown; i++) answered(s, 'adding', false);
  assert.equal(s.learn.adding.level, 0);
  for (let i = 0; i < 10; i++) answered(s, 'adding', false);
  assert.equal(s.learn.adding.level, 0);
  for (let i = 0; i < 100; i++) { answered(s, 'adding', true); answered(s, 'words', true); }
  assert.deepEqual([s.learn.adding.level, s.learn.words.level], [SUMS.length - 1, WORD_LEVELS.length - 1]);
  assert.ok(question(s, 'adding').answer >= SUMS.at(-1).least);
});

test('a pet has a question now and then, one pet at a time, and the idea goes away by itself', () => {
  const rng = seeded(3);
  const s = newState();
  for (const n of ['A', 'B', 'C']) { s.coins = 999; adopt(s, 'puppy', 0, n); }
  choosePlaying(s, [1, 2]);
  let on = 0;
  let quiet = 0;
  for (let t = 0; t < 3600; t++) {
    const r = ponder(s, 1, rng);
    if (r?.on) { on++; assert.ok(!r.pet.wish && r.pet.name !== 'C', 'a busy or napping pet asked'); if (on > 1) assert.ok(quiet >= BAL.ideaMin - 2, `only ${quiet} seconds apart`); quiet = 0; } else quiet++;
    assert.ok(s.pets.filter((p) => p.idea > 0).length < 2);
    for (const p of tick(s, 1, rng)) assert.equal(p.idea, 0, 'two thoughts at once');
    for (const p of s.pets) if (p.wish) care(s, p, p.wish, { rng });
  }
  assert.ok(on >= 10 && on <= 25, `${on} questions in an hour`);
  s.pets[0].idea = 9;
  choosePlaying(s, [2, 3]);
  assert.equal(ponder(s, 1, rng).on, false, 'a pet that goes for a nap stops asking');
  s.settings.learn = 'off';
  for (let t = 0; t < 2000; t++) assert.equal(ponder(s, 1, rng), null);
});

test('a lesson pays in full when a pet asked, else it shares its energy with the treat game', () => {
  const s = newState();
  const p = adopt(s, 'lion', 0, 'A');
  p.idea = 5;
  assert.equal(beginLesson(s, p), true);
  assert.equal(p.idea, 0);
  assert.ok(s.learn.wait >= BAL.ideaMin);
  assert.equal(finishLesson(s, p, true).coins, BAL.learnCoins);
  assert.equal(s.energy, BAL.treatEnergy);
  assert.equal(beginLesson(s, p), false);
  for (let i = 0; i < BAL.treatEnergy; i++) assert.equal(finishLesson(s, p, false).coins, BAL.learnCoins);
  assert.equal(finishLesson(s, p, false).coins, BAL.treatTired);
  p.friend = BAL.hearts[0] - 1;
  assert.equal(finishLesson(s, p, true).heartUp, 1);
  // A grown-up's choice
  assert.notEqual(kindFor(s, 0), kindFor(s, 1));
  s.settings.learn = 'words';
  assert.deepEqual([kindFor(s, 0), kindFor(s, 1)], ['words', 'words']);
  s.settings.learn = 'off';
  assert.equal(kindFor(s, 0), null);
});

// Exactly what version 0.4.0 wrote.
const STAGE_4 = JSON.parse('{"v":4,"coins":32,"pets":[{"id":1,"species":"puppy","coat":0,"name":"Max","collar":"#ef5d7a","favorite":"biscuit","foundFavorite":false,"friend":0,"wish":null,"wishIn":3,"queue":["food","bath","play","cuddle"],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}},{"id":2,"species":"lion","coat":2,"name":"Sunny","collar":"#3fa7d6","favorite":"melon","foundFavorite":false,"friend":31,"wish":"play","wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}},{"id":3,"species":"bunny","coat":1,"name":"Pip","collar":"#59b36a","favorite":"lettuce","foundFavorite":false,"friend":0,"wish":null,"wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}},{"id":4,"species":"panda","coat":0,"name":"Bao","collar":"#f2b632","favorite":"bun","foundFavorite":false,"friend":0,"wish":null,"wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}},{"id":5,"species":"fox","coat":1,"name":"Maple","collar":"#9b6bd3","favorite":"sausage","foundFavorite":false,"friend":0,"wish":null,"wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}},{"id":6,"species":"lion","coat":0,"name":"Leo","collar":"#ff8a4c","favorite":"fishy","foundFavorite":true,"friend":0,"wish":null,"wishIn":3,"queue":[],"recent":[],"cool":{},"wear":{"head":null,"face":null,"neck":null,"back":null},"tricks":{}}],"resting":[1,4,5],"owned":["garden"],"clothes":[],"place":"room","plots":[{"seed":null,"stage":0,"dry":false,"wait":0},{"seed":null,"stage":0,"dry":false,"wait":0},{"seed":null,"stage":0,"dry":false,"wait":0}],"nests":[0,12,24],"eggs":0,"chicks":0,"nextId":7,"energy":2,"bestTreats":0,"restUntil":0,"seen":0,"settings":{"sound":true,"music":true,"voice":true,"sleepyMinutes":15,"season":"winter"}}');

test('a 0.4.0 save keeps everything and can learn too; damaged learning is put right', () => {
  const old = STAGE_4;
  const s = repair(structuredClone(old));
  for (const k of ['coins', 'resting', 'owned', 'clothes', 'place', 'plots', 'nests', 'nextId', 'energy']) assert.deepEqual(s[k], old[k], k);
  assert.deepEqual(s.pets, old.pets.map((p) => ({ ...p, idea: 0 })));
  assert.deepEqual(s.settings, { ...old.settings, learn: 'both' });
  assert.equal(s.settings.learn, 'both');
  assert.deepEqual(s.learn, newState().learn);
  assert.equal(s.pets[0].idea, 0);
  const bad = repair({ ...old, settings: { learn: 'maths' }, learn: { adding: { level: 99, run: 'x' }, words: null, rounds: -4, wait: 1e9 } });
  assert.deepEqual(bad.learn, { adding: { level: SUMS.length - 1, run: 0 }, words: { level: 0, run: 0 }, rounds: 0, wait: BAL.ideaMax });
  assert.equal(bad.settings.learn, 'both');
  s.learn = { adding: { level: 3, run: 2 }, words: { level: 1, run: -1 }, rounds: 7, wait: 12 };
  assert.deepEqual(repair(JSON.parse(JSON.stringify(s))).learn, s.learn);
});

test('damaged saves are repaired or refused', () => {
  assert.equal(repair(null), null);
  assert.equal(repair({ hello: 1 }), null);
  const s = repair({ v: 1, coins: -5, pets: [{ species: 'dragon' }, { species: 'puppy', coat: 99, name: 'Max', wish: 'pizza' }], owned: ['ball', 'rocket'] });
  assert.equal(s.coins, 0);
  assert.equal(s.pets.length, 1);
  assert.equal(s.pets[0].coat, 0);
  assert.equal(s.pets[0].wish, null);
  assert.deepEqual(s.owned, ['ball']);
  const full = newState();
  adopt(full, 'kitten', 2, 'Luna');
  full.coins = 12;
  const again = repair(JSON.parse(JSON.stringify(full)));
  assert.equal(again.coins, 12);
  assert.equal(again.pets[0].name, 'Luna');
});

// A child who takes a while over each activity, plus one treat game after every fourth wish.
function playthrough(seed) {
  const rng = seeded(seed);
  const s = newState();
  const p = adopt(s, 'puppy', 0, 'A', rng);
  const takes = { food: 10, bath: 24, play: 16, cuddle: 8, sleep: 22, vet: 20 };
  let t = 0;
  let wishes = 0;
  const marks = {};
  while (t < 3600) {
    tick(s, 1, rng);
    t += 1;
    const wisher = s.pets.find((x) => x.wish);
    if (wisher) {
      const kind = wisher.wish;
      for (let i = 0; i < takes[kind] + 3; i++) { tick(s, 1, rng); t++; }
      care(s, wisher, kind, { rng });
      if (++wishes % 4 === 0) { finishTreats(s, 20); t += 40; }
    }
    if (!marks.item && s.coins >= 10) { marks.item = t; buy(s, 'ball'); }
    if (marks.item && !marks.pet && s.coins >= 30) { marks.pet = t; adopt(s, 'kitten', 0, 'B', rng); }
    if (marks.pet) { const next = ITEMS.find((i) => !s.owned.includes(i.id)); if (next) buy(s, next.id); else if (!marks.all) marks.all = t; }
  }
  return { ...marks, hearts: heartsOf(p) };
}

test('pace: first item in minutes, second pet in the first session, shop lasts for several', () => {
  const runs = Array.from({ length: 200 }, (_, i) => playthrough(i + 1));
  const avg = (k) => runs.reduce((a, b) => a + (b[k] ?? 3600), 0) / runs.length / 60;
  console.log(`    first item ${avg('item').toFixed(1)} min, second pet ${avg('pet').toFixed(1)} min, whole shop ${avg('all').toFixed(1)} min`);
  assert.ok(avg('item') < 3.5, 'first item too slow');
  assert.ok(avg('pet') > 5 && avg('pet') < 14, 'second pet outside a first session');
});

test('everything the game says has a recording', () => {
  const buf = readFileSync(join(root, 'assets/voice/heart.bin'));
  const size = buf.readUInt32LE(0);
  const list = JSON.parse(buf.subarray(4, 4 + size).toString('utf8'));
  const said = lines.spoken();
  assert.deepEqual(Object.keys(list).sort(), said.map((l) => l.toLowerCase()).sort(), 'data/lines.js has changed: run tools/record-voice.mjs');
  let at = 0;
  for (const [line, [a, b]] of Object.entries(list)) { assert.ok(a === at && b - a > 1000, line); at = b; }
  assert.equal(4 + size + at, buf.length, 'the recordings are complete');
  // Any number of coins or treats has something to say.
  const aloud = (p) => p.say || p;
  for (const f of [lines.coins, lines.need, lines.caught]) for (let i = f === lines.need ? 1 : 0; i < 2000; i++) assert.ok(said.includes(aloud(f(i))), `${f.name} ${i}`);
  assert.equal(lines.coins(250).text, 'You have 250 coins.');
  for (let i = 1; i <= 18; i++) assert.ok(said.includes(lines.count(i).say), `count ${i}`);
  assert.ok(NAMES.every((n) => list[`${n}!`.toLowerCase()]));
});

test('the game only asks for lines that exist', () => {
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  for (const f of walk(join(root, 'js'))) {
    const code = readFileSync(f, 'utf8');
    for (const [, group, key] of code.matchAll(/\b(PET_LINES|LINES)\.(\w+)/g)) assert.ok(lines[group][key], `${relative(root, f)}: ${group}.${key}`);
    for (const line of code.split('\n')) if (/\bsay\(['"`]/.test(line)) assert.ok(line.includes('quiet: true'), `${relative(root, f)} says something that is not in data/lines.js`);
  }
  for (const wish of WISHES) assert.ok(lines.PET_LINES[wish], wish);
  for (const p of PLACES) { assert.ok(lines.LINES[p.line], p.id); if (ITEMS.some((i) => i.needs === p.id)) assert.ok(lines.LINES[`${p.id}First`], `${p.id}First`); }
});

test('every shipped file is in the offline list, and every listed file exists', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]).filter((f) => f !== './');
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const shipped = ['css', 'js', 'data', 'assets'].flatMap((d) => walk(join(root, d))).map((p) => relative(root, p).replaceAll('\\', '/'));
  shipped.push('index.html', 'version.js', 'manifest.webmanifest');
  assert.deepEqual([...listed].sort(), shipped.sort());
});

console.log(`\n${n} checks passed`);
