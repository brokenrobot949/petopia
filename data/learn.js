// What the pets ask at the chalkboard (js/core/learn.js makes the questions, js/world/learn.js plays them).
// Every level is a little harder than the one before. A child moves up after a few right first time, and down after
// needing help, without ever being told.

// Adding: the smallest and largest total at each level. Both numbers are always 1 to 9.
export const SUMS = [
  { least: 2, most: 4 },
  { least: 3, most: 5 },
  { least: 4, most: 7 },
  { least: 5, most: 10 },
  { least: 8, most: 14 },
  { least: 10, most: 18 },
];

// Words: which words may come up, and whether the other two pictures are the same sort of thing (cat, dog, cow).
export const WORD_LEVELS = [
  { tier: 1, alike: false },
  { tier: 2, alike: false },
  { tier: 3, alike: true },
];

// id: the word on the board; its picture is in js/art/words.js under the same id. it: how it is said in "That is a cat!".
// sort: what sort of thing it is. tier: 1 easy to 3 long. not: never shown next to these, because both could be right.
export const WORDS = [
  { id: 'cat', it: 'a cat', sort: 'animal', tier: 1, not: ['lion'] },
  { id: 'dog', it: 'a dog', sort: 'animal', tier: 1, not: ['fox'] },
  { id: 'cow', it: 'a cow', sort: 'animal', tier: 1 },
  { id: 'duck', it: 'a duck', sort: 'animal', tier: 1, not: ['bird', 'chick', 'hen'] },
  { id: 'hen', it: 'a hen', sort: 'animal', tier: 1, not: ['bird', 'chick'] },
  { id: 'frog', it: 'a frog', sort: 'animal', tier: 1 },
  { id: 'fish', it: 'a fish', sort: 'animal', tier: 1 },
  { id: 'egg', it: 'an egg', sort: 'food', tier: 1 },
  { id: 'apple', it: 'an apple', sort: 'food', tier: 1, not: ['tree'] },
  { id: 'sun', it: 'the sun', sort: 'outside', tier: 1 },
  { id: 'moon', it: 'the moon', sort: 'outside', tier: 1, not: ['star'] },
  { id: 'star', it: 'a star', sort: 'outside', tier: 1 },
  { id: 'tree', it: 'a tree', sort: 'outside', tier: 1 },
  { id: 'ball', it: 'a ball', sort: 'thing', tier: 1 },
  { id: 'box', it: 'a box', sort: 'thing', tier: 1 },
  { id: 'hat', it: 'a hat', sort: 'thing', tier: 1, not: ['crown', 'snowman'] },
  { id: 'boat', it: 'a boat', sort: 'thing', tier: 1 },

  { id: 'lion', it: 'a lion', sort: 'animal', tier: 2 },
  { id: 'fox', it: 'a fox', sort: 'animal', tier: 2 },
  { id: 'bunny', it: 'a bunny', sort: 'animal', tier: 2 },
  { id: 'panda', it: 'a panda', sort: 'animal', tier: 2 },
  { id: 'sheep', it: 'a sheep', sort: 'animal', tier: 2 },
  { id: 'bird', it: 'a bird', sort: 'animal', tier: 2, not: ['chick'] },
  { id: 'carrot', it: 'a carrot', sort: 'food', tier: 2 },
  { id: 'cheese', it: 'cheese', sort: 'food', tier: 2 },
  { id: 'milk', it: 'milk', sort: 'food', tier: 2 },
  { id: 'cloud', it: 'a cloud', sort: 'outside', tier: 2 },
  { id: 'flower', it: 'a flower', sort: 'outside', tier: 2 },
  { id: 'house', it: 'a house', sort: 'outside', tier: 2, not: ['door', 'window'] },
  { id: 'door', it: 'a door', sort: 'thing', tier: 2, not: ['window'] },
  { id: 'crown', it: 'a crown', sort: 'thing', tier: 2 },
  { id: 'heart', it: 'a heart', sort: 'thing', tier: 2, not: ['box', 'door'] },

  { id: 'butterfly', it: 'a butterfly', sort: 'animal', tier: 3 },
  { id: 'chick', it: 'a chick', sort: 'animal', tier: 3 },
  { id: 'strawberry', it: 'a strawberry', sort: 'food', tier: 3 },
  { id: 'melon', it: 'a melon', sort: 'food', tier: 3 },
  { id: 'snowman', it: 'a snowman', sort: 'outside', tier: 3, not: ['scarf'] },
  { id: 'mushroom', it: 'a mushroom', sort: 'outside', tier: 3 },
  { id: 'tractor', it: 'a tractor', sort: 'thing', tier: 3 },
  { id: 'window', it: 'a window', sort: 'thing', tier: 3 },
  { id: 'scarf', it: 'a scarf', sort: 'thing', tier: 3 },
  { id: 'camera', it: 'a camera', sort: 'thing', tier: 3 },
];
