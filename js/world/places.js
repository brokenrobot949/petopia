// What happens at the pond, on the farm and in the magic forest, and with the thing each season brings to the garden.
// USE_PLACES: what pets do with each thing. tapPlace: what a tap does. updatePlaces: animals and small games over time.
import { TAU, rand, pick, clamp, lerp, ell } from '../art/draw.js';
import { THINGS, drawFood } from '../art/things.js';
import { PADS, SHROOM_COLORS, drawChick, drawFairy, inLake } from '../art/places.js';
import { pickEgg, finishGame } from '../core/rules.js';
import { BAL } from '../../data/balance.js';
import { FOODS } from '../../data/items.js';
import { LINES } from '../../data/lines.js';
import { splash, shakeDry } from './garden.js';
import * as sound from '../audio/sound.js';

const DEEP = -62;                  // how far a swimming pet sinks in
const TUNE = [0, 2, 4, 5, 7];      // the note of each mushroom
const REEDS = ['reeds0', 'reeds1', 'reeds2', 'reeds3'];
const HAY = ['#f7d877', '#d9ae48', '#ffe9a6'];
const LEAF = ['#f08a4a', '#f5b94e', '#d9603f'];
const MUD = ['#8a5c3c', '#a87350'];
const PETAL = ['#ff9fd0', '#ffd3ee'];

const bits = (w, x, y, n, colors) => { for (let i = 0; i < n; i++) w.particle('bit', x + rand(-60, 60), y + rand(-16, 16), { vx: rand(-190, 190), vy: rand(-340, -120), g: 700, vr: rand(-6, 6), life: rand(0.6, 1.1), color: pick(colors) }); };
const drops = (w, a, n = 1) => { for (let i = 0; i < n; i++) w.particle('drop', a.x + rand(-60, 60), a.y - 4, { vx: rand(-60, 60), vy: rand(-150, -60), g: 700, life: 0.4, size: 0.6 }); };

// ---------- in the water ----------

function* paddle(a, w, x, y, speed = 0.85) {
  a.swim = true;
  a.den = null;
  for (let t = 0; t < 9;) {
    const dx = x - a.x;
    const dy = y - a.y;
    const d = Math.hypot(dx, dy * 1.5);
    if (d < 6) break;
    const dt = yield;
    t += dt;
    a.step(dx, dy, d, dt, speed, false);
    if (Math.random() < dt * 5) drops(w, a);
  }
  a.setAct('stand');
}

function* plunge(a, w, x, y, height = 90) {
  a.den = null;
  yield* a.jumpTo(x, y, DEEP, 0.5, height);
  a.swim = true;
  splash(w, x, y - 10, 12);
}

const bank = (w, x) => ({ x: clamp(x, -w.reach, w.reach), y: 668 });

// ---------- up on something that moves ----------

// Sit on a thing while it goes along. path(t) sets where the thing is; the pet stays at x, z from it.
function* ride(a, th, sec, path, seat) {
  for (let t = 0; t < sec;) {
    const dt = yield;
    t += dt;
    path(t, dt);
    const s = seat();
    a.x = th.x + (th.ox || 0) + s.x;
    a.z = s.z;
    a.floorZ = a.z;
  }
}

function* meet(a, w, th, x, y, dir, noise, look) {
  yield* a.walkTo(th.x + x, y);
  a.dir = dir;
  a.lookAt = { x: th.x, y: th.y + look };
  yield* a.hold('sniff', 1.1);
  th.wig = 1;
  sound.play(noise);
  w.burst('heart', a, 3);
  yield* a.hold('cuddle', 1.3);
  yield* a.jumpTo(a.x, a.y, 0, 0.45, 60);
  a.lookAt = null;
  yield* a.hold('joy', 0.8);
}

function* visitNest(a, w, th) {
  yield* a.walkTo(th.x - 96, 662);
  a.dir = 1;
  a.lookAt = { x: th.x, y: th.y - 40 };
  yield* a.hold('sniff', 1.2);
  yield* a.hold('tilt', 1.4);
  a.lookAt = null;
}

function* peepAt(a, w, th) {
  yield* a.walkTo(th.x * 0.86, 676);
  a.lookAt = { x: th.x, y: th.y - 60 };
  yield* a.hold('sniff', 1.2);
  if (th.duck) { sound.play(a.voice); yield* a.hold('beg', 1.6); } else yield* a.hold('sit', 1.2); // it can smell a duckling
  a.lookAt = null;
}

function* hopOn(a, w, th) {
  if (w.song) { yield* a.hold('sit', 1.5); return; }
  yield* a.walkTo(th.x + 16, 668);
  a.using = th.id;
  a.exit = { x: th.x + 30, y: 676 };
  yield* a.jumpTo(th.x, th.y + 0.1, 88, 0.45, 60);
  for (let i = 0; i < 3; i++) {
    if (!w.song) ring(w, th);
    th.dip = 1;
    yield* a.jumpTo(th.x, th.y + 0.1, 88, 0.42, 70);
  }
  if (!w.song) ring(w, th);
  yield* a.land();
  yield* a.hold('joy', 0.6);
}

