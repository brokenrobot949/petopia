// What happens in the garden: what pets do with each thing, and planting, watering and picking.
import { rand, clamp, lerp } from '../art/draw.js';
import { slidePath, SWING, APPLES } from '../art/garden.js';
import { plant, water, pickPlant, ready } from '../core/rules.js';
import { BAL } from '../../data/balance.js';
import { LINES, picked } from '../../data/lines.js';
import * as sound from '../audio/sound.js';

export const splash = (w, x, y, n) => {
  sound.play('splash');
  for (let i = 0; i < n; i++) w.particle('drop', x + rand(-70, 70), y, { vx: rand(-220, 220), vy: rand(-430, -160), g: 900, life: 0.8 });
};

// Out of the water: shake, shake, shake.
export function* shakeDry(a, w) {
  a.setAct('shake');
  sound.play('shake');
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 3; k++) w.particle('drop', a.x + rand(-50, 50), a.y - rand(60, 170), { vx: rand(-300, 300), vy: rand(-240, -20), g: 900, life: 0.6 });
    yield* a.wait(0.12);
  }
  yield* a.hold('joy', 0.7);
}

function* visitPlot(a, w, th) {
  yield* a.walkTo(th.x - 112, th.y + 40);
  a.dir = 1;
  const p = th.plot;
  if (!p.seed) { yield* a.hold('sniff', 1.4); yield* a.hold('tilt', 1); return; }
  a.lookAt = { x: th.x, y: th.y - 90 };
  yield* a.hold('sniff', 1.4);
  th.wig = 1;
  if (p.stage === 2 && p.seed === 'flower') w.releaseButterfly(th.x, th.y - 150);
  yield* a.hold(p.stage === 2 ? 'beg' : 'sit', 1.6);
  a.lookAt = null;
}

export const USE_GARDEN = {
  plot0: visitPlot,
  plot1: visitPlot,
  plot2: visitPlot,

  *tree(a, w, th) {
    yield* a.walkTo(th.x - rand(60, 130), th.y + 62);
    a.dir = 1;
    a.lookAt = { x: th.x - 20, y: th.y - 260 };
    yield* a.hold('sitUp', 1.6);
    a.lookAt = null;
    yield* a.hold('lie', rand(2.5, 4));
  },

  *pool(a, w, th) {
    yield* a.walkTo(th.x + 205, th.y - 12);
    a.using = 'pool';
    a.exit = { x: th.x + 215, y: th.y - 14 };
    yield* a.jumpTo(th.x - 10, th.y, 8, 0.55, 150);
    splash(w, a.x, th.y - 50, 16);
    for (let i = 0; i < 3; i++) {
      yield* a.hold('joy', 0.6);
      a.dir = -a.dir;
      yield* a.jumpTo(th.x + a.dir * 26, th.y, 8, 0.42, 60);
      splash(w, a.x, th.y - 50, 9);
    }
    yield* a.hold('sit', rand(1, 2));
    yield* a.land();
    yield* shakeDry(a, w);
  },

  *tunnel(a, w, th) {
    yield* a.walkTo(th.x - 235, th.y - 4);
    a.using = 'tunnel';
    a.dir = 1;
    yield* a.hold('crouch', 0.4);
    a.y = th.y + 0.1; // between the back and the front of the tunnel
    const end = Math.min(th.x + 215, w.reach);
    let giggled = false;
    while (a.x < end) {
      const dt = yield;
      a.dir = 1;
      a.setAct('crawl');
      a.phase += dt * 11;
      a.x += 135 * dt;
      if (Math.abs(a.x - th.x) < 60) th.wig = 0.6;
      if (!giggled && a.x > th.x) { giggled = true; sound.play('rustle'); }
    }
    a.using = null;
    a.setAct('stand');
    sound.play(a.voice);
    w.burst('star', a, 6);
    yield* a.hold('joy', 1);
  },

  *slide(a, w, th) {
    yield* a.walkTo(th.x - 178, th.y + 30);
    a.using = 'slide';
    a.exit = { x: Math.min(th.x + 205, w.reach), y: th.y + 34 };
    yield* a.jumpTo(th.x - 100, th.y + 0.1, 78, 0.4, 40);
    yield* a.jumpTo(th.x - 52, th.y + 0.1, 190, 0.5, 40);
    a.dir = 1;
    yield* a.hold('joy', 0.5);
    sound.play('whee');
    a.setAct('ride');
    for (let t = 0; t < 0.95;) {
      t += yield;
      const u = Math.min(1, t / 0.95);
      const p = slidePath(u * u);
      a.x = th.x + p.x;
      a.z = p.z + 8;
      a.floorZ = a.z;
      a.spin = 0.62 * Math.sqrt(1 - u * u);
    }
    a.spin = 0;
    yield* a.land();
    w.burst('star', a, 5);
    yield* a.hold('joy', 0.8);
  },

  *swing(a, w, th) {
    yield* a.walkTo(th.x + 165, th.y + 26);
    a.using = 'swing';
    a.exit = { x: th.x + 170, y: th.y + 34 };
    const seat = SWING.top - SWING.rope;
    yield* a.jumpTo(th.x, th.y + 0.1, seat, 0.5, 60);
    a.dir = -1;
    a.setAct('ride');
    th.push = 0.34;
    try {
      for (let t = 0, f = 0; t < 8;) {
        const dt = yield;
        t += dt;
        f += dt * 2.5;
        if (t > 6.4) th.push *= Math.exp(-dt * 2.4);
        const before = th.ang || 0;
        th.ang = Math.sin(f) * th.push;
        if (before <= 0 && th.ang > 0 && th.push > 0.5) sound.play('whee');
        a.x = th.x + Math.sin(th.ang) * SWING.rope;
        a.z = seat + (1 - Math.cos(th.ang)) * SWING.rope;
        a.floorZ = a.z;
        a.spin = th.ang; // drawn facing left, so this leans with the ropes
      }
    } finally { th.ang = 0; th.push = 0; }
    a.spin = 0;
    a.x = th.x;
    a.z = seat;
    yield* a.land();
    yield* a.hold('joy', 0.8);
  },
};

