// The care activities the child starts: feeding, bath time, bubbles, the ball and bedtime.
import { rand, clamp } from '../art/draw.js';
import { FOODS } from '../../data/items.js';
import { LINES, PET_LINES, foundFavorite } from '../../data/lines.js';
import { fetch } from './behaviors.js';
import * as sound from '../audio/sound.js';

const BLANKETS = ['#8fb8ff', '#ffb0c4', '#b9e08f', '#ffd98a', '#cdb6ff'];
const RUG_SPOTS = [[-245, 686], [245, 690], [-22, 738], [-30, 626], [-480, 740]]; // where pets without a bed lie down

// ---------- food ----------

// While food is being dragged, the pet follows it and begs.
export function* followFood(a, w) {
  yield* a.land();
  while (w.heldFood) {
    const f = w.heldFood;
    a.lookAt = f;
    const dx = clamp(f.x, -w.reach, w.reach) - a.x;
    const dy = 700 - a.y;
    const h = a.head();
    a.mouth = clamp(1.5 - Math.hypot(f.x - h.x, f.y - h.y) / 170, 0, 0.9);
    const dt = yield;
    if (Math.abs(dx) > 105) a.step(dx, dy, Math.hypot(dx, dy * 1.5), dt, 1.6);
    else { a.hopZ = 0; if (Math.abs(dx) > 14) a.dir = Math.sign(dx); a.setAct('beg'); }
  }
  a.hopZ = 0;
  a.mouth = 0;
  yield* a.hold('sit', 1);
}

export function* eatFromHand(a, w, food) {
  a.hopZ = 0;
  yield* munch(a, w, food);
}

export function* eatFromFloor(a, w, food, item) {
  item.eater = a;
  while (item.z > 0) { a.lookAt = item; yield; }
  const side = a.x < item.x ? -1 : 1;
  yield* a.walkTo(item.x + side * 88, item.y - 3, 1.6);
  a.dir = -side;
  a.lookAt = null;
  a.setAct('eat');
  sound.play('munch');
  for (let t = 0; t < 1;) { const dt = yield; t += dt; item.size = 1 - t; }
  w.floorFood = w.floorFood.filter((f) => f !== item);
  yield* munch(a, w, food);
}

function* munch(a, w, food) {
  a.setAct('chew');
  sound.play('munch');
  for (let i = 0; i < 4; i++) { w.burst('crumb', a, 3); yield* a.wait(0.24); }
  const r = w.reward(a, 'food', { food });
  if (r.discovered) w.say(foundFavorite(FOODS.find((f) => f.id === food)), { name: a.pet.name });
  if (r.favorite) { w.burst('star', a, 10); sound.play('heart'); }
  yield* a.hold('joy', r.favorite ? 1.8 : 1);
}

// ---------- bath ----------

export function startBath(w, a) {
  w.mode = 'bath';
  a.dirt = Math.max(a.dirt, 0.4);
  a.foam = [];
  w.bath = { a, phase: 'in', progress: 0, dirt: a.dirt, scrubT: 0, sponge: { x: 190, y: 560, down: false }, last: null };
  w.things.tub = w.makeThing('tub');
  w.things.tub.drop = 1;
  a.run(bathTime(a, w), true);
  // Everyone else sits down to watch.
  w.actors.filter((o) => o !== a).forEach((o, i) => o.run(watchCare(o, w, (i % 2 ? 1 : -1) * (i < 2 ? 360 : 490), i < 2 ? 690 : Math.max(640, w.edge)), true));
  w.say(PET_LINES.inBath, { name: a.pet.name });
}

// The others sit down and watch a bath or a check-up.
export function* watchCare(o, w, x, y) {
  yield* o.walkTo(x, y, 1.4);
  o.dir = -Math.sign(x);
  o.setAct('watch');
  while (w.bath || w.vet) yield;
}