export const USE_PLACES = {
  // ---- pond ----
  *lake(a, w) {
    const k = w.view.k;
    const x = clamp(a.x, -330 * k, 330 * k);
    yield* a.walkTo(x, 656);
    a.exit = bank(w, x);
    yield* plunge(a, w, x, 586);
    const to = (x > 0 ? -1 : 1) * rand(120, 300) * k;
    a.exit = bank(w, to);
    yield* paddle(a, w, to, 578);
    yield* a.hold('joy', 0.8);
    drops(w, a, 6);
    yield* a.land();
    yield* shakeDry(a, w);
  },

  *duck(a, w, th) {
    yield* a.walkTo(clamp(th.x + th.ox * 0.7, -300, 300), 672);
    a.lookAt = { get x() { return th.x + th.ox; }, y: th.y - 40 };
    yield* a.hold('watch', 1.5);
    sound.play('quack');
    th.wig = 1;
    yield* a.hold('beg', 1);
    yield* a.hold('sitUp', rand(1, 2.5));
    a.lookAt = null;
  },

  *frog(a, w, th) {
    yield* a.walkTo(th.x + 40, 664);
    a.lookAt = { x: th.x, y: th.y - 30 };
    for (let i = 0; i < 3; i++) { // frog hops, pet hops
      th.wig = 1;
      sound.play('ribbit');
      yield* a.hold('crouch', 0.6);
      yield* a.jumpTo(a.x, a.y, 0, 0.45, 85);
    }
    a.lookAt = null;
    yield* a.hold('joy', 0.8);
  },

  reeds0: peepAt, reeds1: peepAt, reeds2: peepAt, reeds3: peepAt,

  *pads(a, w, th) {
    const way = a.x > th.x ? -1 : 1;
    yield* a.walkTo(th.x - way * 268, 664);
    a.using = 'pads';
    th.dips ||= [0, 0, 0, 0];
    for (const i of way > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]) {
      a.exit = { x: th.x + PADS[i], y: 668 };
      yield* a.jumpTo(th.x + PADS[i], th.y + (i % 2 ? -8 : 2), 5, 0.42, 75);
      th.dips[i] = 1;
      sound.play('bubble');
      drops(w, a, 5);
      yield* a.wait(0.18);
    }
    a.exit = { x: th.x + way * 272, y: 668 };
    yield* a.land();
    yield* a.hold('joy', 0.9);
  },

  *boat(a, w, th) {
    yield* a.walkTo(th.x + 40, 664);
    a.using = 'boat';
    a.exit = { x: th.x + 40, y: 668 };
    yield* a.jumpTo(th.x + (th.ox || 0) - 26, th.y + 0.1, THINGS.boat.seat, 0.6, 130);
    sound.play('splash');
    a.setAct('ride');
    yield* ride(a, th, 10.4, (t, dt) => {
      th.ox = Math.sin((t / 10.4) * TAU * 1) * 150 * Math.min(1, w.view.k);
      a.dir = Math.cos((t / 10.4) * TAU) > 0 ? 1 : -1;
      if (Math.random() < dt * 6) w.particle('drop', th.x + th.ox - a.dir * 90, th.y, { vx: -a.dir * 70, vy: -70, g: 500, life: 0.45, size: 0.6 });
    }, () => ({ x: -26, z: THINGS.boat.seat }));
    a.exit = { x: th.x + 40, y: 668 };
    yield* a.land();
    yield* a.hold('joy', 0.9);
  },

  *dive(a, w, th) {
    yield* a.walkTo(th.x + 74, th.y + 14);
    a.using = 'dive';
    a.exit = { x: th.x + 80, y: th.y + 22 };
    const top = 186;
    yield* a.jumpTo(th.x + 6, th.y + 0.1, 92, 0.42, 40);
    yield* a.jumpTo(th.x + 6, th.y + 0.1, top, 0.42, 40);
    a.dir = -1;
    yield* a.hold('stretch', 0.7);
    while (a.x > th.x - 124) { const dt = yield; a.setAct('walk'); a.dir = -1; a.phase += dt * 9; a.x -= 95 * dt; }
    for (let i = 0; i < 2; i++) { th.dip = 1; sound.play('boing'); yield* a.jumpTo(a.x, a.y, top, 0.5, 46 + i * 34); a.dir = -1; }
    th.dip = 1;
    sound.play('whee');
    const from = { x: a.x, y: a.y };
    const to = { x: th.x - 226, y: 586 };
    a.exit = bank(w, to.x);
    a.den = null;
    a.setAct('air');
    for (let t = 0; t < 0.95;) { // head over heels
      t += yield;
      const u = Math.min(1, t / 0.95);
      a.x = lerp(from.x, to.x, u);
      a.y = lerp(from.y, to.y, u);
      a.z = lerp(top, -170, u) + 210 * 4 * u * (1 - u) * 0.55;
      a.spin = -TAU * Math.min(1, u * 1.25);
    }
    a.spin = 0;
    a.swim = true;
    splash(w, to.x, to.y - 10, 30);
    yield* a.wait(0.5);
    yield* a.sinkTo(DEEP, 0.35);
    drops(w, a, 8);
    sound.play(a.voice);
    yield* a.hold('joy', 0.9);
    yield* paddle(a, w, to.x - 40, 592);
    a.exit = bank(w, a.x);
    yield* a.land();
    a.using = null;
    yield* shakeDry(a, w);
  },

  // ---- farm ----
  nest0: visitNest, nest1: visitNest, nest2: visitNest,
  *sheep(a, w, th) { yield* meet(a, w, th, 158, 664, -1, 'baa', -80); },
  *cow(a, w, th) { yield* meet(a, w, th, 196, 660, -1, 'moo', -120); },

  *mud(a, w, th) {
    yield* a.walkTo(th.x + 170, th.y + 6);
    a.using = 'mud';
    yield* a.hold('crouch', 0.35);
    yield* a.jumpTo(th.x + 20, th.y + 4, 0, 0.5, 90);
    sound.play('squelch');
    bits(w, a.x, a.y, 14, MUD);
    for (let i = 0; i < 4; i++) {
      a.setAct('roll');
      a.muddy = 40;
      yield* a.wait(0.7);
      a.dir = -a.dir;
      sound.play('squelch');
      bits(w, a.x, a.y, 6, MUD);
    }
    yield* a.hold('joy', 0.7);
    // Somebody will be wanting a bath.
    if (!a.pet.queue.length && !a.pet.recent.slice(-2).includes('bath')) a.pet.queue.push('bath');
    yield* a.walkTo(th.x + 190, th.y + 10);
  },

  *hay(a, w, th) {
    yield* a.walkTo(th.x + 60, th.y + 62);
    a.using = 'hay';
    a.exit = { x: th.x - 60, y: th.y + 62 };
    yield* a.jumpTo(th.x + 66, th.y + 0.1, 66, 0.42, 50);
    yield* a.jumpTo(th.x + 26, th.y + 0.1, 130, 0.42, 45);
    a.dir = -1;
    sound.play(a.voice);
    yield* a.hold('joy', 0.8);
    sound.play('whee');
    a.den = null;
    yield* a.jumpTo(th.x - 92, th.y + 0.1, -96, 0.65, 130);
    th.wig = 1;
    sound.play('rustle');
    bits(w, a.x, a.y - 30, 20, HAY);
    yield* a.wait(0.8);
    a.setAct('peek');
    yield* a.sinkTo(-30, 0.18);
    sound.play('pop');
    bits(w, a.x, a.y - 60, 10, HAY);
    yield* a.wait(1.5);
    yield* a.land();
    yield* a.hold('shake', 0.6);
    bits(w, a.x, a.y - 60, 8, HAY);
    yield* a.hold('joy', 0.6);
  },

  *tractor(a, w, th) {
    yield* a.walkTo(th.x + 150, th.y - 26);
    a.using = 'tractor';
    a.exit = { x: th.x + 150, y: th.y - 22 };
    th.dir = -1;
    yield* a.jumpTo(th.x + (th.ox || 0) + 44, th.y + 0.1, THINGS.tractor.seat, 0.5, 90);
    a.setAct('ride');
    th.on2 = true;
    const far = -Math.min(620, 560 * w.view.k);
    let puff = 0;
    try {
      yield* ride(a, th, 9, (t, dt) => {
        const u = t / 9;
        th.dir = u < 0.5 ? -1 : 1;
        a.dir = th.dir;
        const before = th.ox || 0;
        th.ox = (far / 2) * (1 - Math.cos(u * TAU));
        th.roll = (th.roll || 0) + Math.abs(th.ox - before);
        if ((puff -= dt) < 0) { puff = 0.3; sound.play('chug'); w.particle('puff', th.x + th.ox + th.dir * 54, th.y - 170, { vx: rand(-20, 20), vy: -70, life: 0.9 }); }
      }, () => ({ x: -th.dir * 44, z: THINGS.tractor.seat }));
    } finally { th.on2 = false; }
    th.dir = -1;
    a.exit = { x: th.x + 150, y: th.y - 22 };
    yield* a.land();
    yield* a.hold('joy', 0.9);
  },

  // ---- magic forest ----
  *oak(a, w, th) {
    yield* a.walkTo(th.x - 160, 670);
    a.dir = 1;
    a.lookAt = { x: th.x, y: th.y - 160 };
    yield* a.hold('sitUp', 1.4);
    th.wig = 1;
    sound.play('hum');
    yield* a.hold('tilt', 1.4);
    a.lookAt = null;
    yield* a.hold('lie', rand(1.5, 3));
  },
  shroom0: hopOn, shroom1: hopOn, shroom2: hopOn, shroom3: hopOn, shroom4: hopOn,

  *cloud(a, w, th) {
    yield* a.walkTo(th.x + 168, th.y + 14);
    a.using = 'cloud';
    a.exit = { x: th.x + 160, y: th.y + 20 };
    const seat = THINGS.cloud.seat;
    yield* a.jumpTo(th.x + (th.ox || 0), th.y + 0.1, seat + (th.oy || 0), 0.5, 80);
    a.setAct('ride');
    sound.play('sparkle');
    yield* ride(a, th, 9.5, (t, dt) => {
      const u = t / 9.5;
      const up = Math.min(1, u * 5, (1 - u) * 5);
      th.oy = 215 * up * up * (3 - 2 * up);
      th.ox = 330 * (1 - Math.cos(u * TAU)) * 0.5 * Math.min(1.2, w.view.k);
      th.dir = a.dir = u < 0.5 ? 1 : -1;
      if (Math.random() < dt * 9) w.particle('sparkle', th.x + th.ox + rand(-90, 90), th.y - th.oy + 4, { vy: 60, g: 40, life: 0.9, size: 0.8 });
    }, () => ({ x: 0, z: seat + (th.oy || 0) }));
    a.exit = { x: th.x + 160, y: th.y + 20 };
    yield* a.land();
    yield* a.hold('joy', 0.9);
  },

  *pot(a, w, th) {
    yield* a.walkTo(th.x - 158, th.y - 14);
    a.using = 'pot';
    a.den = { x: th.x, half: 82, rim: 94, ears: 26 };
    a.exit = { x: th.x - 170, y: th.y - 14 };
    yield* a.jumpTo(th.x - 20, th.y + 0.1, -12, 0.55, 190);
    sound.play('splash');
    yield* a.sinkTo(-230, 0.35);
    for (let i = 0; i < 5; i++) {
      th.wig = 1;
      sound.play('bubble');
      for (let n = 0; n < 4; n++) w.particle('bit', th.x + rand(-60, 60), th.y - 100, { vx: rand(-60, 60), vy: rand(-260, -120), g: 420, life: 0.8, color: pick(SHROOM_COLORS) });
      yield* a.wait(0.3);
    }
    a.enchant();
    sound.play('grow');
    a.setAct('joy');
    yield* a.sinkTo(-14, 0.2);
    for (let n = 0; n < 16; n++) w.particle('star', th.x + rand(-50, 50), th.y - 130, { vx: rand(-220, 220), vy: rand(-330, -90), g: 260, vr: rand(-4, 4), life: 1.1 });
    yield* a.wait(0.9);
    a.den = null;
    yield* a.land();
    yield* a.hold('joy', 1.2);
  },

  *bloom(a, w, th) {
    yield* a.walkTo(th.x + 178, th.y - 22);
    a.using = 'bloom';
    a.exit = { x: th.x + 184, y: th.y - 20 };
    yield* a.jumpTo(th.x + 40, th.y + 0.1, 24, 0.5, 90);
    a.dir = -1; // the face ends up in the middle of the flower
    a.setAct('lie');
    for (let t = 0; t < 0.9;) { t += yield; th.close = Math.min(1, t / 0.9); }
    a.setAct('sleep');
    for (let i = 0; i < 3; i++) { w.zzz(a); yield* a.wait(0.9); }
    a.setAct('joy');
    sound.play('grow');
    bits(w, th.x, th.y - 150, 18, PETAL);
    for (let t = 0; t < 0.35;) { t += yield; th.close = Math.max(0, 1 - t / 0.35); }
    w.releaseButterfly(th.x, th.y - 160);
    yield* a.hold('joy', 1.1);
    yield* a.land();
  },

  // ---- one for each season, in the garden ----
  *snowman(a, w, th) {
    yield* a.walkTo(th.x - 128, th.y - 26);
    a.dir = 1;
    a.lookAt = { x: th.x, y: th.y - 120 };
    yield* a.hold('sniff', 1);
    th.wig = 1;
    sound.play('pop');
    yield* a.hold('tilt', 1);
    a.lookAt = null;
    for (let n = 0; n < 10; n++) w.particle('bit', a.x + rand(-40, 60), a.y - 6, { vx: rand(-150, 150), vy: rand(-260, -120), g: 700, life: 0.7, color: '#ffffff' });
    yield* a.jumpTo(a.x, a.y, 0, 0.5, 90);
    yield* a.hold('joy', 1);
  },

  *leaves(a, w, th) {
    yield* a.walkTo(th.x - 190, th.y - 14);
    a.using = 'leaves';
    a.exit = { x: th.x + 190, y: th.y - 14 };
    a.den = null;
    yield* a.hold('crouch', 0.5);
    yield* a.jumpTo(th.x - 20, th.y + 0.1, -96, 0.6, 150);
    for (let i = 0; i < 3; i++) {
      th.wig = 1;
      sound.play('rustle');
      bits(w, th.x, th.y - 40, 14, LEAF);
      yield* a.wait(0.55);
      a.setAct('peek');
      a.dir = -a.dir;
      yield* a.sinkTo(-26, 0.16);
      yield* a.wait(0.75);
      if (i < 2) yield* a.sinkTo(-96, 0.2);
    }
    yield* a.land();
    yield* a.hold('joy', 0.9);
  },

  *puddle(a, w, th) {
    yield* a.walkTo(th.x - 170, th.y);
    a.using = 'puddle';
    for (const x of [-50, 10, 64, 6]) {
      yield* a.jumpTo(th.x + x, th.y + 4, 0, 0.45, 90);
      splash(w, a.x, a.y - 4, 12);
      yield* a.hold('joy', 0.25);
    }
    yield* a.walkTo(th.x + 170, th.y, 1.3);
    yield* shakeDry(a, w);
  },

  *sprinkler(a, w, th) {
    yield* a.walkTo(th.x - 180, th.y - 34);
    a.using = 'sprinkler';
    for (const to of [180, -180, 180]) {
      th.wig = 1;
      sound.play('pour');
      for (let t = 0; Math.abs(th.x + to - a.x) > 8 && t < 5;) {
        const dt = yield;
        t += dt;
        a.step(th.x + to - a.x, 0, Math.abs(th.x + to - a.x), dt, 1.7);
        if (Math.random() < dt * 14) w.particle('drop', a.x + rand(-40, 40), a.y - rand(80, 190), { vy: 60, g: 600, life: 0.5, size: 0.7 });
      }
    }
    a.hopZ = 0;
    yield* shakeDry(a, w);
  },
};

