# PETopia: project rules for Claude Code

## What this is
A tablet-first pet game for young children who can't read much yet. Raise pets, earn Paw Coins, fill the room,
adopt more pets. The heart of it: pets live in their room and use everything in it.

## Who you're working with
Rob is the game designer and has no coding experience. Explain in plain language, and end each stage with a
short tablet test checklist. Never ask Rob to edit code.

## Hard rules
- Static site on GitHub Pages. Plain JS modules. No build step, no CDN, no runtime dependencies.
- Landscape tablet first (1180x820 and 1024x768). Main buttons about 2 cm. Tap, drag and rub only.
- Almost no reading: every action has a picture, and prompts are spoken and captioned.
- Never: death, pets running away, streaks, ads, real money, chat, outside links, or a way to lose.
- All art and sound is made in code. No third-party assets without asking Rob. The one exception, chosen by Rob, is the
  spoken voice: recordings made with Kokoro (free, Apache 2.0), voice "Heart".
- Never break an existing save. `repair()` in js/core/rules.js must accept every older save.
- Saves and caches start with `petopia-`, because all of Rob's games share one web address.

## Where things are
- data/balance.js: every number that sets the pace. data/items.js (things, foods, seeds), data/pets.js (kinds of pet and
  what each one eats), data/tunes.js (all the music, and which tunes play where), data/outfits.js, data/tricks.js, data/places.js (room, garden, pond, farm, forest, seasons), data/learn.js (adding levels and picture words): content. data/lines.js: everything else the game says.
- js/audio/voice.js plays the recordings in assets/voice/heart.bin. After changing any spoken words, pet names, items,
  outfits or tricks, run tools/record-voice.mjs (its first lines say how). Use --sounds first to check pronunciation, and --audition for
  new names and other very short lines, which Kokoro mumbles.
- js/core/rules.js: wishes, coins, friendship, who is out playing, menus, plants, eggs, tricks. No drawing, sound or clock, so it can be tested alone.
- js/core/learn.js: which question comes next, levels, when a pet gets an idea, what a lesson pays. Alone, like rules.js.
- js/core/save.js: one save per child (1 to 4). Child 1 keeps the stage 1 save name. js/core/photos.js: the album (IndexedDB).
- js/art: drawings. outside.js: land, sky and seasons for every place outdoors. places.js: pond, farm, forest. vet.js:
  check-up table and tools. board.js: the chalkboard. words.js: a picture for every word. js/world/poses.js: body positions. js/world/behaviors.js: what pets do with each thing.
- js/world/activities.js: feeding, bath, bubbles, ball, bedtime. js/world/garden.js: garden toys, planters, apple tree.
  js/world/places.js: pond, farm, forest, season things, and their small games (ducklings, eggs, mushroom song, fairies).
  js/world/vet.js: pretend check-ups. js/world/learn.js: lessons at the chalkboard. js/world/tricks.js: lessons (follow the stars) and shows. js/world/world.js: the room, the garden, photos and touch.
- js/games/treats.js: the mini-game. js/ui/ui.js: buttons, shop, dressing up, album, cards, grown-ups menu.
- `state.pets` is the whole family (up to 20). Only `playing(state)` (up to 5) are out; the rest nap in the pet house, wish for
  nothing and lose nothing. Anything about pets in the room must use `playing(state)` or `world.actors`, never `state.pets`.
  `world.changeTeam()` swaps them over.
- Anything that starts an activity must check `world.calm` first, or pets can get stuck half way through a door.
- A thing that moves about keeps its shift in `ox`, `oy` (js/world/world.js draws and touches it there). While a pet is in
  the water it has `swim`, and `exit` must be on the bank. What a small game is waiting for goes in `asked()` in
  js/world/places.js, so that a pet standing in front can never block the tap.
- Learning is always a choice and never a test: a wrong answer costs nothing, the pet helps, and every lesson ends in a dance.
  Every line the pet speaks there waits for the one before (`heard()` in js/world/learn.js).

## Adding a shop item
1. data/items.js: name, price, spoken line. 2. js/art/things.js: the drawing. 3. js/world/behaviors.js `USE`:
what a pet does with it (js/world/garden.js `USE_GARDEN` for garden things, js/world/places.js `USE_PLACES` further out). Every item must give pets something to do.
If only one pet fits, add it to `RIDES` in js/world/world.js.
4. Record its spoken line (tools/record-voice.mjs).
Foods: data/items.js `FOODS`, the drawing in js/art/things.js `FOOD_ART`, and the menus in data/pets.js (`foods`, 5 each).
Tunes: data/tunes.js, whose first lines say how to write one. tools/test-rules.mjs checks that it adds up and fits its chords.
Kinds of pet: data/pets.js, ears, tail and face in js/art/pet.js, a voice in js/audio/sound.js, and `EAR` in js/world/vet.js.
Picture words: data/learn.js `WORDS` and js/art/words.js; `not` keeps apart two pictures that could both be right.
Outfits: data/outfits.js and js/art/outfits.js. Tricks: data/tricks.js, plus `DO` and `PATHS` in js/world/tricks.js.

## Before every release
- Bump version.js, list any new file in sw.js, then run `node tools/test-rules.mjs`.
- Preview with the "petopia" entry in .claude/launch.json. Test on "petopia-test" (port 8151): it has its own save, so
  Rob's own pets on port 8150 are never touched. Run tools/stress.js there after changing pet behavior, and look at
  moving things with tools/filmstrip.js.

## Status
Stage 1 (0.1.0): one room, puppy/kitten/bunny, feed/bath/play/sleep/cuddle, treat game, 8 shop items, up to 3 pets.
Stage 2 (0.2.0): garden with planters and 4 toys, 12 outfits, 6 tricks, fox and panda, up to 5 pets, a game per child,
photo album. 0.2.1: a natural recorded voice instead of the tablet's own.
Stage 3 (0.3.0): map, pond, farm and magic forest with 9 new toys and 4 small games, pretend vet check-ups, seasons that
follow the date (a grown-up can pick one), 3 hats.
0.4.0: lion, families of up to 20 with 5 out at a time, a menu for each kind of pet (17 foods), 14 tunes that take turns.
0.5.0: learning moments: adding up to 9 + 9 and "Which one is the cat?" with 42 words. Agreed for later, after Rob has
watched a child play: first letters ("What does ball start with?") and reading a word to pick its picture.