// ---------- what a tap does ----------

export function tapPlot(w, i) {
  const { state } = w.game;
  const th = w.things[`plot${i}`];
  const p = state.plots[i];
  if (th.can > 0) return;
  if (!p.seed) { sound.play('tap'); w.ui.openSeeds(i); return; }
  if (ready(p)) { pickUp(w, i, th); return; }
  if (p.dry) {
    water(state, i);
    th.can = 1.7;
    sound.play('pour');
    send(w, th, watchWater);
    w.game.changed();
    return;
  }
  th.wig = 1;
  sound.play('rustle');
  w.say(LINES.growing);
}

export function plantSeed(w, i, seed) {
  if (!plant(w.game.state, i, seed)) return;
  const th = w.things[`plot${i}`];
  th.size = 0.2;
  send(w, th, digAt);
  w.say(LINES.water);
  w.game.changed();
}

// Ask a pet that isn't busy to come over.
function send(w, th, script) {
  const a = w.helper(null, th.x);
  if (!w.free(a)) return;
  w.selected = a;
  a.run(script(a, w, th), 'told');
}

function* digAt(a, w, th) {
  yield* a.walkTo(th.x - 118, th.y + 34, 1.7);
  a.dir = 1;
  a.setAct('dig');
  sound.play('dig');
  for (let i = 0; i < 6; i++) {
    w.particle('dirt', th.x - 30, th.y - 48, { vx: rand(-120, 60), vy: rand(-260, -120), g: 900, life: 0.6 });
    yield* a.wait(0.15);
  }
  yield* a.hold('joy', 0.8);
}

function* watchWater(a, w, th) {
  yield* a.walkTo(th.x - 125, th.y + 42, 1.7);
  a.dir = 1;
  a.lookAt = { x: th.x, y: th.y - 80 };
  yield* a.hold('watch', 1.6);
  a.lookAt = null;
}

function* smellFlower(a, w, th) {
  yield* a.walkTo(th.x - 118, th.y + 38, 1.7);
  a.dir = 1;
  yield* a.hold('sniff', 0.8);
  w.burst('heart', a, 5);
  yield* a.hold('joy', 1);
}

function pickUp(w, i, th) {
  const got = pickPlant(w.game.state, i);
  sound.play('pop');
  for (let n = 0; n < got.coins; n++) w.flyCoin(th.x, th.y - 120, n * 0.16);
  for (let n = 0; n < 8; n++) w.particle('star', th.x + rand(-40, 40), th.y - rand(60, 120), { vx: rand(-120, 120), vy: rand(-240, -90), g: 260, vr: rand(-3, 3), life: 1 });
  th.size = 0.2;
  if (got.seed.food) {
    w.say(picked(got.seed));
    w.tossFood(got.seed.food, th.x, th.y - 110);
  } else {
    w.say(LINES.flower);
    w.releaseButterfly(th.x, th.y - 130);
    send(w, th, smellFlower);
  }
  w.game.changed();
}

// An apple drops from the tree and a pet runs to eat it.
export function shakeTree(w, th) {
  th.wig = 1;
  sound.play('rustle');
  const ripe = APPLES.map((_, n) => n).filter((n) => th.fruit[n] >= 1);
  if (!ripe.length) { w.say(LINES.apples); return; }
  const i = ripe[Math.floor(Math.random() * ripe.length)];
  th.fruit[i] = 0;
  const [x, y] = APPLES[i];
  w.tossFood('apple', clamp(th.x + x, -w.reach, w.reach), th.y + y);
}

export function updateGarden(w, dt) {
  for (const th of Object.values(w.things)) {
    if (th.fruit) th.fruit = th.fruit.map((f) => Math.min(1, f + dt / BAL.appleSeconds));
    if (!th.plot) continue;
    th.size = lerp(th.size, [0.2, 0.55, 1][th.plot.seed ? th.plot.stage : 0], 1 - Math.exp(-dt * 3));
    th.bounce = ready(th.plot);
    if (th.can > 0) {
      th.can -= dt;
      if (th.can < 1.45 && th.can > 0.25) for (let i = 0; i < 2; i++) w.particle('drop', th.x - 6 + rand(-24, 24), th.y - 162, { vx: rand(-30, 10), vy: 120, g: 900, life: 0.42, size: 0.7 });
    }
  }
}

// The little badge above a planter: plant me, water me, or pick me.
export function plotNeeds(th) {
  const p = th.plot;
  if (!p || th.can > 0) return null;
  if (!p.seed) return 'plus';
  if (ready(p)) return 'pick';
  return p.dry ? 'drop' : null;
}

export function sparkleGrown(w, i) {
  const th = w.things[`plot${i}`];
  if (!th) return;
  sound.play('grow');
  th.wig = 0.6;
  for (let n = 0; n < 9; n++) w.particle('sparkle', th.x + rand(-60, 60), th.y - rand(50, 140), { vy: -50, life: rand(0.6, 1.1) });
}