// ---------- fairy dust ----------

function* floaty(a, w) {
  yield* a.land();
  sound.play('sparkle');
  a.setAct('air');
  for (let t = 0; t < 3.6;) {
    const dt = yield;
    t += dt;
    const u = Math.min(1, t / 3.6);
    a.z = 150 * Math.sin(u * Math.PI) ** 0.7;
    a.spin = Math.sin(t * 2.2) * 0.14 * Math.sin(u * Math.PI);
    if (Math.random() < dt * 14) w.particle('sparkle', a.x + rand(-70, 70), a.y - a.z - rand(0, 150), { vy: 40, life: 0.8, size: 0.8 });
  }
  a.z = 0;
  a.spin = 0;
  yield* a.hold('joy', 1);
}

// ---------- small games ----------

// What a game or a badge is waiting for comes first, even with a pet or something big in front of it.
export function asked(w, x, y) {
  const things = Object.values(w.things);
  const at = things.find((th) => ((w.hunt && th.duck) || (w.song && th.id.startsWith('shroom'))) && w.over(th, x, y, 12));
  if (at) return at.id;
  return things.find((th) => { const n = w.needs(th); return n && Math.hypot(th.x + (th.ox || 0) - x, th.y + n.y - y) < 46; })?.id;
}

// The pets sit where they hide nothing: together in the middle for the ducklings, at the sides for the song.
export function* looksOn(a, w) {
  const i = w.actors.indexOf(a);
  const n = w.actors.length;
  const x = w.hunt ? (i - (n - 1) / 2) * Math.min(120, w.reach / n) : [390, -430, 510, -540, 450][i % 5] * w.view.k;
  yield* a.walkTo(clamp(x, -w.reach, w.reach), 736 - (i % 2) * 10, 1.4);
  while (w.hunt || w.song) {
    if (w.song) a.dir = a.x > 0 ? -1 : 1; else if (Math.random() < 0.5) a.dir = -a.dir;
    yield* a.hold(pick(w.song ? ['sit', 'joy', 'sitUp'] : ['sit', 'tilt', 'sitUp']), rand(1.2, 2.6));
  }
}

