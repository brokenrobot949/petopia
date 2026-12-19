// Teaching and doing tricks. To teach one, the child follows a line of stars with a finger; after a few
// tries the pet knows it for good. A wrong move does nothing, and waiting too long just ends the lesson.
import { TAU, rand, ell, ink, star, lerp, clamp } from '../art/draw.js';
import { TRICKS } from '../../data/tricks.js';
import { BAL } from '../../data/balance.js';
import { practice, knows } from '../core/rules.js';
import * as sound from '../audio/sound.js';

// Where the stars go, measured from the pet's feet.
const ring = Array.from({ length: 8 }, (_, i) => [Math.sin((i / 8) * TAU) * 165, -125 - Math.cos((i / 8) * TAU) * 135]);
const PATHS = {
  sit: [[0, -310], [0, -235], [0, -160], [0, -85]],
  paw: [[112, -112]],
  spin: [...ring, ring[0]],
  roll: [[-170, -60], [-60, -60], [60, -60], [170, -60]],
  flip: [[130, -60], [150, -190], [60, -300], [-70, -300], [-155, -190]],
  dance: [[-150, -90], [-75, -230], [0, -90], [75, -230], [150, -90]],
};
const NEAR = 74;

export const trickName = (id) => TRICKS.find((t) => t.id === id).name;

// ---------- doing a trick ----------

const DO = {
  *sit(a) {
    yield* a.hold('crouch', 0.15);
    a.squash = 1;
    yield* a.hold('sit', 1.5);
  },
  *paw(a, w) {
    a.setAct('paw');
    yield* a.wait(0.25);
    sound.play('pop');
    const h = a.head();
    for (let i = 0; i < 6; i++) w.particle('star', h.x + 62 * a.dir, h.y + 62, { vx: rand(-130, 130), vy: rand(-170, 60), life: 0.7 });
    yield* a.wait(1.3);
  },
  *spin(a, w) {
    a.setAct('joy');
    for (let i = 0; i < 8; i++) {
      a.dir = -a.dir;
      if (i % 2) { sound.play('hop'); w.particle('sparkle', a.x + rand(-60, 60), a.y - rand(20, 160), { vy: -60, life: 0.6 }); }
      yield* a.wait(0.11 + i * 0.008);
    }
    yield* a.wait(0.3);
  },
  *roll(a) {
    a.dir = a.x > 0 ? -1 : 1;
    yield* a.hold('lie', 0.3);
    a.setAct('tumble');
    for (let t = 0; t < 1.1;) {
      const dt = yield;
      t += dt;
      a.spin = TAU * Math.min(1, t / 1.1);
      a.x += a.dir * 170 * dt;
    }
    a.spin = 0;
    a.squash = 1;
    yield* a.hold('sit', 0.4);
  },
  *flip(a, w) {
    yield* a.hold('crouch', 0.3);
    sound.play('boing');
    a.setAct('air');
    for (let t = 0; t < 0.8;) {
      t += yield;
      const u = Math.min(1, t / 0.8);
      a.z = 820 * u * (1 - u);
      a.spin = -TAU * u;
    }
    a.z = 0;
    a.spin = 0;
    a.squash = 1;
    w.burst('star', a, 6);
  },
  *dance(a, w) {
    a.setAct('dance');
    for (const [i, n] of [0, 2, 4, 2, 4, 5, 7, 4, 7].entries()) {
      sound.note(n);
      w.burst('note', a, 1);
      if (i % 3 === 2) a.dir = -a.dir;
      yield* a.wait(0.28);
    }
  },
};

// Not quite there yet: a good try, and a puzzled look.
function* fumble(a, id, tries) {
  yield* a.hold('tilt', 0.8);
  if (id === 'flip' || id === 'dance' || id === 'spin') yield* a.jumpTo(a.x, a.y, 0, 0.35, 40 + tries * 30);
  if (id === 'roll' || id === 'sit') yield* a.hold('crouch', 0.5);
  if (tries > 1 && id !== 'sit') yield* a.hold(id === 'roll' ? 'lie' : 'beg', 0.7);
  a.squash = 1;
  yield* a.hold('tilt', 0.6);
}

function* perform(a, w, id) {
  yield* a.land();
  if (Math.abs(a.x) > 330 || a.y < 660) yield* a.walkTo(clamp(a.x, -200, 200), 715, 1.8);
  yield* DO[id](a, w);
  finish(a, w, id);
  yield* a.hold('joy', 0.9);
}

// Three different tricks in a row make a little show.
function finish(a, w, id) {
  if (!w.show || w.t - w.show.at > BAL.showSeconds) w.show = { done: new Set() };
  w.show.at = w.t;
  w.show.done.add(id);
  if (w.show.done.size >= BAL.showTricks) {
    w.show = null;
    sound.play('cheer');
    for (let i = 0; i < 60; i++) w.particle('confetti', rand(-0.5, 0.5) * w.view.w, w.view.y0 - rand(0, 260), { vx: rand(-40, 40), vy: rand(120, 240), g: 40, rot: rand(0, 6), vr: rand(-6, 6), hue: i % 5, life: rand(2.6, 3.8) });
    for (const o of w.actors) if (o !== a && w.free(o) && !o.using) o.run(clap(o, a));
    w.say('What a show! Hooray!');
  }
  w.reward(a, 'play');
}