function* bathTime(a, w) {
  const b = w.bath;
  const tub = w.things.tub;
  yield* a.walkTo(-262, 742, 1.8);
  a.exit = { x: 262, y: 742 };
  yield* a.jumpTo(0, tub.y, 26, 0.6, 170);
  a.dir = 1;
  sound.play('splash');
  for (let i = 0; i < 22; i++) w.particle('drop', rand(-120, 120), tub.y - 110, { vx: rand(-200, 200), vy: rand(-420, -160), g: 900 });
  a.setAct('sit');
  b.phase = 'scrub';
  w.say(LINES.rubBubbles);
  let idle = 0;
  while (b.progress < 1) {
    const dt = yield;
    // Nobody scrubbing? Remind once or twice, then let the bubbles do the work.
    const was = idle;
    idle = b.scrubT > 0 ? 0 : idle + dt;
    if (Math.floor(was / 14) < Math.floor(idle / 14) && idle < 40) w.say(LINES.rubBubbles);
    if (idle > 42) b.progress += dt / 5;
    b.scrubT = Math.max(0, b.scrubT - dt);
    a.setAct(b.scrubT > 0 ? 'cuddle' : 'sit');
    a.dirt = b.dirt * (1 - b.progress);
  }
  // Rinse
  b.phase = 'rinse';
  sound.play('shower');
  a.setAct('sitUp');
  a.dirt = 0;
  for (let t = 0; t < 2;) {
    t += yield;
    for (let i = 0; i < 2; i++) w.particle('drop', rand(-110, 110), w.view.y0 + 60, { vx: 0, vy: 900, g: 500, life: 0.75 });
    if (a.foam.length && Math.random() < 0.35) a.foam.shift();
  }
  a.foam = null;
  b.phase = 'out';
  yield* a.jumpTo(262, 742, 0, 0.6, 150);
  tub.leaving = true;
  a.setAct('shake');
  sound.play('shake');
  for (let i = 0; i < 6; i++) {
    for (let k = 0; k < 4; k++) w.particle('drop', a.x + rand(-60, 60), a.y - rand(60, 180), { vx: rand(-320, 320), vy: rand(-260, -20), g: 900, life: 0.6 });
    yield* a.wait(0.12);
  }
  w.endBath();
  sound.play('sparkle');
  w.burst('sparkle', a, 14);
  w.reward(a, 'bath');
  yield* a.hold('joy', 1.3);
}

// Rubbing with the sponge: adds foam where the finger is.
export function scrub(w, x, y, moved) {
  const b = w.bath;
  b.sponge.x = x;
  b.sponge.y = y;
  if (b.phase !== 'scrub' || !b.a.hit(x, y)) return;
  b.progress = Math.min(1, b.progress + moved / 2300);
  b.scrubT = 0.4;
  if (b.a.foam.length < 34 && Math.random() < moved / 60) {
    const l = b.a.toLocal(x + rand(-26, 26), y + rand(-22, 22));
    b.a.foam.push({ x: l.x, y: l.y, r: rand(11, 24) });
    if (Math.random() < 0.4) sound.play('bubble'); else sound.play('scrub');
  }
}

// ---------- play ----------

export function startBubbles(w, a) {
  w.soapParty = { a, left: 16, next: 0.1, popped: 0 };
  a.run(popBubbles(a, w), true);
  w.actors.filter((o) => o !== a && !o.busy).forEach((o) => o.run(popBubbles(o, w)));
  w.say(LINES.popBubbles);
}

function* popBubbles(a, w) {
  yield* a.land();
  while (w.soapParty) {
    // Chase the lowest bubble that is close by.
    const b = w.soap.filter((s) => s.y > 300).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x))[0];
    if (!b) { a.setAct('sitUp'); yield; continue; }
    a.lookAt = b;
    const dx = b.x - a.dir * 40 - a.x;
    if (Math.abs(dx) > 40) {
      const dt = yield;
      a.step(dx, 700 - a.y, Math.hypot(dx, (700 - a.y) * 1.5), dt, 1.5);
      continue;
    }
    a.hopZ = 0;
    yield* a.jumpTo(a.x + a.dir * 8, a.y, 0, 0.5, clamp(a.head().y - b.y + 10, 40, 190));
    const h = a.head();
    const got = w.soap.find((s) => Math.hypot(s.x - h.x, s.y - h.y) < 160 + s.r);
    if (got) w.popSoap(got);
    yield* a.wait(0.2);
  }
  a.lookAt = null;
  yield* a.hold('joy', 1);
}

