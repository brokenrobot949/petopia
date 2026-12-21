// What pets do in the room, on their own or when the child taps something.
// Each script is a little story told in steps: walk here, sit, look, hop. a = the pet, w = the room.
import { rand, pick, clamp, TAU } from '../art/draw.js';
import { PIANO_KEYS } from '../art/things.js';
import { USE_GARDEN } from './garden.js';
import { USE_PLACES } from './places.js';
import * as sound from '../audio/sound.js';

// ---------- using things ----------
export const USE = {
  *rug(a, w, th) {
    yield* a.walkTo(th.x + rand(-90, 90), th.y + rand(-6, 22));
    yield* a.hold('roll', 2.6);
    yield* a.hold('lie', rand(1.5, 3));
  },

  *plant(a, w, th) {
    yield* a.walkTo(th.x - 108, th.y + 14);
    a.dir = 1;
    yield* a.hold('sniff', 1.3);
    th.wig = 1;
    sound.play('rustle');
    w.releaseButterfly(th.x - 10, th.y - 190);
    a.lookAt = w.fly;
    yield* a.hold('stand', 1.6);
    a.lookAt = null;
  },

  *window(a, w, th) {
    yield* a.walkTo(th.x + rand(-50, 40), 588);
    a.setAct('sitUp');
    yield* a.wait(0.7);
    w.callBird();
    a.lookAt = { x: w.bird.x, y: w.bird.y - 20 };
    yield* a.wait(rand(3.5, 5));
    a.lookAt = null;
  },

  *water(a, w, th) {
    yield* a.walkTo(th.x + 92, th.y + 3);
    a.dir = -1;
    a.using = 'water';
    a.setAct('drink');
    th.busy = true;
    try {
      for (let i = 0; i < 9; i++) { sound.play('lap'); yield* a.wait(0.3); }
    } finally { th.busy = false; }
    yield* a.hold('chew', 0.8);
  },

  *lamp(a, w, th) {
    yield* a.walkTo(th.x + 105, th.y + 45);
    a.dir = -1;
    a.lookAt = { x: th.x, y: th.y - 290 };
    yield* a.hold('sitUp', 1.6);
    a.lookAt = null;
  },

  *bed(a, w, th) {
    yield* a.walkTo(th.x + 168, th.y + 34);
    a.using = 'bed';
    a.exit = { x: th.x + 175, y: th.y + 40 };
    yield* a.jumpTo(th.x, th.y, 16, 0.5, 70);
    for (const d of [1, -1, 1]) { a.dir = d; yield* a.wait(0.24); }
    yield* a.hold('lie', 1);
    a.setAct('sleep');
    for (let i = 0; i < 6; i++) { w.zzz(a); yield* a.wait(1.1); }
    yield* a.hold('stretch', 0.9);
    yield* a.land();
  },

  *box(a, w, th) {
    yield* a.walkTo(th.x - 155, th.y - 38);
    a.using = 'box';
    a.den = { x: th.x, half: 92, rim: 96, ears: 33 }; // ears may overhang the rim, tails may not
    a.exit = { x: th.x - 165, y: th.y - 30 };
    const middle = () => th.x - 32 * a.dir; // heads sit forward of the body, so this centers the face
    yield* a.jumpTo(th.x - 32, th.y, -18, 0.5, 120);
    sound.play('rustle');
    th.wig = 1;
    // Hide, then pop up again
    for (let i = 0; i < 3; i++) {
      yield* a.sinkTo(-190, 0.28);
      yield* a.wait(rand(0.6, 1.2));
      th.wig = 0.7;
      a.dir = -a.dir;
      a.x = middle();
      a.setAct('peek');
      yield* a.sinkTo(-18, 0.16);
      sound.play(i === 2 ? a.voice : 'pop');
      if (i === 2) w.burst('star', a, 6);
      yield* a.wait(rand(0.8, 1.3));
    }
    yield* a.land();
    a.floorZ = 0;
  },

  *fish(a, w, th) {
    yield* a.walkTo(th.x - 128, th.y + 34);
    a.dir = 1;
    a.setAct('watch');
    for (let i = 0; i < 3; i++) {
      a.lookAt = { x: th.x + rand(-20, 20), y: th.y - 176 };
      yield* a.wait(1.2);
      if (i === 1) {
        yield* a.hold('beg', 0.8);
        th.wig = 1;
        sound.play('bubble');
        a.setAct('watch');
      }
    }
    a.lookAt = null;
  },

  *piano(a, w, th) {
    yield* a.walkTo(th.x - 168, th.y - 2);
    a.using = 'piano';
    let last = -1;
    for (const to of [th.x + 138, th.x - 120, th.x + 10]) {
      while (Math.abs(to - a.x) > 5) {
        const dt = yield;
        const dx = to - a.x;
        a.step(dx, 0, Math.abs(dx), dt, 0.75);
        const key = clamp(Math.floor((a.x - th.x + 145) / 37), 0, PIANO_KEYS - 1);
        if (key !== last) { last = key; w.pianoKey(key); w.burst('note', a, 1); }
      }
      a.hopZ = 0;
    }
    a.setAct('joy');
    for (const k of [0, 2, 4, 7]) { w.pianoKey(k); yield* a.wait(0.2); }
    yield* a.wait(0.5);
  },

  *trampoline(a, w, th) {
    yield* a.walkTo(th.x - 165, th.y + 48);
    a.using = 'trampoline';
    a.exit = { x: th.x + (Math.random() < 0.5 ? -165 : 150), y: th.y + 55 };
    yield* a.jumpTo(th.x, th.y + 1, 60, 0.5, 100);
    for (let i = 0; i < 6; i++) {
      th.dip = 1;
      sound.play('boing');
      const height = 85 + i * 17;
      const dur = 0.56 + i * 0.035;
      const flip = i === 3 || i === 5;
      a.setAct('air');
      for (let t = 0; t < dur;) {
        t += yield;
        const u = Math.min(1, t / dur);
        a.z = 60 + height * 4 * u * (1 - u);
        a.spin = flip ? -TAU * u : 0;
      }
      a.z = 60;
      a.spin = 0;
      a.squash = 1;
      if (flip) w.burst('star', a, 5);
    }
    th.dip = 1;
    yield* a.hold('joy', 0.7);
    yield* a.land();
  },

  *tower(a, w, th) {
    yield* a.walkTo(th.x - 165, th.y + 36);
    a.using = 'tower';
    a.exit = { x: th.x - 150, y: th.y + 55 };
    yield* a.jumpTo(th.x - 58, th.y + 1, 110, 0.5, 60);
    yield* a.wait(0.25);
    yield* a.jumpTo(th.x + 18, th.y + 1, 222, 0.5, 60);
    a.dir = -1;
    a.setAct('sit');
    yield* a.wait(1.2);
    sound.play(a.voice);
    yield* a.wait(rand(2, 4));
    yield* a.hold('lie', 2.5);
    yield* a.jumpTo(th.x - 58, th.y + 1, 110, 0.4, 40);
    yield* a.land();
  },

  *lights(a, w, th) {
    yield* a.walkTo(rand(-140, 140), 650);
    a.lookAt = { x: a.x + a.dir * 60, y: 60 };
    yield* a.hold('sitUp', 2);
    th.set = (th.set || 0) + 1;
    sound.play('sparkle');
    yield* a.hold('beg', 1.4);
    a.lookAt = null;
  },

  *ball(a, w) {
    yield* fetch(a, w);
  },

  ...USE_GARDEN,
  ...USE_PLACES,
};