const watchAll = (w) => { for (const a of w.actors) if (w.free(a)) a.run(looksOn(a, w), 'told'); };

// ---------- hide and seek with the ducklings ----------

function startHunt(w, th) {
  const spots = [...REEDS].sort(() => Math.random() - 0.5);
  th.line.forEach((d, i) => { d.hid = spots[i]; });
  w.hunt = { left: th.line.length, idle: 0 };
  watchAll(w);
  w.say(LINES.hiding);
}

function found(w, th) {
  const mum = w.things.duck;
  const d = mum.line.find((o) => o.hid === th.id);
  th.duck = false;
  d.hid = null;
  sound.play('cheep');
  sound.note(8 - w.hunt.left * 2);
  w.hunt.idle = 0;
  for (let i = 0; i < 9; i++) w.particle('star', th.x + rand(-30, 30), th.y - 60, { vx: rand(-140, 140), vy: rand(-240, -90), g: 260, vr: rand(-3, 3), life: 1 });
  if (--w.hunt.left > 0) return;
  w.hunt = null;
  mum.wig = 1;
  sound.play('quack');
  w.say(LINES.allFound);
  gameWon(w, mum.x + mum.ox, mum.y - 60);
}

// A small game is finished: coins fly, and everyone who is free jumps for joy.
function gameWon(w, x, y) {
  const { coins } = finishGame(w.game.state);
  for (let i = 0; i < coins; i++) w.flyCoin(x, y, i * 0.14);
  for (const a of w.actors) if (a.busy === 'told') a.busy = false;
  sound.play('cheer');
  const a = w.helper('play', x);
  w.reward(a, 'play');
  for (const o of w.actors) if (!o.busy && !o.using) o.run(cheer(o));
}

