// Every kind of pet. To add a coat, add a color set. To add a species, add an entry here and its
// ears, tail and face in js/art/pet.js.
// fur: main color, soft: muzzle/belly/paws, dark: ears/patches/stripes, line: outline, inner: inside ear
// limb and paw: leg and paw colors, when they differ from fur and soft
// mane: the color of a lion's mane and tail tip
// foods: what is on the menu for this kind of pet (data/items.js); its favorite is always one of these
// later: only offered once there is already a pet at home, so the very first choice stays small
export const SPECIES = {
  puppy: {
    name: 'Puppy',
    sound: 'woof',
    foods: ['biscuit', 'sausage', 'cheese', 'egg', 'carrot'],
    coats: [
      { fur: '#f0b36a', soft: '#fff1dc', dark: '#c97f3f', line: '#7a4a2b', inner: '#f3a9a0', nose: '#4a3038' },
      { fur: '#a8714b', soft: '#f6dfc4', dark: '#744a33', line: '#4b2e22', inner: '#e79a94', nose: '#38252a' },
      { fur: '#fbf3e6', soft: '#ffffff', dark: '#8d7a78', line: '#77605f', inner: '#f5b5b0', nose: '#4a3a44' },
    ],
  },
  kitten: {
    name: 'Kitten',
    sound: 'mew',
    foods: ['fishy', 'milk', 'shrimp', 'cheese', 'meatball'],
    coats: [
      { fur: '#f9a65a', soft: '#fff3e2', dark: '#e07b36', line: '#84451f', inner: '#ffc0b8', nose: '#e8747c' },
      { fur: '#a9b2c8', soft: '#f5f7fd', dark: '#7a84a0', line: '#4c5470', inner: '#f7bfca', nose: '#dc7d90' },
      { fur: '#5d5568', soft: '#f3edf6', dark: '#433c4e', line: '#2c2636', inner: '#e8a8ba', nose: '#e58a9c' },
    ],
  },
  bunny: {
    name: 'Bunny',
    sound: 'squeak',
    foods: ['carrot', 'lettuce', 'apple', 'berry', 'blueberry'],
    coats: [
      { fur: '#fffaf6', soft: '#ffffff', dark: '#f3dcd8', line: '#8d6f78', inner: '#ffb9c4', nose: '#ee7f95' },
      { fur: '#c6b5da', soft: '#f8f2fd', dark: '#a995c3', line: '#635078', inner: '#f9c0d4', nose: '#e27796' },
      { fur: '#d8a77c', soft: '#fff0de', dark: '#b98358', line: '#70492f', inner: '#f9bdb2', nose: '#dd7476' },
    ],
  },
  fox: {
    name: 'Fox',
    sound: 'yip',
    foods: ['blueberry', 'egg', 'berry', 'sausage', 'apple'],
    later: true,
    coats: [
      { fur: '#f58a4b', soft: '#fff6ea', dark: '#5c3b3f', line: '#7d3c20', inner: '#ffd3bd', nose: '#3f2c33', paw: '#6b454a' },
      { fur: '#dfeaf6', soft: '#ffffff', dark: '#9db4d0', line: '#62779a', inner: '#f9cfd8', nose: '#4c5875', paw: '#b9cbe2' },
      { fur: '#8f7fb4', soft: '#f7efff', dark: '#564a78', line: '#41355f', inner: '#f3bcd6', nose: '#3a2f50', paw: '#665890' },
    ],
  },
  panda: {
    name: 'Panda',
    sound: 'hum',
    foods: ['bamboo', 'bun', 'apple', 'melon', 'carrot'],
    later: true,
    coats: [
      { fur: '#fffdf8', soft: '#ffffff', dark: '#544d5f', line: '#4b4355', inner: '#7a7188', nose: '#443b4d', limb: '#544d5f', paw: '#6d6579' },
      { fur: '#fff6e6', soft: '#fffdf6', dark: '#9c6b4a', line: '#6f472f', inner: '#c79a7a', nose: '#5b3a2a', limb: '#9c6b4a', paw: '#b78360' },
      { fur: '#fdf3f8', soft: '#ffffff', dark: '#e08fb0', line: '#93546f', inner: '#f7c5d8', nose: '#a5516f', limb: '#e08fb0', paw: '#efb0c8' },
    ],
  },
  lion: {
    name: 'Lion',
    sound: 'roar',
    foods: ['steak', 'meatball', 'fishy', 'milk', 'melon'],
    later: true,
    coats: [
      { fur: '#f8c765', soft: '#fff3d8', dark: '#e0a03f', line: '#7d4a22', inner: '#f7b59a', nose: '#8a4a3c', mane: '#c8713a' },
      { fur: '#fffaf0', soft: '#ffffff', dark: '#ecdcc0', line: '#86694f', inner: '#fbcabf', nose: '#d97f86', mane: '#f0cf94' },
      { fur: '#f7c3ce', soft: '#fff4f4', dark: '#e79db0', line: '#85425c', inner: '#ffdbe2', nose: '#b04f70', mane: '#b96bb0' },
    ],
  },
};

// The colors a pet can turn in the rainbow pot, for a little while.
export const MAGIC_COATS = [
  { fur: '#ff9ec8', soft: '#fff0f8', dark: '#ea6fa8', line: '#97406d', inner: '#ffd3e6', nose: '#a83f6d' },
  { fur: '#86ccff', soft: '#eef8ff', dark: '#4fa3e6', line: '#2f628f', inner: '#cdeaff', nose: '#2f628f' },
  { fur: '#8fe3a8', soft: '#f1fff3', dark: '#55bd7c', line: '#2f7650', inner: '#d3f7dc', nose: '#2f7650' },
  { fur: '#c3a2ff', soft: '#f7f1ff', dark: '#9670e6', line: '#573a96', inner: '#e6d8ff', nose: '#573a96' },
  { fur: '#ffd95e', soft: '#fffbe4', dark: '#f0ad34', line: '#8f6420', inner: '#fff0b8', nose: '#8f6420' },
];

export const COLLARS = ['#ef5d7a', '#3fa7d6', '#59b36a', '#f2b632', '#9b6bd3', '#ff8a4c'];

// Short, easy to say names. She can also type her own.
export const NAMES = [
  'Biscuit', 'Daisy', 'Coco', 'Luna', 'Pip', 'Teddy', 'Poppy', 'Bella', 'Max', 'Honey',
  'Mochi', 'Peanut', 'Clover', 'Sunny', 'Willow', 'Ziggy', 'Waffles', 'Rosie', 'Buddy', 'Pumpkin',
  'Snowy', 'Cookie', 'Bean', 'Marshmallow', 'Pickle', 'Noodle', 'Star', 'Button', 'Milo', 'Cherry',
];