// Run after the ball, pick it up and trot back to the middle. onDone runs if a child threw it.
export function* fetch(a, w, onDone = null) {
  const b = w.ball;
  if (!b) return;
  for (let t = 0; t < 7;) {
    if (b.held) { // the child picked it up again: wait for the next throw
      a.lookAt = b;
      a.setAct('crouch');
      t = 0;
      yield;
      continue;
    }
    const dx = b.x - a.x;
    const dy = b.y - 4 - a.y;
    const d = Math.hypot(dx, dy * 1.5);
    if (d < 62 && b.z < 110) break;
    a.lookAt = { x: b.x, y: b.y - b.z };
    const dt = yield;
    t += dt;
    a.step(dx, dy, d, dt, 1.75);
  }
  a.hopZ = 0;
  a.lookAt = null;
  b.carrier = a;
  sound.play('bonk');
  try {
    yield* a.hold('joy', 0.5);
    yield* a.walkTo(clamp(a.x * 0.2, -150, 150) + rand(-50, 50), 735, 1.2);
  } finally {
    if (b.carrier === a) { b.carrier = null; b.z = 70; b.vx = a.dir * 70; b.vy = 0; b.vz = 120; }
  }
  if (onDone) onDone();
  yield* a.hold('joy', 1);
}

// ---------- moods ----------

export function* wander(a, w) {
  yield* a.walkTo(rand(-1, 1) * w.reach * 0.9, rand(w.front, 738));
  yield* a.hold(pick(['sit', 'stand', 'watch', 'lie']), rand(1.2, 2.8));
}

