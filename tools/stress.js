// Dev-only stress test. With the game open on localhost and past the Play button, run in the browser console:
//   const t = await import('/tools/stress.js'); t.fill(); t.stress(3600)
// It fast-forwards an hour of random poking and reports anything broken. It plays on the current save, so use the
// "petopia-test" server, which has its own save.
import { adopt, wear, menu, choosePlaying } from '../js/core/rules.js';
import { ITEMS, SEEDS } from '../data/items.js';
import { PLACES } from '../data/places.js';
import { OUTFITS } from '../data/outfits.js';
import { TRICKS } from '../data/tricks.js';
import { plantSeed } from '../js/world/garden.js';
import { startTrick, nextStar } from '../js/world/tricks.js';
import { answerLearn, repeat } from '../js/world/learn.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const game = () => window.petopia;

export function ff(sec) {
  for (let i = 0; i < sec * 30; i++) { game().world.update(1 / 30); game().update(1 / 30); }
}

// Own everything and have eight pets: five out, three napping.
export function fill() {
  const { state, world, ui } = game();
  state.settings.voice = false;
  state.settings.sleepyMinutes = 0; // the bedtime timer would send everyone to sleep for the rest of the test
  game().applySettings();
  state.coins = 9999;
  state.owned = ITEMS.map((i) => i.id);
  for (const [species, coat, name] of [['puppy', 0, 'Teddy'], ['bunny', 1, 'Clover'], ['kitten', 1, 'Luna'], ['fox', 0, 'Maple'], ['panda', 0, 'Bao'], ['lion', 0, 'Sunny'], ['lion', 1, 'Honey'], ['bunny', 0, 'Pip']]) {
    const pet = adopt(state, species, coat, name);
    if (pet && world.actors.length < 5) world.addPet(pet);
  }
  choosePlaying(state, [1, 2, 3, 5, 6].map((n) => state.pets[Math.min(n, state.pets.length) - 1].id));
  world.changeTeam();
  state.clothes = OUTFITS.map((o) => o.id);
  world.refresh();
  world.resize();
  ui.refresh();
}

const any = (list) => list[Math.floor(Math.random() * list.length)];

