// Things to wear. Each is drawn in js/art/outfits.js. Once bought, every pet may wear it.
// A pet wears one thing per slot: head, face, neck and back.
export const SLOTS = ['head', 'face', 'neck', 'back'];
export const OUTFITS = [
  { id: 'bow', name: 'Bow', slot: 'head', price: 8, say: 'A pretty bow.' },
  { id: 'daisies', name: 'Flowers', slot: 'head', price: 12, say: 'A crown of flowers.' },
  { id: 'party', name: 'Party Hat', slot: 'head', price: 15, say: 'A party hat. Hooray!' },
  { id: 'wizard', name: 'Wizard Hat', slot: 'head', price: 25, say: 'A magic wizard hat.' },
  { id: 'crown', name: 'Crown', slot: 'head', price: 40, say: 'A golden crown, for royal pets.' },
  { id: 'woolly', name: 'Woolly Hat', slot: 'head', price: 15, say: 'A woolly hat, for snowy days.' },
  { id: 'straw', name: 'Straw Hat', slot: 'head', price: 15, say: 'A straw hat, for sunny days.' },
  { id: 'unicorn', name: 'Unicorn Horn', slot: 'head', price: 50, say: 'A sparkly unicorn horn!' },
  { id: 'glasses', name: 'Glasses', slot: 'face', price: 10, say: 'Clever glasses.' },
  { id: 'shades', name: 'Star Shades', slot: 'face', price: 15, say: 'Star shades. So cool!' },
  { id: 'scarf', name: 'Scarf', slot: 'neck', price: 10, say: 'A warm, stripy scarf.' },
  { id: 'bowtie', name: 'Bow Tie', slot: 'neck', price: 12, say: 'A fancy bow tie.' },
  { id: 'bell', name: 'Big Bell', slot: 'neck', price: 12, say: 'Ting-a-ling! A shiny bell.' },
  { id: 'cape', name: 'Cape', slot: 'back', price: 25, say: 'A cape! Super pet!' },
  { id: 'wings', name: 'Wings', slot: 'back', price: 45, say: 'Sparkly fairy wings.' },
];
