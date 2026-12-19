// Shop items. Each one is drawn in js/art/things.js (or garden.js) and gives pets something to do in
// js/world/behaviors.js. tab: where it is sold. needs: what must be owned first.
export const ITEMS = [
  { id: 'ball', name: 'Ball', price: 10, tab: 'room', say: 'A bouncy ball! Throw it and see who fetches.' },
  { id: 'bed', name: 'Cozy Bed', price: 10, tab: 'room', say: 'A cozy bed for naps.' },
  { id: 'box', name: 'Box', price: 15, tab: 'room', say: 'A box! Who is hiding inside?' },
  { id: 'fish', name: 'Fish Bowl', price: 20, tab: 'room', say: 'A fishy friend to watch.' },
  { id: 'piano', name: 'Piano Mat', price: 25, tab: 'room', say: 'A piano you play with your paws.' },
  { id: 'trampoline', name: 'Trampoline', price: 30, tab: 'room', say: 'Boing! A trampoline!' },
  { id: 'tower', name: 'Tower', price: 35, tab: 'room', say: 'A tall tower to climb.' },
  { id: 'lights', name: 'Fairy Lights', price: 40, tab: 'room', say: 'Twinkly lights. Tap them to change the colors.' },
  { id: 'garden', name: 'Garden', price: 45, tab: 'garden', say: 'Your very own garden! Grow flowers and play outside.' },
  { id: 'pool', name: 'Splash Pool', price: 25, tab: 'garden', needs: 'garden', say: 'A splashy pool to jump in.' },
  { id: 'tunnel', name: 'Tunnel', price: 30, tab: 'garden', needs: 'garden', say: 'A tunnel! In one end and out the other.' },
  { id: 'slide', name: 'Slide', price: 40, tab: 'garden', needs: 'garden', say: 'Wheee! A slide!' },
  { id: 'swing', name: 'Swing', price: 50, tab: 'garden', needs: 'garden', say: 'A swing, to go up, up, up.' },
];

export const FOODS = [
  { id: 'biscuit', name: 'Biscuit', many: 'biscuits' },
  { id: 'fishy', name: 'Fish', many: 'fish' },
  { id: 'carrot', name: 'Carrot', many: 'carrots' },
  { id: 'berry', name: 'Strawberry', many: 'strawberries' },
  { id: 'cheese', name: 'Cheese', many: 'cheese' },
];

// What grows in the garden. `food` is what a pet gets to eat when it is picked.
export const SEEDS = [
  { id: 'flower', name: 'Flower', food: null },
  { id: 'carrots', name: 'Carrot', food: 'carrot' },
  { id: 'berries', name: 'Berry', food: 'berry' },
];
export const PLOTS = 3;