// Follow the stars of a lesson the way a wobbly finger would.
function followStars(W) {
  const l = W.lesson;
  let g = null;
  for (let tries = 0; tries < 60 && W.lesson === l; tries++) {
    const s = nextStar(W);
    if (!s) { ff(0.1); continue; }
    const [x, y] = [s.x + rnd(-40, 40), s.y + rnd(-40, 40)];
    if (g) g.move(x, y); else g = W.down(x, y);
    ff(0.05);
  }
  g?.up?.();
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
  const { state, ui } = game();
  const showPhoto = ui.showPhoto;
  ui.showPhoto = () => count('photo'); // don't fill the album
  const lasting = { moving: 0, posing: 0, lesson: 0, bath: 0, vet: 0, sleep: 0, song: 0, learn: 0 };
  const most = { moving: 4, posing: 9, lesson: 40, bath: 120, vet: 150, sleep: 240, song: 240, learn: 330 };
  const visits = {};
  const teams = {};
  const toys = {};
  try {
    for (let s = 0; s < seconds; s++) {
      ff(1);
      if (s % 3 === 0) W.draw();
      for (const k in lasting) {
        lasting[k] = W[k] || W.mode === k ? lasting[k] + 1 : 0;
        if (lasting[k] === most[k]) note(`${k} never ended`);
      }
      if (!(state.coins >= 0)) note(`coins went wrong: ${state.coins}`);
      const used = W.actors.map((a) => a.using).filter(Boolean);
      if (new Set(used).size < used.length && !used.every((u) => u === 'rug')) note(`shared: ${used.sort().join(' ')}`);
      for (const u of used) { toys[u] = (toys[u] || 0) + 1; if (u !== 'ball' && !W.things[u]) note(`using a missing thing: ${u} in the ${W.place}`); }
      const v = W.view;
      visits[W.place] = (visits[W.place] || 0) + 1;
      for (const a of W.actors) teams[a.pet.name] = (teams[a.pet.name] || 0) + 1;
      if (W.actors.length > 5 || !W.actors.length) note(`${W.actors.length} pets are out`);
      if (W.ball?.carrier && !W.actors.includes(W.ball.carrier)) note('a napping pet has the ball');
      if (!W.actors.includes(W.selected)) note('a napping pet is selected');
      if (W.chicks.length !== (W.place === 'farm' ? state.chicks : 0)) note('chicks went missing');
      for (const c of W.chicks) if (![c.x, c.y, c.z].every(Number.isFinite) || Math.abs(c.x) > v.w / 2 + 60) note('a chick ran off');
      if (!!W.learn !== (W.mode === 'learn') || (W.things.board && !W.things.board.leaving && !W.learn)) note('the chalkboard was left behind');
      for (const a of W.actors) {
        if (![a.x, a.y, a.z, a.hopZ, ...Object.values(a.pose)].every(Number.isFinite)) note(`bad number: ${a.act}`);
        if (Math.abs(a.x) > v.w / 2 + 5 || a.y < (a.using || a.swim ? 480 : 560) || a.y > 770) note(`left the ${W.place}: ${a.act} ${a.using}`);
        if (W.place === 'pond' && !a.using && !a.swim && a.z === 0 && a.y < 632 && Math.abs(a.x) < 300) note(`walking on water: ${a.act}`);
        if (a.z < 0 && !a.swim && !['box', 'pool', 'hay', 'leaves', 'pot', 'dive'].includes(a.using) && a.act !== 'air' && a.act !== 'crouch') note(`below the floor: ${a.act}`);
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
      } else if (W.mode === 'vet') {
        if (r < 0.8) { const g = W.down(rnd(-150, 150), rnd(450, 720)); ff(0.5); g?.move?.(rnd(-100, 100), rnd(480, 700)); ff(0.4); g?.up?.(); }
      } else if (W.mode === 'sleep') {
        for (const a of W.actors) tap(a.x, a.y - a.z - 60);
        if (r < 0.1) W.wakeUp();
      } else if (W.mode === 'learn') {
        const l = W.learn;
        if (r < 0.35 && l.q) { answerLearn(W, any(l.q.choices)); count('answer'); } else if (r < 0.6) tap(rnd(-330, 330), rnd(200, 740));
        else if (r < 0.65) repeat(W);
        else if (r < 0.66) { W.stopLearn(); count('left school'); }
      } else if (W.lesson) { if (r < 0.8) { followStars(W); count('lesson'); }
      } else if (W.mode === 'free') {
        if (Math.random() < 0.02) { // some go for a nap, others come out
          const mixed = [...state.pets].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(rnd(0, 5)));
          if (!choosePlaying(state, mixed.map((p) => p.id))) note('could not choose who plays');
          W.changeTeam(); count('team');
        }
        if (r < 0.015) { W.goTo(any(PLACES).id); count('somewhere else'); }
        else if (r < 0.022) { W.startPhoto(); }
        else if (r < 0.03) { W.startVet(); count('check-up'); }
        else if (r < 0.04) { W.startBath(); count('bath'); }
        else if (r < 0.045 || (r < 0.4 && W.actors.some((a) => a.pet.idea))) { W.startLearn(W.actors.find((a) => a.pet.idea)); count('school'); }
        else if (r < 0.06) { W.startSleep(); count('sleep'); }
        else if (r < 0.08) { if (!W.soapParty) { W.startBubbles(); count('bubbles'); } }
        else if (r < 0.11 && W.things.duck) { const spot = W.hunt ? Object.values(W.things).find((o) => o.duck) : W.things.duck; if (spot) { tap(spot.x + (spot.ox || 0), spot.y - 30); count('ducklings'); } }
        else if (r < 0.12 && W.things.oak) { tap(W.things.oak.x, W.things.oak.y - 160); count('song'); }
        else if (W.song?.phase === 'play' && r < 0.6) { const n = r < 0.52 ? W.song.seq[W.song.step] : 0; const o = W.things[`shroom${n}`]; tap(o.x, o.y - 70); count('mushroom'); }
        else if (r < 0.14 && W.things.coop) { const o = W.things[`nest${Math.floor(rnd(0, 3))}`]; tap(o.x, o.y - 20); count('nest'); }
        else if (r < 0.15 && W.fairies.length) { const f = any(W.fairies); tap(f.x, f.y); count('fairy'); }
        else if (r < 0.2) { const a = any(W.actors); W.holdFood(any(menu(a.pet)), rnd(-400, 400), 500, a); ff(0.5); W.moveFood(rnd(-500, 500), rnd(300, 740)); ff(0.3); W.dropFood(Math.random() < 0.2); count('food'); }
        else if (r < 0.3) { if (!W.ball.carrier) { const g = W.down(W.ball.x, W.ball.y - W.ball.z - 30); ff(0.1); g?.move?.(rnd(-400, 400), rnd(300, 700)); g?.up?.(); count('ball'); } }
        else if (r < 0.6) { tap(rnd(-v.w / 2, v.w / 2), rnd(v.y0, v.y0 + v.h)); count('tap'); }
        else if (r < 0.7) {
          const a = W.actors[Math.floor(rnd(0, W.actors.length))];
          const g = W.down(a.head().x, a.head().y);
          if (g?.move) for (let i = 0; i < 12; i++) { g.move(a.head().x + (i % 2 ? 40 : -40), a.head().y); ff(0.07); }
          g?.up?.();
          count('stroke');
        } else if (r < 0.76) { startTrick(W, any(W.actors), any(TRICKS).id); count('trick'); }
        else if (r < 0.8 && W.place === 'garden') { const i = Math.floor(rnd(0, 3)); if (state.plots[i].seed) tap(W.things[`plot${i}`].x, W.things[`plot${i}`].y - 20); else plantSeed(W, i, any(SEEDS).id); count('planter'); }
        else if (r < 0.82 && W.things.swing?.push > 0) { W.useThing('swing', W.things.swing.x); count('push'); }
        else if (r < 0.83) { const a = any(W.actors); wear(state, a.pet, any(OUTFITS).id); count('dress'); }
      }
    }
  } catch (e) { note(`crash: ${e.stack.split('\n').slice(0, 5).join(' / ')}`); }
  ui.showPhoto = showPhoto;
  return { problems: Object.fromEntries(bad), did, toys, visits, teams, eggs: state.eggs, chicks: state.chicks, plots: state.plots.map((p) => `${p.seed} ${p.stage}`), learn: JSON.stringify(state.learn), tricks: W.actors.map((a) => JSON.stringify(a.pet.tricks)) };
}

// Average milliseconds to draw one frame (16 or less keeps 60 frames a second).
export function drawTime(frames = 200) {
  const W = game().world;
  const t = performance.now();
  for (let i = 0; i < frames; i++) { W.update(1 / 60); W.draw(); }
  W.ctx.getImageData(0, 0, 1, 1); // wait for the drawing to really finish
  return (performance.now() - t) / frames;
}