function* clap(o, a) {
  o.dir = Math.sign(a.x - o.x) || 1;
  yield* o.hold('joy', 2);
}

// ---------- teaching ----------

// Do the trick if the pet knows it, otherwise start a lesson.
export function startTrick(w, a, id) {
  if (!w.calm) return;
  w.selected = a;
  if (knows(a.pet, id)) { a.run(perform(a, w, id), true); return; }
  a.run(lesson(a, w, id), true);
  w.lesson = { a, id, script: a.script, at: 0, ready: false, quiet: 0, hand: 0 };
  w.say(id === 'paw' ? `High five! Tap ${a.pet.name}’s paw.` : `Follow the stars to teach ${a.pet.name}.`);
}

function* lesson(a, w, id) {
  yield* a.land();
  yield* a.walkTo(clamp(a.x, -120, 120), 715, 1.8);
  a.dir = 1;
  const l = w.lesson;
  l.ready = true;
  a.setAct(id === 'paw' ? 'paw' : 'watch');
  while (l.at < PATHS[id].length) {
    l.quiet += yield;
    if (l.quiet > 25) { w.lesson = null; yield* a.hold('sit', 1); return; }
  }
  w.lesson = null;
  const r = practice(a.pet, id);
  if (!r) return;
  if (r.learned) {
    yield* DO[id](a, w);
    sound.play('fanfare');
    w.burst('star', a, 16);
    w.say(`${a.pet.name} learned ${id === 'paw' ? 'high five' : `to ${trickName(id).toLowerCase()}`}!`);
    finish(a, w, id);
  } else {
    yield* fumble(a, id, r.tries);
    sound.play('heart');
    w.burst('heart', a, 4);
    w.say(r.tries === 1 ? 'Good try! Once more.' : 'Nearly! One more time.');
    w.game.changed();
  }
  w.ui.trickDone();
  yield* a.hold('joy', 1);
}

const spot = (l, i) => ({ x: l.a.x + PATHS[l.id][i][0], y: l.a.y + PATHS[l.id][i][1] });

// The star to touch next, if a lesson has started.
export const nextStar = (w) => (w.lesson?.ready && w.lesson.at < PATHS[w.lesson.id].length ? spot(w.lesson, w.lesson.at) : null);

// A finger went down: follow it along the stars.
export function trace(w, x, y) {
  const touch = (px, py) => {
    const l = w.lesson;
    if (!l?.ready) return;
    l.quiet = 0;
    while (l.at < PATHS[l.id].length) {
      const s = spot(l, l.at);
      if (Math.hypot(s.x - px, s.y - py) > NEAR) break;
      l.at++;
      sound.note(l.at - 1);
      for (let i = 0; i < 5; i++) w.particle('star', s.x, s.y, { vx: rand(-140, 140), vy: rand(-140, 140), life: 0.5, size: 0.7 });
    }
  };
  touch(x, y);
  return { move: touch, up() {} };
}

export function drawLesson(ctx, w) {
  const l = w.lesson;
  if (!l?.ready) return;
  const path = PATHS[l.id];
  const left = path.length - l.at;
  if (left < 1) return;
  if (left > 1) {
    ctx.beginPath();
    for (let i = l.at; i < path.length; i++) { const s = spot(l, i); ctx[i === l.at ? 'moveTo' : 'lineTo'](s.x, s.y); }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 14; ctx.lineCap = ctx.lineJoin = 'round';
    ctx.setLineDash([2, 26]); ctx.stroke(); ctx.setLineDash([]);
  }
  for (let i = path.length - 1; i >= l.at; i--) {
    const s = spot(l, i);
    const next = i === l.at;
    const k = next ? 1 + Math.sin(w.t * 7) * 0.12 : 0.72;
    if (next) { ell(ctx, s.x, s.y, 50 * k); ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill(); }
    star(ctx, s.x, s.y, 36 * k, 0, 0.52); ink(ctx, next ? '#ffc83d' : '#ffe9a0', '#b9822a', 3.5);
  }
  // A hand shows the way until a finger has the idea
  const u = left > 1 ? Math.min(0.999, ((w.t * 0.5) / Math.max(1, left - 1)) % 1.25) * (left - 1) : 0;
  const p = spot(l, l.at + Math.floor(u));
  const q = spot(l, Math.min(path.length - 1, l.at + Math.floor(u) + 1));
  ctx.save();
  ctx.translate(lerp(p.x, q.x, u % 1), lerp(p.y, q.y, u % 1) + (left > 1 ? 0 : Math.abs(Math.sin(w.t * 5)) * 16));
  hand(ctx);
  ctx.restore();
}

function hand(ctx) {
  ctx.beginPath();
  ctx.moveTo(-9, 4); ctx.quadraticCurveTo(0, -10, 10, 4); ctx.lineTo(12, 34);
  ctx.bezierCurveTo(24, 28, 34, 32, 36, 42); ctx.bezierCurveTo(48, 40, 52, 50, 50, 64);
  ctx.bezierCurveTo(48, 92, 34, 100, 14, 100); ctx.bezierCurveTo(-8, 100, -18, 88, -30, 66);
  ctx.bezierCurveTo(-36, 54, -24, 46, -10, 60); ctx.closePath();
  ink(ctx, '#ffffff', '#7a5568', 4);
}
