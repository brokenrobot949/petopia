// Every word the game says out loud, apart from the lines that sit next to each thing in items.js and outfits.js.
// Each line here is also a recording in assets/voice/heart.bin. After changing one, record again with
// tools/record-voice.mjs (tools/test-rules.mjs checks that nothing is missing).
// A pet's name is always said first, on its own: "Luna!" then "Time for a snack!". A name that a child typed has no
// recording, so it shows in the caption and only the line is spoken.
import { ITEMS, FOODS, SEEDS } from './items.js';
import { OUTFITS } from './outfits.js';
import { TRICKS } from './tricks.js';
import { SPECIES, NAMES } from './pets.js';
import { WORDS } from './learn.js';

export const LINES = {
  welcome: 'Welcome back! The pets missed you.',
  sleeping: 'Hush now. The pets are sleeping.',
  bedtime: 'The pets are getting sleepy. Time for bed!',
  goodNight: 'Good night, pets. See you soon!',
  goodMorning: 'Good morning!',
  tuck: 'Sleepy time. Tuck them in!',
  outside: 'Let’s go outside!',
  inside: 'Let’s go inside!',
  toPond: 'Let’s go to the pond!',
  toFarm: 'Let’s go to the farm!',
  toForest: 'Let’s go to the magic forest!',
  whereTo: 'Where shall we go?',

  whichPet: 'Who would you like to take home?',
  whoPlays: 'Who wants to play today?',
  roomFull: 'The room is full. Who would like a nap?',
  oneStays: 'Somebody has to stay and play!',
  whatName: 'What is their name?',
  gardenFirst: 'You need a garden first.',
  pondFirst: 'You need the pond first.',
  farmFirst: 'You need the farm first.',
  forestFirst: 'You need the magic forest first.',

  rubBubbles: 'Rub the bubbles on!',
  popBubbles: 'Pop the bubbles!',
  catchTreats: 'Catch the treats!',
  bestEver: 'Your best ever!',
  plant: 'What shall we plant?',
  water: 'Tap it to give it water.',
  growing: 'It is growing!',
  flower: 'What a pretty flower!',
  apples: 'The apples are still growing.',
  show: 'What a show! Hooray!',
  goodTry: 'Good try! Once more.',
  nearly: 'Nearly! One more time.',

  hiding: 'The ducklings are hiding! Can you find them?',
  allFound: 'You found them all! Quack, quack!',
  noEgg: 'No egg yet. The hen is still sitting.',
  chick: 'Look! A baby chick!',
  song: 'Listen to the mushrooms, then play it back!',
  songDone: 'You played the whole song. How beautiful!',

  vetHeart: 'Listen to the heart. Boom, boom!',
  vetEars: 'Now look in the ears.',
  vetTeeth: 'Brush the teeth nice and clean.',
  vetPaw: 'Put a bandage on the paw.',
  vetDone: 'All done! What a brave pet!',

  howMany: 'How many treats now?',
  tapCount: 'Tap the treats to count them!',
  together: 'Let’s count them together!',
  learnDone: 'What great thinking! Now it is time to play.',

  smile: 'Photo time! Everybody smile!',
  photo: 'What a lovely photo!',
  albumFull: 'The album is full. You can take some photos out.',
  noPhotos: 'No photos yet. Tap the camera to take one!',
  binPhoto: 'Throw this photo away? Tap again for yes.',
};

// Said straight after a pet's name.
export const PET_LINES = {
  food: 'Time for a snack!',
  bath: 'All muddy! Time for a bath!',
  play: 'Time to play!',
  cuddle: 'Time for a cuddle!',
  sleep: 'Time for a nap!',
  vet: 'Time for a check-up!',

  home: 'Welcome home!',
  menu: 'What would you like to eat?',
  inBath: 'Bath time!',
  rub: 'Rub softly to give a cuddle.',
  closer: 'You are even better friends now!',
  lovely: 'Looking lovely!',
  secretFood: 'What is the favorite food? Can you find it?',
  trick: 'Let’s do a trick!',
  stars: 'Follow the stars!',
  highFive: 'High five! Tap the paw.',
  learn: 'Let’s play school!',
};

// After a right answer, one of these.
export const PRAISE = ['That’s right!', 'You did it!', 'Yes! Well done!', 'Hooray for you!'];

// Numbers are recorded one by one, up to these. Past that the caption still shows the exact number.
const MOST = { coins: 100, need: 100, caught: 60 };
const counted = (n, most, text, beyond) => (n > most ? { text, say: beyond } : text);
const LOTS = { coins: 'Wow! You have more than 100 coins!', need: 'You need lots more coins.', caught: 'Wow! So many treats!' };

export const coins = (n) => counted(n, MOST.coins, n === 0 ? 'No coins yet.' : n === 1 ? 'You have 1 coin.' : `You have ${n} coins.`, LOTS.coins);
export const need = (n) => counted(n, MOST.need, n === 1 ? 'You need 1 more coin.' : `You need ${n} more coins.`, LOTS.need);
export const caught = (n) => counted(n, MOST.caught, n === 0 ? 'What a fun game!' : n === 1 ? 'You caught 1 treat!' : `You caught ${n} treats!`, LOTS.caught);

const big = (s) => s[0].toUpperCase() + s.slice(1);
export const kind = (species) => `A ${species.name.toLowerCase()}!`;
export const picked = (seed) => `Yum! A ${seed.name.toLowerCase()}!`;
export const favorite = (food) => `Favorite food? ${big(food.many)}!`;
export const foundFavorite = (food) => `You found the favorite! ${big(food.many)}!`;
export const learned = (trick) => (trick.id === 'paw' ? 'You learned high five!' : `You learned to ${trick.name.toLowerCase()}!`);
export const needsHearts = (n) => `That trick needs ${n} ${n === 1 ? 'heart' : 'hearts'}. Play together more!`;

// At the chalkboard. Counting shows the number and says the word.
const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen'];
export const count = (n) => ({ text: `${n}`, say: `${NUMBERS[n - 1]}!` });
export const have = (n) => (n === 1 ? 'I have 1 treat.' : `I have ${n} treats.`);
export const more = (n) => `You give me ${n} more.`;
export const sum = (a, b) => `${a} plus ${b} makes ${a + b}!`;
export const which = (word) => `Which one is the ${word.id}?`;
export const that = (word) => `That is ${word.it}!`;

// The full list to record.
export function spoken() {
  const upTo = (line, n, from = 0) => Array.from({ length: n - from + 1 }, (_, i) => line(i + from));
  return [...new Set([
    ...NAMES.map((n) => `${n}!`),
    ...Object.values(LINES), ...Object.values(PET_LINES),
    ...[...ITEMS, ...OUTFITS].map((x) => x.say),
    ...Object.values(SPECIES).map(kind),
    ...SEEDS.filter((s) => s.food).map(picked),
    ...FOODS.map(favorite), ...FOODS.map(foundFavorite),
    ...TRICKS.map(learned), ...[...new Set(TRICKS.map((t) => t.hearts))].filter(Boolean).map(needsHearts),
    ...upTo(coins, MOST.coins), ...upTo(need, MOST.need, 1), ...upTo(caught, MOST.caught), ...Object.values(LOTS),
    ...PRAISE, ...NUMBERS.map((_, i) => count(i + 1).say), ...upTo(have, 9, 1), ...upTo(more, 9, 1),
    ...upTo((a) => upTo((b) => sum(a, b), 9, 1), 9, 1).flat(), ...WORDS.map(which), ...WORDS.map(that),
  ])];
}