function* cheer(a) {
  yield* a.jumpTo(a.x, a.y, 0, 0.45, 80);
  yield* a.hold('joy', 1.4);
}

// ---------- the mushroom song ----------
// The mushrooms light up one after another; the child taps them in the same order. A wrong one only plays it again.

function ring(w, th) {
  th.lit = 1;
  th.dip = 1;
  const i = Number(th.id[6]);
  sound.note(TUNE[i]);
  w.particle('note', th.x, th.y - 120, { vx: rand(-20, 20), vy: -90, life: 1, hue: i % 4 });
}

const nextRound = (w) => { const s = w.song; Object.assign(s, { seq: Array.from({ length: BAL.songNotes[s.round] }, () => Math.floor(rand(0, 5))), phase: 'show', at: 0, step: 0, t: s.round ? 1.1 : 2.9, miss: 0, waits: 0 }); };

function startSong(w, th) {
  w.song = { round: 0 };
  watchAll(w);
  th.wig = 1;
  sound.play('hum');
  w.say(LINES.song);
  nextRound(w);
}

function tapShroom(w, th) {
  ring(w, th);
  const s = w.song;
  if (!s || s.phase !== 'play') return;
  s.t = 0;
  s.waits = 0;
  if (Number(th.id[6]) !== s.seq[s.step]) {
    s.miss++;
    w.say(LINES.goodTry);
    Object.assign(s, { phase: 'show', at: 0, step: 0, t: 1.7 });
    return;
  }
  if (++s.step < s.seq.length) return;
  for (let i = 0; i < 8; i++) w.particle('star', th.x + rand(-40, 40), th.y - 90, { vx: rand(-140, 140), vy: rand(-240, -90), g: 260, vr: rand(-3, 3), life: 1 });
  if (++s.round < BAL.songNotes.length) { sound.play('heart'); nextRound(w); return; }
  w.song = null;
  for (let i = 0; i < 5; i++) w.things[`shroom${i}`].lit = 1.6;
  w.say(LINES.songDone);
  gameWon(w, w.things.oak.x, w.things.oak.y - 260);
}

