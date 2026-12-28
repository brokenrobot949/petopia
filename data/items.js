// Shop items. Each one is drawn in js/art/things.js (or garden.js, places.js) and gives pets something to do in
// js/world/behaviors.js (or garden.js, places.js). tab: where it is sold. needs: what must be owned first.
// Items with the same id as a place in places.js open that place.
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
  { id: 'pond', name: 'Pond', price: 60, tab: 'pond', needs: 'garden', say: 'A duck pond! Come and meet the ducklings.' },
  { id: 'pads', name: 'Lily Pads', price: 35, tab: 'pond', needs: 'pond', say: 'Lily pads! Hop, hop, hop across the water.' },
  { id: 'boat', name: 'Sail Boat', price: 45, tab: 'pond', needs: 'pond', say: 'A little boat to sail around the pond.' },
  { id: 'dive', name: 'Diving Board', price: 55, tab: 'pond', needs: 'pond', say: 'A diving board. Ready, steady, splash!' },
  { id: 'farm', name: 'Farm', price: 80, tab: 'farm', needs: 'garden', say: 'A farm! Meet the hens, the sheep and the cow.' },
  { id: 'mud', name: 'Mud Puddle', price: 30, tab: 'farm', needs: 'farm', say: 'Squishy, squashy mud!' },
  { id: 'hay', name: 'Hay Stack', price: 45, tab: 'farm', needs: 'farm', say: 'A hay stack to climb up and jump off.' },
  { id: 'tractor', name: 'Tractor', price: 65, tab: 'farm', needs: 'farm', say: 'Brum, brum! A tractor to drive.' },
  { id: 'forest', name: 'Magic Forest', price: 100, tab: 'forest', needs: 'garden', say: 'A magic forest, full of fairies and singing mushrooms.' },
  { id: 'bloom', name: 'Giant Flower', price: 50, tab: 'forest', needs: 'forest', say: 'A giant flower to curl up inside.' },
  { id: 'cloud', name: 'Cloud', price: 60, tab: 'forest', needs: 'forest', say: 'A fluffy cloud that floats up into the sky.' },
  { id: 'pot', name: 'Rainbow Pot', price: 70, tab: 'forest', needs: 'forest', say: 'A rainbow pot! What color will your pet turn?' },
];

// Everything there is to eat, drawn in js/art/things.js FOOD_ART. Which pet gets offered what: `foods` in pets.js.
// petsOnly: not for the animals at the pond and the farm.
export const FOODS = [
  { id: 'biscuit', name: 'Biscuit', many: 'biscuits' },
  { id: 'fishy', name: 'Fish', many: 'fish' },
  { id: 'carrot', name: 'Carrot', many: 'carrots' },
  { id: 'berry', name: 'Strawberry', many: 'strawberries' },
  { id: 'cheese', name: 'Cheese', many: 'cheese' },
  { id: 'sausage', name: 'Sausage', many: 'sausages', petsOnly: true },
  { id: 'egg', name: 'Egg', many: 'boiled eggs', petsOnly: true },
  { id: 'milk', name: 'Milk', many: 'milk' },
  { id: 'shrimp', name: 'Shrimp', many: 'shrimp' },
  { id: 'meatball', name: 'Meatball', many: 'meatballs', petsOnly: true },
  { id: 'lettuce', name: 'Lettuce', many: 'lettuce' },
  { id: 'apple', name: 'Apple', many: 'apples' },
  { id: 'blueberry', name: 'Blueberry', many: 'blueberries' },
  { id: 'bamboo', name: 'Bamboo', many: 'bamboo' },
  { id: 'bun', name: 'Bun', many: 'buns' },
  { id: 'melon', name: 'Melon', many: 'melons' },
  { id: 'steak', name: 'Steak', many: 'steak', petsOnly: true },
];

// What grows in the garden. `food` is what a pet gets to eat when it is picked.
export const SEEDS = [
  { id: 'flower', name: 'Flower', food: null },
  { id: 'carrots', name: 'Carrot', food: 'carrot' },
  { id: 'berries', name: 'Berry', food: 'berry' },
];
export const PLOTS = 3;
