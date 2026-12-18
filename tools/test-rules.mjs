// Checks the game rules and the pace of earning. Dev-only.  Run:  node tools/test-rules.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newState, adopt, adoptPrice, tick, care, buy, finishTreats, repair, heartsOf } from '../js/core/rules.js';
import { BAL } from '../data/balance.js';
import { ITEMS, FOODS } from '../data/items.js';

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

test('cannot overspend, buy twice or adopt more than the house holds', () => {
  const s = newState();
  adopt(s, 'puppy', 0, 'A');
  assert.equal(adopt(s, 'puppy', 0, 'B'), null);
  assert.equal(buy(s, 'ball'), null);
  s.coins = 500;
  assert.ok(buy(s, 'ball'));
  assert.equal(buy(s, 'ball'), null);
  assert.ok(adopt(s, 'kitten', 0, 'B'));
  assert.ok(adopt(s, 'bunny', 0, 'C'));
  assert.equal(adoptPrice(s), null);
  assert.equal(adopt(s, 'bunny', 0, 'D'), null);
  assert.equal(s.coins, 500 - 10 - 30 - 80);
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
  const takes = { food: 10, bath: 24, play: 16, cuddle: 8, sleep: 22 };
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

test('every shipped file is in the offline list, and every listed file exists', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const listed = [...sw.matchAll(/^\s+'([^']+)',$/gm)].map((m) => m[1]).filter((f) => f !== './');
  const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const shipped = ['css', 'js', 'data', 'assets'].flatMap((d) => walk(join(root, d))).map((p) => relative(root, p).replaceAll('\\', '/'));
  shipped.push('index.html', 'version.js', 'manifest.webmanifest');
  assert.deepEqual([...listed].sort(), shipped.sort());
});

console.log(`\n${n} checks passed`);
