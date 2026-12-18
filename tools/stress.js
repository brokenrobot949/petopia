// Dev-only stress test. With the game open on localhost and past the Play button, run in the browser console:
//   const t = await import('/tools/stress.js'); t.fill(); t.stress(3600)
// It fast-forwards an hour of random poking and reports anything broken. It plays on the current save.
import { adopt } from '../js/core/rules.js';
import { ITEMS } from '../data/items.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const game = () => window.petopia;

export function ff(sec) {
  for (let i = 0; i < sec * 30; i++) { game().world.update(1 / 30); game().update(1 / 30); }
}

// Own everything and have three pets.
export function fill() {
  const { state, world, ui } = game();
  state.settings.voice = false;
  game().applySettings();
  state.coins = 999;
  state.owned = ITEMS.map((i) => i.id);
  for (const [species, coat, name] of [['puppy', 0, 'Teddy'], ['bunny', 1, 'Clover'], ['kitten', 1, 'Luna']]) {
    const pet = adopt(state, species, coat, name);
    if (pet) world.addPet(pet);
  }
  world.refresh();
  ui.refresh();
}

export function stress(seconds = 3600) {
  const W = game().world;
  const bad = new Map();
  const note = (m) => bad.set(m, (bad.get(m) || 0) + 1);
  const still = new Map();
  const oldest = new Map();
  const did = {};
  const count = (k) => { did[k] = (did[k] || 0) + 1; };
  const tap = (x, y) => { const g = W.down(x, y); g?.up?.(); };
  try {
    for (let s = 0; s < seconds; s++) {
      ff(1);
      const v = W.view;
      for (const a of W.actors) {
        if (![a.x, a.y, a.z, a.hopZ, ...Object.values(a.pose)].every(Number.isFinite)) note(`bad number: ${a.act}`);
        if (Math.abs(a.x) > v.w / 2 + 5 || a.y < 560 || a.y > 770) note(`left the room: ${a.act}`);
        if (a.z < 0 && a.using !== 'box' && a.act !== 'air' && a.act !== 'crouch') note(`below the floor: ${a.act}`);
        const key = `${a.act} ${Math.round(a.x)} ${a.using}`;
        const p = still.get(a);
        if (p?.key === key) { if (++p.n === 45 && W.mode === 'free') note(`stuck: ${key}`); } else still.set(a, { key, n: 0 });
      }
      for (const f of W.floorFood) { oldest.set(f, (oldest.get(f) || 0) + (W.mode === 'free' ? 1 : 0)); if (oldest.get(f) === 60) note('food left on the floor'); }
      if (W.particles.length > 230) note('too many particles');

      const r = Math.random();
      if (W.mode === 'bath') {
        const h = W.bath.a.head();
        const g = W.down(h.x, h.y);
        for (let i = 0; i < 14; i++) { g.move(h.x + (i % 2 ? 60 : -60), h.y + rnd(-30, 60)); ff(0.05); }
        g.up();
      } else if (W.mode === 'sleep') {
        for (const a of W.actors) tap(a.x, a.y - a.z - 60);
        if (r < 0.1) W.wakeUp();
      } else if (W.mode === 'free') {
        if (r < 0.04) { W.startBath(); count('bath'); }
        else if (r < 0.06) { W.startSleep(); count('sleep'); }
        else if (r < 0.08) { if (!W.soapParty) { W.startBubbles(); count('bubbles'); } }
        else if (r < 0.2) { W.holdFood('carrot', rnd(-400, 400), 500); ff(0.5); W.moveFood(rnd(-500, 500), rnd(300, 740)); ff(0.3); W.dropFood(Math.random() < 0.2); count('food'); }
        else if (r < 0.3) { if (!W.ball.carrier) { const g = W.down(W.ball.x, W.ball.y - W.ball.z - 30); ff(0.1); g?.move?.(rnd(-400, 400), rnd(300, 700)); g?.up?.(); count('ball'); } }
        else if (r < 0.6) { tap(rnd(-v.w / 2, v.w / 2), rnd(v.y0, v.y0 + v.h)); count('tap'); }
        else if (r < 0.7) {
          const a = W.actors[Math.floor(rnd(0, W.actors.length))];
          const g = W.down(a.head().x, a.head().y);
          if (g?.move) for (let i = 0; i < 12; i++) { g.move(a.head().x + (i % 2 ? 40 : -40), a.head().y); ff(0.07); }
          g?.up?.();
          count('stroke');
        }
      }
    }
  } catch (e) { note(`crash: ${e.stack.split('\n').slice(0, 5).join(' / ')}`); }
  return { problems: Object.fromEntries(bad), did };
}

// Average milliseconds to draw one frame (16 or less keeps 60 frames a second).
export function drawTime(frames = 200) {
  const W = game().world;
  const t = performance.now();
  for (let i = 0; i < frames; i++) { W.update(1 / 60); W.draw(); }
  W.ctx.getImageData(0, 0, 1, 1); // wait for the drawing to really finish
  return (performance.now() - t) / frames;
}
