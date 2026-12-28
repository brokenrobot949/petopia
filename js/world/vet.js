// Playing vet: a check-up on the table. The child holds each tool on the glowing ring until it fills. It is only
// pretend: pets are never ill, nothing hurts, and if nobody helps, the check-up finishes by itself.
import { rand, lerp, ell, ink } from '../art/draw.js';
import { TABLE, TOOLS, drawTarget, drawFinding } from '../art/vet.js';
import { drawIcon } from '../art/icons.js';
import { LINES, PET_LINES } from '../../data/lines.js';
import { watchCare } from './activities.js';
import * as sound from '../audio/sound.js';

const foot = (a) => ({ x: a.x + a.pose.fnx * a.s * a.dir, y: a.y - a.z + (a.pose.fny - 18) * a.s });
// A spot on the head, dx and dy from its middle, wherever the head is turned
const onHead = (a, dx, dy) => {
  const h = a.head();
  const [c, s] = [Math.cos(a.pose.headRot), Math.sin(a.pose.headRot)];
  return { x: h.x + (dx * c - dy * s) * a.s * a.dir, y: h.y + (dx * s + dy * c) * a.s };
};
const EAR = { puppy: [-66, -8], bunny: [-30, -112], kitten: [-46, -62], fox: [-46, -66], panda: [-50, -56], lion: [-52, -58] };
const STEPS = {
  heart: { line: LINES.vetHeart, act: 'sitUp', glad: 'cuddle', noise: 'heartbeat', every: 0.62, at: (a) => ({ x: a.x + 26 * a.s * a.dir, y: a.y - a.z - 72 * a.s }) },
  ears: { line: LINES.vetEars, act: 'tilt', glad: 'tilt', noise: 'sparkle', every: 0.6, at: (a) => onHead(a, ...EAR[a.pet.species]) },
  teeth: { line: LINES.vetTeeth, act: 'sit', glad: 'sit', noise: 'scrub', every: 0.16, open: 0.55, at: (a) => onHead(a, 12, 34) },
  paw: { line: LINES.vetPaw, act: 'paw', glad: 'paw', noise: 'pop', every: 9, at: foot },
};
const HOLD = 1.5; // seconds to hold each tool in place
const NEAR = 92;

export function startVet(w, a) {
  w.mode = 'vet';
  const rest = ['ears', 'teeth', 'paw'];
  rest.splice(Math.floor(rand(0, 3)), 1);
  w.vet = { a, steps: ['heart', ...rest], i: 0, phase: 'in', progress: 0, idle: 0, next: 0, tool: { x: 230, y: 560, down: false }, helping: false };
  w.things.table = w.makeThing('table');
  w.things.table.drop = 1;
  a.run(checkUp(a, w), true);
  w.actors.filter((o) => o !== a).forEach((o, i) => o.run(watchCare(o, w, (i % 2 ? 1 : -1) * (i < 2 ? 360 : 490), i < 2 ? 690 : 662), true));
  w.say(PET_LINES.vet, { name: a.pet.name });
}

function* checkUp(a, w) {
  const v = w.vet;
  const table = w.things.table;
  yield* a.walkTo(-232, 742, 1.8);
  a.exit = { x: 240, y: 742 };
  yield* a.jumpTo(-14, table.y + 0.1, TABLE.seat, 0.6, 130);
  a.dir = 1;
  a.setAct('sit');
  yield* a.wait(0.5);
  for (v.i = 0; v.i < v.steps.length; v.i++) {
    const s = STEPS[v.steps[v.i]];
    Object.assign(v, { phase: 'step', progress: 0, idle: 0, next: 0 });
    w.say(s.line);
    while (v.progress < 1) {
      const dt = yield;
      const spot = s.at(a);
      v.helping = v.tool.down && Math.hypot(v.tool.x - spot.x, v.tool.y - spot.y) < NEAR;
      const was = v.idle;
      v.idle = v.helping ? 0 : v.idle + dt;
      if (Math.floor(was / 13) < Math.floor(v.idle / 13) && v.idle < 30) w.say(s.line);
      const alone = v.idle > 34;
      if (v.helping || alone) {
        v.progress = Math.min(1, v.progress + dt / HOLD);
        if ((v.next -= dt) < 0) { v.next = s.every; sound.play(s.noise); }
      }
      a.setAct(v.helping ? s.glad : s.act);
      a.mouth = s.open ? s.open + (v.helping ? Math.sin(v.progress * 40) * 0.12 : 0) : 0;
    }
    a.mouth = 0;
    v.helping = false;
    v.phase = 'done';
    if (v.steps[v.i] === 'paw') a.plaster = 150;
    sound.play('heart');
    w.burst('sparkle', a, 10);
    yield* a.hold(v.steps[v.i] === 'paw' ? 'paw' : 'joy', 0.9);
  }
  v.phase = 'out';
  w.say(LINES.vetDone);
  sound.play('fanfare');
  w.burst('star', a, 16);
  yield* a.hold('joy', 1.2);
  yield* a.land();
  table.leaving = true;
  w.endVet();
  w.reward(a, 'vet');
  yield* a.hold('joy', 1.3);
}

// The rest of a touch, while a check-up is going on.
export function holdTool(w, x, y) {
  const { tool } = w.vet;
  Object.assign(tool, { x, y, down: true });
  const v = w.vet;
  const step = v.phase === 'step' && STEPS[v.steps[v.i]];
  if (step) { const s = step.at(v.a); if (Math.hypot(x - s.x, y - s.y) < NEAR) v.progress = Math.min(1, v.progress + 0.2); } // quick taps work too
  return { move: (nx, ny) => Object.assign(tool, { x: nx, y: ny }), up: () => { tool.down = false; } };
}

export function drawVet(ctx, w) {
  const v = w.vet;
  const { t } = w;
  // How far along: one round picture for each tool
  v.steps.forEach((id, i) => {
    const x = (i - 1) * 124;
    const done = i < v.i || (i === v.i && v.phase !== 'step' && v.phase !== 'in');
    ell(ctx, x, 806, 47); ink(ctx, done ? '#d9f2d3' : '#fffdf8', i === v.i && v.phase === 'step' ? '#ffb547' : 'rgba(122,85,104,0.5)', i === v.i && v.phase === 'step' ? 6 : 3);
    ctx.save(); ctx.translate(x, 806); drawIcon(ctx, `vet-${id}`, 66, t); ctx.restore();
    if (done) { ell(ctx, x + 32, 776, 17); ink(ctx, '#55b86a', '#ffffff', 3); ctx.save(); ctx.translate(x + 32, 776); drawIcon(ctx, 'yes', 28); ctx.restore(); }
  });
  if (v.phase !== 'step') return;
  const id = v.steps[v.i];
  const spot = STEPS[id].at(v.a);
  if (v.helping) drawFinding(ctx, id, spot.x + (id === 'heart' ? 118 : 0), spot.y - (id === 'heart' ? 60 : 0), t);
  drawTarget(ctx, spot.x, spot.y, t, v.progress);
  let { x, y } = v.tool;
  if (!v.tool.down) { // show how: the tool glides over to the ring by itself
    const u = Math.min(1, (t % 2.6) / 1.5);
    const q = u * u * (3 - 2 * u);
    x = lerp(spot.x + 210, spot.x, q);
    y = lerp(spot.y + 60, spot.y, q);
    ctx.globalAlpha = 0.85;
  }
  ctx.save(); ctx.translate(x, y); if (id === 'teeth' && v.helping) ctx.translate(Math.sin(t * 22) * 9, 0); TOOLS[id](ctx, t); ctx.restore();
  ctx.globalAlpha = 1;
}
