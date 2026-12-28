// A picture for every word in data/learn.js. Most are things from the game that a child has already met.
import { drawPet } from './pet.js';
import { drawFood, drawBird, drawButterfly, drawThingPicture } from './things.js';
import { drawDuck, drawHen, drawChick, drawEgg } from './places.js';
import { drawIcon } from './icons.js';
import { SPECIES } from '../../data/pets.js';
import { portrait } from '../world/poses.js';

const pet = (species, collar) => (c) => {
  const s = species === 'bunny' ? 0.27 : 0.315;
  c.translate(-4, 45);
  c.scale(s, s);
  drawPet(c, { species, coat: SPECIES[species].coats[0] }, portrait(0.35), { collar });
};
const thing = (id, size = 104) => (c) => drawThingPicture(c, id, size);
const icon = (id, size = 100) => (c) => drawIcon(c, id, size);
const food = (id, size, x, y) => (c) => { c.translate(x, y); drawFood(c, id, size); };
const at = (x, y, s, draw) => (c) => { c.translate(x, y); c.scale(s, s); draw(c); };

// Each fits a 100 x 100 square centered on 0,0.
export const WORD_ART = {
  cat: pet('kitten', '#3fa7d6'), dog: pet('puppy', '#ef5d7a'), bunny: pet('bunny', '#9b6bd3'), fox: pet('fox', '#59b36a'), panda: pet('panda', '#ef5d7a'), lion: pet('lion', '#3fa7d6'),
  cow: thing('cow', 94), sheep: thing('sheep', 98), frog: thing('frog'),
  duck: at(-8, 35, 0.74, (c) => drawDuck(c, 0.5)), hen: at(-3, 40, 0.84, (c) => drawHen(c, 0.5)), chick: at(-2, 34, 1.75, (c) => drawChick(c, 0.5, false)),
  bird: at(-7, 29, 1.45, (c) => drawBird(c, 0, 0, 0.5, 0)), butterfly: at(-3, 2, 1.45, (c) => drawButterfly(c, 0, 0, 0.62, '#ff8fb8')),
  fish: food('fishy', 86, 4, -3), egg: at(0, 0, 1.7, (c) => drawEgg(c)), apple: food('apple', 86, 0, 4), carrot: food('carrot', 82, -7, 7), cheese: food('cheese', 88, 0, 0), milk: food('milk', 82, -2, 4), strawberry: food('berry', 88, 0, 3), melon: food('melon', 84, 3, -3),
  sun: icon('sun'), moon: icon('sleep'), star: icon('pick', 96), heart: icon('cuddle', 118), flower: icon('flower'), house: icon('home', 100),
  tree: thing('tree'), cloud: thing('cloud'), snowman: thing('snowman'), mushroom: thing('shroom0'), door: thing('door'), window: thing('window', 92), box: thing('box'), boat: thing('boat', 96), tractor: thing('tractor'),
  ball: icon('ball', 116), hat: icon('woolly'), crown: icon('crown'), scarf: icon('scarf'), camera: icon('camera'),
};

export function drawWord(ctx, id, size) {
  ctx.save();
  ctx.scale(size / 100, size / 100);
  WORD_ART[id](ctx);
  ctx.restore();
}