function updateSong(w, dt) {
  const s = w.song;
  s.t += s.phase === 'show' ? -dt : dt;
  if (s.phase === 'show') {
    if (s.t > 0) return;
    if (s.at < s.seq.length) { ring(w, w.things[`shroom${s.seq[s.at++]}`]); s.t = 0.72; } else Object.assign(s, { phase: 'play', t: 0 });
    return;
  }
  const next = w.things[`shroom${s.seq[s.step]}`];
  if (s.miss > 1 && s.t > 1) next.lit = Math.max(next.lit || 0, 0.25 + 0.25 * Math.sin(s.t * 5)); // a little help
  if (s.t < 9) return;
  if (++s.waits > 2) { w.song = null; return; } // nobody is playing any more
  Object.assign(s, { phase: 'show', at: 0, step: 0, t: 0 });
}

// ---------- what a tap does ----------
// Returns true when that was all; otherwise a pet comes over to use the thing as well.

export function tapPlace(w, id, th, x, y) {
  const { state } = w.game;
  if (id === 'lake') {
    if (inLake(x, y, w.view.k) && !th.leap) { th.leap = { x, y: clamp(y, 490, 600), t: 0, d: x > 0 ? -1 : 1 }; sound.play('splash'); w.particle('ring', x, y, { life: 0.6 }); }
    return Math.random() < 0.6;
  }
  if (id === 'duck') { sound.play('quack'); if (!w.hunt && th.line.every((d) => d.here >= 1)) { startHunt(w, th); return true; } return !!w.hunt; }
  if (REEDS.includes(id)) { if (th.duck) found(w, th); else { sound.play('rustle'); if (!w.hunt) w.releaseButterfly(th.x, th.y - 100); } return true; }
  if (id === 'frog') sound.play('ribbit');
  if (id === 'coop') { sound.play('cluck'); return true; }
  if (id.startsWith('nest')) { collect(w, th, state); return true; }
  if (id === 'sheep') { sound.play('baa'); bits(w, th.x, th.y - 90, 5, ['#fffaf1']); }
  if (id === 'cow') sound.play('moo');
  if (id === 'oak') { if (w.song) sound.play('hum'); else startSong(w, th); return true; }
  if (id.startsWith('shroom')) { tapShroom(w, th); return true; }
  if (id === 'tractor' && th.on2) sound.play('honk');
  if (id === 'cloud' && th.oy > 20) { sound.play('sparkle'); bits(w, th.x + th.ox, th.y - th.oy, 10, SHROOM_COLORS); }
  if (id === 'snowman') sound.play('pop');
  if (id === 'leaves') sound.play('rustle');
  if (id === 'sprinkler') sound.play('pour');
  return false;
}