// Come to the front and ask.
export function* ask(a, w) {
  yield* a.walkTo(rand(-260, 260), rand(690, 738));
  yield* a.hold('beg', 1.5);
  yield* a.hold('sit', rand(1.5, 3));
}

export function* hello(a) {
  yield* a.land();
  a.squash = 1;
  yield* a.hold('joy', 1.1);
}

export function* chaseButterfly(a, w) {
  for (let i = 0; i < 3 && w.fly; i++) {
    yield* a.walkTo(w.fly.x - 40, clamp(a.y, Math.max(640, w.edge), 730), 1.5);
    if (!w.fly) break;
    a.lookAt = w.fly;
    yield* a.hold('crouch', 0.35);
    yield* a.jumpTo(a.x + a.dir * 30, a.y, 0, 0.55, 130);
    if (w.fly) w.fly.scare = 1;
  }
  a.lookAt = null;
  yield* a.hold('sit', 1);
}

// Two pets together: cuddle up, or play chase.
export function friends(a, b, w) {
  if (Math.random() < 0.5) {
    const mid = clamp((a.x + b.x) / 2, -w.reach + 130, w.reach - 130);
    const y = clamp((a.y + b.y) / 2, 660, 725);
    const left = a.x < b.x ? a : b;
    const meet = { here: 0 };
    for (const me of [a, b]) me.run(nuzzle(me, w, mid + (me === left ? -82 : 82), y, me === left ? 1 : -1, meet));
  } else {
    a.run(runAbout(a, w));
    b.run(tag(b, a));
  }
}

function* nuzzle(a, w, x, y, dir, meet) {
  yield* a.walkTo(x, y, 1.2);
  a.dir = dir;
  meet.here++;
  a.setAct('sit');
  for (let t = 0; meet.here < 2 && t < 6;) t += yield;
  a.setAct('cuddle');
  for (let i = 0; i < 3; i++) { if (dir > 0) w.burst('heart', a, 2); yield* a.wait(0.8); }
}

function* runAbout(a, w) {
  yield* a.hold('joy', 0.5);
  for (let i = 0; i < 4; i++) yield* a.walkTo((i % 2 ? 1 : -1) * rand(150, 420) * Math.sign(a.x || 1), rand(650, 735), 1.8);
  yield* a.hold('joy', 1);
}

function* tag(a, other) {
  for (let t = 0; t < 7;) {
    const dt = yield;
    t += dt;
    const dx = other.x - other.dir * 130 - a.x;
    const dy = other.y - 6 - a.y;
    const d = Math.hypot(dx, dy * 1.5);
    if (d > 24) a.step(dx, dy, d, dt, 1.7); else { a.hopZ = 0; a.setAct('joy'); }
    if (!other.script) break;
  }
  a.hopZ = 0;
  yield* a.hold('joy', 0.8);
}

const PLAIN = new Set(['window', 'plant', 'water', 'rug', 'tree', 'lake', 'duck', 'frog', 'sheep', 'cow', 'oak']);
const MANY = /^(plot|reeds|nest|shroom)/; // there are several of these, so each one is a rarer choice

// Pick the next thing to do when nobody is asking for anything.
export function nextIdle(a, w) {
  const options = [];
  const add = (id, weight, go) => { if (!a.recent.includes(id)) options.push({ id, weight, go }); };
  add('wander', 1.6, () => a.run(wander(a, w)));
  for (const id of Object.keys(USE)) {
    if (id === 'lamp' || !w.has(id) || w.inUse(id, a)) continue;
    if (id === 'ball' && (w.ball.held || w.ball.carrier)) continue;
    add(id, MANY.test(id) ? 0.4 : PLAIN.has(id) ? 1 : 1.7, () => a.run(USE[id](a, w, w.things[id]), false, id));
  }
  if (w.fly) add('butterfly', 5, () => a.run(chaseButterfly(a, w)));
  if (a.pet.wish) add('ask', 4, () => a.run(ask(a, w)));
  const buddy = w.actors.find((o) => o !== a && !o.busy && !o.using);
  if (buddy) add('friend', 2.4, () => friends(a, buddy, w));
  let roll = Math.random() * options.reduce((s, o) => s + o.weight, 0);
  const choice = options.find((o) => (roll -= o.weight) <= 0) || options[0];
  if (!choice) { a.recent = []; return; }
  a.recent = [...a.recent, choice.id].slice(-2);
  choice.go();
}
