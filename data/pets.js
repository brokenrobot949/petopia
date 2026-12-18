// Every kind of pet. To add a coat, add a color set. To add a species, add an entry here and its
// ears, tail and face in js/art/pet.js.
// fur: main color, soft: muzzle/belly/paws, dark: ears/patches/stripes, line: outline, inner: inside ear
export const SPECIES = {
  puppy: {
    name: 'Puppy',
    sound: 'woof',
    coats: [
      { fur: '#f0b36a', soft: '#fff1dc', dark: '#c97f3f', line: '#7a4a2b', inner: '#f3a9a0', nose: '#4a3038' },
      { fur: '#a8714b', soft: '#f6dfc4', dark: '#744a33', line: '#4b2e22', inner: '#e79a94', nose: '#38252a' },
      { fur: '#fbf3e6', soft: '#ffffff', dark: '#8d7a78', line: '#77605f', inner: '#f5b5b0', nose: '#4a3a44' },
    ],
  },
  kitten: {
    name: 'Kitten',
    sound: 'mew',
    coats: [
      { fur: '#f9a65a', soft: '#fff3e2', dark: '#e07b36', line: '#84451f', inner: '#ffc0b8', nose: '#e8747c' },
      { fur: '#a9b2c8', soft: '#f5f7fd', dark: '#7a84a0', line: '#4c5470', inner: '#f7bfca', nose: '#dc7d90' },
      { fur: '#5d5568', soft: '#f3edf6', dark: '#433c4e', line: '#2c2636', inner: '#e8a8ba', nose: '#e58a9c' },
    ],
  },
  bunny: {
    name: 'Bunny',
    sound: 'squeak',
    coats: [
      { fur: '#fffaf6', soft: '#ffffff', dark: '#f3dcd8', line: '#8d6f78', inner: '#ffb9c4', nose: '#ee7f95' },
      { fur: '#c6b5da', soft: '#f8f2fd', dark: '#a995c3', line: '#635078', inner: '#f9c0d4', nose: '#e27796' },
      { fur: '#d8a77c', soft: '#fff0de', dark: '#b98358', line: '#70492f', inner: '#f9bdb2', nose: '#dd7476' },
    ],
  },
};

export const COLLARS = ['#ef5d7a', '#3fa7d6', '#59b36a', '#f2b632', '#9b6bd3', '#ff8a4c'];

// Short, easy to say names. She can also type her own.
export const NAMES = [
  'Biscuit', 'Daisy', 'Coco', 'Luna', 'Pip', 'Teddy', 'Poppy', 'Bella', 'Max', 'Honey',
  'Mochi', 'Peanut', 'Clover', 'Sunny', 'Willow', 'Ziggy', 'Waffles', 'Rosie', 'Buddy', 'Pumpkin',
  'Snowy', 'Cookie', 'Bean', 'Marshmallow', 'Pickle', 'Noodle', 'Star', 'Button', 'Milo', 'Cherry',
];