function collect(w, th, state) {
  const got = pickEgg(state, th.i);
  if (!got) { sound.play('cluck'); w.say(LINES.noEgg); return; }
  sound.play('pop');
  if (got.chick) {
    w.chicks.push({ x: th.x, y: th.y + 34, z: 60, vz: 260, dir: 1, t: 0 });
    bits(w, th.x, th.y - 20, 10, ['#ffe9d2', '#fffaf1']);
    sound.play('cheep');
    w.say(LINES.chick);
  }
  for (let i = 0; i < got.coins; i++) w.flyCoin(th.x, th.y - 40, i * 0.14);
  w.game.changed();
}

// Tapping a fairy or a chick.
export function tapSmall(w, x, y) {
  const f = w.fairies.find((o) => Math.hypot(o.x - x, o.y - y) < 62);
  if (f) {
    const a = w.helper(null, f.x);
    f.shy = 1;
    sound.play('sparkle');
    for (let i = 0; i < 10; i++) w.particle('sparkle', f.x + rand(-20, 20), f.y, { vx: rand(-90, 90), vy: rand(-60, 120), life: 0.9 });
    if (w.free(a) && !a.using) { w.selected = a; a.run(floaty(a, w), 'told'); }
    return true;
  }
  const c = w.chicks.find((o) => Math.hypot(o.x - x, o.y - 24 - y) < 44);
  if (c) { c.vz = 330; sound.play('cheep'); w.particle('heart', c.x, c.y - 60, { vy: -70, life: 0.9 }); return true; }
  return false;
}

// Food let go over an animal is for them.
export function feedFriend(w, food) {
  if (FOODS.find((f) => f.id === food.id)?.petsOnly) return false;
  const th = Object.values(w.things).find((o) => THINGS[o.id].eats && w.over(o, food.x, food.y, 20));
  if (!th) return false;
  th.eat = 1.6;
  th.snack = food.id;
  sound.play('munch');
  const noise = { duck: 'quack', frog: 'ribbit', sheep: 'baa', cow: 'moo' }[th.id] || 'cluck';
  for (let i = 0; i < 6; i++) w.particle('heart', th.x + (th.ox || 0) + rand(-50, 50), th.y - rand(60, 130), { vx: rand(-40, 40), vy: rand(-110, -50), life: rand(0.9, 1.5), wait: 0.7 + i * 0.08 });
  th.thanks = noise;
  return true;
}

// ---------- every frame ----------

// Set up whoever lives here. Called when the pets arrive.
export function settle(w) {
  w.song = w.hunt = null;
  w.chicks = [];
  w.fairies = [];
  if (w.things.duck) Object.assign(w.things.duck, { ox: 0, swam: rand(0, 40), line: [0, 1, 2].map(() => ({ x: 0, dir: 1, here: 1, hid: null })) });
  if (w.things.coop) for (let i = 0; i < w.game.state.chicks; i++) w.chicks.push({ x: rand(-200, 300), y: rand(680, 730), z: 0, vz: 0, dir: 1, t: rand(0, 9) });
  if (w.things.oak) w.fairies = [['#ff8fc4', 0], ['#7fc7ff', 2.4], ['#ffd257', 4.6]].map(([color, o]) => ({ color, o, x: 0, y: 300, shy: 0 }));
}

export function updatePlaces(w, dt) {
  const { t, things, game: { state } } = w;
  for (const th of Object.values(things)) {
    if (th.lit > 0) th.lit = Math.max(0, th.lit - dt * 1.7);
    if (th.eat > 0) { th.eat -= dt; if (th.eat <= 0) { sound.play(th.thanks); th.wig = 1; } }
    if (th.dips) th.dips = th.dips.map((d) => Math.max(0, d - dt * 3));
    if (th.leap && (th.leap.t += dt) > 0.95) { w.particle('ring', th.leap.x + th.leap.d * 60, th.leap.y, { life: 0.6 }); th.leap = null; }
    if (th.id === 'sheep' || th.id === 'cow') th.hop = Math.abs(Math.sin(th.wig * Math.PI * 2)) * 16 * th.wig;
    // Rides go back to their places once nobody is on them.
    if (['boat', 'tractor', 'cloud', 'bloom'].includes(th.id) && !w.actors.some((a) => a.using === th.id)) {
      const k = Math.exp(-dt * 2);
      for (const key of ['ox', 'oy', 'close']) if (th[key]) th[key] = Math.abs(th[key]) < 1 && key !== 'close' ? 0 : th[key] * k;
    }
    if (th.id.startsWith('nest')) {
      const egg = state.nests[th.i] === 0;
      if (egg && th.egg === false) { sound.play('cluck'); th.wig = 1; }
      th.egg = egg;
    }
  }
  if (things.duck) updateDucks(w, things.duck, dt);
  if (w.song) updateSong(w, dt);
  if (things.oak) things.oak.awake = !!w.song;
  for (const f of w.fairies) {
    f.shy = Math.max(0, f.shy - dt * 0.5);
    f.x = Math.sin(t * 0.31 + f.o) * w.reach * 0.8 + Math.sin(t * 1.3 + f.o) * 40;
    f.y = 330 + Math.sin(t * 0.7 + f.o * 2) * 90 + Math.sin(t * 2.3 + f.o) * 14 - f.shy * 130;
  }
  updateChicks(w, dt);
}

