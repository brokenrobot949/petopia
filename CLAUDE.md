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
- All art and sound is made in code. No third-party assets without asking Rob.
- Never break an existing save. `repair()` in js/core/rules.js must accept every older save.
- Saves and caches start with `petopia-`, because all of Rob's games share one web address.

## Where things are
- data/balance.js: every number that sets the pace. data/items.js, data/pets.js: content.
- js/core/rules.js: wishes, coins, friendship. No drawing, sound or clock, so it can be tested alone.
- js/art: drawings. js/world/poses.js: body positions. js/world/behaviors.js: what pets do with each thing.
- js/world/activities.js: feeding, bath, bubbles, ball, bedtime. js/world/world.js: the room and touch.
- js/games/treats.js: the mini-game. js/ui/ui.js: buttons, shop, cards, grown-ups menu.

## Adding a shop item
1. data/items.js: name, price, spoken line. 2. js/art/things.js: the drawing. 3. js/world/behaviors.js `USE`:
what a pet does with it. Every item must give pets something to do.

## Before every release
- Bump version.js, list any new file in sw.js, then run `node tools/test-rules.mjs`.
- Preview with the "petopia" entry in .claude/launch.json. Run tools/stress.js after changing pet behavior.

## Status
Stage 1 (0.1.0): one room, puppy/kitten/bunny, feed/bath/play/sleep/cuddle, treat game, 8 shop items, up to 3 pets.
Next, after watching children play: garden, outfits, tricks, sibling profiles, photo album. Later: farm, pond, forest, vet.