export function throwBall(w, a) {
  if (w.ball.carrier) { w.ball.carrier.run(null); w.ball.carrier = null; }
  a.run(fetch(a, w, () => w.reward(a, 'play')), true);
}

// ---------- bedtime ----------

export function startSleep(w, first) {
  w.mode = 'sleep';
  w.night = 1;
  w.waking = false;
  sound.setTune('night');
  const order = [first, ...w.actors.filter((o) => o !== first)];
  const spots = RUG_SPOTS.map(([x, y]) => [x, Math.max(y, w.edge)]);
  let bed = w.has('bed');
  order.forEach((a, i) => {
    const spot = bed ? null : spots.shift();
    bed = false;
    a.run(sleepy(a, w, spot, BLANKETS[i % BLANKETS.length]), true);
  });
  w.say(LINES.tuck);
}

function* sleepy(a, w, spot, color) {
  a.blanketColor = color;
  a.wantsTuck = false;
  try {
    yield* a.land();
    sound.play('yawn');
    yield* a.hold('yawn', 1.4);
    if (spot) {
      yield* a.walkTo(spot[0], spot[1]);
      a.dir = spot[0] > 0 ? -1 : 1;
    } else {
      const th = w.things.bed;
      yield* a.walkTo(th.x + 168, th.y + 34);
      a.using = 'bed';
      a.exit = { x: th.x + 175, y: th.y + 40 };
      yield* a.jumpTo(th.x, th.y, 16, 0.5, 60);
      a.dir = 1;
    }
    a.setAct('lie');
    a.wantsTuck = true;
    for (let t = 0; !a.blanket && !w.waking && t < 25;) t += yield;
    a.wantsTuck = false;
    a.setAct('sleep');
    if (a.blanket) w.reward(a, 'sleep');
    for (let t = 1; !w.waking;) {
      t += yield;
      if (t > 1.6) { t = 0; w.zzz(a); }
    }
    a.blanket = null;
    yield* a.hold('yawn', 1);
    yield* a.hold('stretch', 0.9);
    sound.play(a.voice);
    yield* a.land();
    yield* a.hold('joy', 0.8);
  } finally {
    a.wantsTuck = false;
    a.blanket = null;
  }
}

// Pets already asleep when the game opens (the grown-up's rest time is still running).
export function sleepNow(w) {
  w.mode = 'sleep';
  w.night = w.nightNow = 1;
  w.waking = false;
  sound.setTune('night');
  w.actors.forEach((a, i) => { [a.x, a.y] = RUG_SPOTS[i]; a.dir = a.x > 0 ? -1 : 1; a.run(resting(a, w, BLANKETS[i % BLANKETS.length]), true); });
}

function* resting(a, w, color) {
  a.blanket = color;
  a.setAct('sleep');
  try {
    for (let t = 0; !w.waking;) { t += yield; if (t > 1.6) { t = 0; w.zzz(a); } }
  } finally { a.blanket = null; }
  yield* a.hold('stretch', 1);
  yield* a.hold('joy', 1);
}

export function tuck(w, a) {
  if (!a || a.blanket || !a.wantsTuck) return false;
  a.blanket = a.blanketColor;
  sound.play('heart');
  w.burst('heart', a, 5);
  return true;
}

export function wakeUp(w) {
  w.waking = true;
  w.night = 0;
  w.mode = 'free';
  sound.setTune(w.tune);
  sound.play('bird');
  w.say(LINES.goodMorning);
}

// ---------- from place to place, and photos ----------

export function* leave(a, out, i) {
  yield* a.walkTo(out.x + (i ? (i % 2 ? 34 : -20) : 0), 612 + i * 5, 2.6);
  while (true) yield;
}

export function* arrive(a, w, i) {
  yield* a.wait(0.15 * i);
  yield* a.walkTo(rand(-320, 320), rand(Math.max(640, w.front), 735), 1.5);
  yield* a.hold('joy', 0.9);
}

export function* smile(a, w, x, y) {
  yield* a.walkTo(x, y, 2.4);
  a.dir = x > 10 ? -1 : 1;
  a.setAct('smile');
  while (w.posing) yield;
  yield* a.hold('joy', 1);
}