// Mum swims up and down with the ducklings behind her.
function updateDucks(w, th, dt) {
  th.swam += dt;
  const at = (s) => Math.sin(s * 0.17) * 250 * w.view.k;
  th.ox = at(th.swam);
  th.dir = Math.cos(th.swam * 0.17) >= 0 ? 1 : -1;
  th.line.forEach((d, i) => {
    const mine = th.swam - 1.9 - i * 1.15;
    d.x = at(mine) - th.ox;
    d.dir = Math.cos(mine * 0.17) >= 0 ? 1 : -1;
    d.here = clamp(d.here + (d.hid ? -dt : dt) * 1.6, 0, 1);
    if (d.hid && d.here === 0 && !w.things[d.hid].duck) { w.things[d.hid].duck = true; w.things[d.hid].wig = 0.8; }
  });
  // Nobody is looking any more: they swim back by themselves.
  if (w.hunt && (w.hunt.idle += dt) > 60) {
    w.hunt = null;
    for (const d of th.line) { if (d.hid) w.things[d.hid].duck = false; d.hid = null; }
  }
  // Now and then one gives itself away.
  if (w.hunt && Math.random() < dt * 0.35) { const id = pick(th.line.filter((d) => d.hid)).hid; if (w.things[id].duck) { w.things[id].wig = 0.7; sound.play('cheep'); } }
}

// The first chick follows the pet that was touched last, and the others follow each other.
function updateChicks(w, dt) {
  let ahead = w.selected;
  for (const [i, c] of w.chicks.entries()) {
    c.t += dt;
    c.vz -= 1500 * dt;
    c.z = Math.max(0, c.z + c.vz * dt);
    if (c.z === 0) c.vz = 0;
    const gap = i ? 44 : 120;
    const dx = ahead.x - (ahead.dir || 1) * 10 - c.x;
    const dy = clamp(ahead.y + 8, 640, 744) - c.y;
    const d = Math.hypot(dx, dy * 1.5);
    c.run = d > gap + (c.run ? 0 : 26);
    if (c.run) {
      const v = Math.min(d - gap, (d > 260 ? 260 : 150) * dt);
      c.x += (dx / d) * v;
      c.y += (dy / d) * v;
      if (Math.abs(dx) > 4) c.dir = Math.sign(dx);
    }
    ahead = c;
  }
}

// Small creatures, sorted in with everything else by how near they are. Returns [y, draw] pairs.
export function smallOnes(ctx, w) {
  const list = w.chicks.map((c) => [c.y, () => {
    ell(ctx, c.x, c.y, 16, 4); ctx.fillStyle = 'rgba(90,50,60,0.18)'; ctx.fill();
    ctx.save(); ctx.translate(c.x, c.y - c.z); ctx.scale(c.dir * 1.15, 1.15); drawChick(ctx, c.t, c.run || c.z > 0); ctx.restore();
  }]);
  for (const th of Object.values(w.things)) {
    if (th.eat > 0) list.push([th.y + 0.7, () => { ctx.save(); ctx.translate(th.x + (th.ox || 0) + (THINGS[th.id].hit[2] - 26) * (th.dir || 1), th.y + THINGS[th.id].hit[1] * 0.42); drawFood(ctx, th.snack, 48 * clamp(th.eat / 1.2, 0.2, 1)); ctx.restore(); }]);
  }
  return list;
}

export function drawFairies(ctx, w) {
  for (const f of w.fairies) { ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1.25, 1.25); drawFairy(ctx, w.t + f.o, f.color); ctx.restore(); }
}

// The badge above something that has a game or a present waiting.
export function placeNeeds(w, th) {
  if (th.id === 'duck' && !w.hunt && th.line.every((d) => d.here >= 1)) return { icon: 'hunt', y: -138 };
  if (th.id === 'oak' && !w.song) return { icon: 'note', y: -466 };
  if (th.id.startsWith('nest') && th.egg) return { icon: 'pick', y: -132 };
  return null;
}
