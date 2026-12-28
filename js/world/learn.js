// Playing school: a pet sits beside a chalkboard and asks a few questions, either adding treats or finding a word's
// picture. A wrong answer is never a failure: the pet helps, and the child tries again. The answers are the big buttons
// in the tray (js/ui/ui.js); the questions come from js/core/learn.js.
import { rand, pick, clamp, rr, ink, ell } from '../art/draw.js';
import { drawFood } from '../art/things.js';
import { CHALK, chalk, drawStars } from '../art/board.js';
import { drawWord } from '../art/words.js';
import { menu } from '../core/rules.js';
import { kindFor, question, answered, beginLesson, finishLesson, wordOf } from '../core/learn.js';
import { BAL } from '../../data/balance.js';
import { LINES, PET_LINES, PRAISE, count, have, more, sum, which, that } from '../../data/lines.js';
import * as sound from '../audio/sound.js';

const LEAVE = 100; // seconds of nobody there before school closes by itself
const ROWS = [[], [1], [2], [2, 1], [2, 2], [3, 2], [3, 3], [3, 3, 1], [3, 3, 2], [3, 3, 3]];
const MID = -404;  // the height of the middle of the pictures on the board
const SIDE = 172;  // how far each group of treats is from the middle of the board

// Where the treats of one group go, laid out in neat rows.
function group(n, side) {
  const rows = ROWS[n];
  const gap = n === 1 ? 120 : rows[0] < 3 ? 102 : 86; // three in a row have to fit beside each other without touching
  return rows.flatMap((many, r) => Array.from({ length: many }, (_, i) => ({
    x: side * SIDE + (i - (many - 1) / 2) * gap, y: MID + (r - (rows.length - 1) / 2) * gap, size: gap * (rows[0] < 3 ? 0.9 : 0.82), side, show: 0, hop: 0, n: 0,
  })));
}

export function startLearn(w, a) {
  const { state } = w.game;
  w.mode = 'learn';
  const l = (w.learn = { a, asked: beginLesson(state, a.pet), done: 0, pop: 1, q: null, items: [], tried: new Set() });
  const th = (w.things.board = w.makeThing('board'));
  th.drop = 1;
  th.show = (ctx, t) => drawWork(ctx, l, t);
  a.run(teach(a, w, l), true);
  l.script = a.script;
  // The others come and look: two on the right, two behind the one that asks.
  const r = w.reach;
  const spots = [[r, 736, 'lie'], [-r, 660, 'watch'], [r - 8, 662, 'watch'], [-r + 92, 640, 'watch']];
  w.actors.filter((o) => o !== a).forEach((o, i) => o.run(classmate(o, w, l, ...spots[i]), true));
  w.say(PET_LINES.learn, { name: a.pet.name });
}

// Put everything away. With `stop`, right now: the child tapped the way out.
export function endLearn(w, stop = false) {
  const l = w.learn;
  if (!l) return;
  w.learn = null;
  if (w.things.board) w.things.board.leaving = true;
  w.mode = 'free';
  w.ui.showTray('main');
  if (stop) { l.a.run(null); w.hush(); }
}

function* classmate(o, w, l, x, y, act) {
  yield* o.walkTo(x, Math.max(y, w.edge), 1.6);
  o.dir = -Math.sign(x);
  while (w.learn === l) { o.setAct(l.party ? 'joy' : act); yield; }
}

// Wait until the voice has finished, or as long as it takes to read the words when it is switched off.
function* heard(text, extra = 0.25) {
  for (let t = 0; t < 0.6 + text.length * 0.035 || (sound.talking() && t < 7);) t += yield;
  for (let t = 0; t < extra;) t += yield;
}

// ---------- the lesson ----------

function* teach(a, w, l) {
  yield* a.walkTo(w.things.board.x - 372 - 100, 752, 1.8);
  a.dir = 1;
  a.setAct('sit');
  yield* heard(PET_LINES.learn);
  for (l.turn = 0; l.turn < BAL.learnRound; l.turn++) {
    ask(w, l);
    while (!l.right) {
      const dt = yield;
      for (const it of l.items) { if (it.on) it.show = Math.min(1, it.show + dt * 5); it.hop = Math.max(0, it.hop - dt * 3); }
      if (l.plan?.next(dt).done) l.plan = null;
      if (!nudge(w, l, dt)) { endLearn(w); yield* a.hold('yawn', 1.6); return; }
      a.setAct(l.think > 0 ? 'tilt' : 'sit');
      l.think = Math.max(0, (l.think || 0) - dt);
    }
    yield* hooray(a, w, l);
  }
  w.ui.showTray('none');
  l.party = true;
  l.q = null;
  sound.play('cheer');
  w.say(LINES.learnDone);
  for (let i = 0; i < 40; i++) w.particle('confetti', rand(-500, 500), rand(60, 260), { vx: rand(-60, 60), vy: rand(20, 120), g: 160, vr: rand(-4, 4), life: rand(1.6, 2.8), hue: Math.floor(rand(0, 5)) });
  yield* a.hold('dance', 2.6);
  const r = finishLesson(w.game.state, a.pet, l.asked);
  const h = a.head();
  for (let i = 0; i < r.coins; i++) w.flyCoin(h.x, h.y - 40, i * 0.16);
  w.burst('heart', a, 9);
  if (r.heartUp) { sound.play('fanfare'); w.burst('star', a, 14); w.say(PET_LINES.closer, { name: a.pet.name }); } else sound.play('heart');
  endLearn(w);
  w.game.changed();
  yield* a.hold('joy', 1.2);
}

function ask(w, l) {
  const { state } = w.game;
  const kind = kindFor(state, l.turn) || l.kind || 'adding'; // switched off in the middle of a lesson: finish it as it began
  l.kind = kind;
  const q = question(state, kind, { avoid: w.askedLately });
  w.askedLately = [...w.askedLately, q.key].slice(-8);
  Object.assign(l, { q, right: false, helped: false, tried: new Set(), idle: 0, hints: 0, think: 0, counted: 0, ready: false, reveal: 0, wipe: 0, food: pick(menu(l.a.pet)), items: q.kind === 'adding' ? [...group(q.a, -1), ...group(q.b, 1)] : [] });
  l.plan = q.kind === 'adding' ? tellSum(w, l) : tellWord(w, l);
  w.ui.showTray('learn');
}

// "I have 2 treats." They pop up one by one. "You give me 3 more." So do those. "How many treats now?"
function* tellSum(w, l) {
  for (const [side, line] of [[-1, have(l.q.a)], [1, more(l.q.b)]]) {
    w.say(line);
    const mine = l.items.filter((i) => i.side === side);
    const talk = heard(line);
    let talked = false;
    for (let t = 0, i = 0; i < mine.length || !talked;) {
      const dt = yield;
      t += dt;
      talked ||= talk.next(dt).done;
      if (i < mine.length && t > 0.25 + i * 0.16) { mine[i++].on = true; sound.play('pop'); }
    }
  }
  l.ready = true;
  w.say(LINES.howMany);
}

function* tellWord(w, l) {
  l.ready = true;
  w.say(which(wordOf(l.q.answer)));
  yield* heard('');
}

// Say the question again, in one go.
export function repeat(w) {
  const l = w.learn;
  if (!l?.q || l.right || !l.ready || l.plan) return;
  l.idle = 0;
  w.say(l.q.kind === 'adding' ? [have(l.q.a), more(l.q.b), LINES.howMany] : which(wordOf(l.q.answer)));
}

// Count the treats together, slowly. Past ten, start from the first group: "nine", then "ten, eleven, twelve".
function* countTogether(w, l) {
  l.helped = true;
  l.items.forEach((i) => { i.on = true; i.n = 0; });
  l.counted = 0;
  w.say(LINES.together);
  yield* heard(LINES.together);
  const { a, answer } = l.q;
  if (answer > 10) {
    l.items.slice(0, a).forEach((i) => { i.hop = 1; });
    l.items[a - 1].n = l.counted = a;
    sound.play('pop');
    w.say(count(a));
    yield* heard(count(a).say, 0.3);
  }
  while (l.counted < answer) {
    tick(w, l, l.items[l.counted]);
    yield* heard(count(l.counted).say, 0.12);
  }
  l.ready = true;
  if (l.tried.size > 1 || l.hints > 2) w.ui.markAnswer(answer, 'glow');
  yield* heard('');
  w.say(LINES.howMany);
}

function tick(w, l, item) {
  l.counted++;
  item.n = l.counted;
  item.hop = 1;
  sound.play('pop');
  w.say(count(l.counted));
}

// Nobody doing anything? Ask again, then help, then wait quietly. False once it has been too long.
function nudge(w, l, dt) {
  l.idle = l.plan || w.ui.sheetOpen ? 0 : l.idle + dt;
  if (l.idle > LEAVE) return false;
  const next = [13, 15, 20][l.hints];
  if (!next || l.idle < next) return true;
  l.hints++;
  const sums = l.q.kind === 'adding';
  if (l.hints === 1) { if (sums) { l.idle = 0; w.say(LINES.tapCount); } else repeat(w); } else if (sums) l.plan = countTogether(w, l);
  else { l.helped = true; repeat(w); if (l.hints > 2) w.ui.markAnswer(l.q.answer, 'glow'); }
  return true;
}

// ---------- answers ----------

export function answerLearn(w, choice) {
  const l = w.learn;
  if (!l?.q || l.right) return;
  l.idle = 0;
  const { q } = l;
  if (choice === q.answer) {
    l.right = true;
    l.plan = null;
    l.items.forEach((i) => { i.on = true; i.show = 1; });
    w.ui.markAnswer(choice, 'right');
    return;
  }
  const again = l.tried.has(choice);
  l.helped = true;
  l.think = 1.6;
  sound.play('bonk');
  w.ui.markAnswer(choice, 'tried');
  l.tried.add(choice);
  if (q.kind === 'adding') { if (!l.plan || (!again && l.tried.size === 1)) l.plan = countTogether(w, l); } else {
    l.plan = null;
    if (l.tried.size > 1) w.ui.markAnswer(q.answer, 'glow');
    w.say([that(wordOf(choice)), which(wordOf(q.answer))]);
  }
}

function* hooray(a, w, l) {
  const { q } = l;
  answered(w.game.state, q.kind, !l.helped);
  l.done++;
  l.pop = 0;
  w.game.changed();
  sound.play('heart');
  w.burst('star', a, 9);
  const praise = pick(PRAISE);
  const fact = q.kind === 'adding' ? sum(q.a, q.b) : that(wordOf(q.answer));
  w.say([praise, fact]);
  a.setAct('joy');
  const talk = heard(praise + fact, 0.5);
  for (let t = 0, talked = false; !talked || t < 1.6;) {
    const dt = yield;
    t += dt;
    l.reveal = Math.min(1, l.reveal + dt * 3.5);
    l.pop = Math.min(1, l.pop + dt * 1.8);
    for (const i of l.items) i.hop = Math.max(0, i.hop - dt * 3);
    if (t > 1.2) a.setAct('sit');
    talked ||= talk.next(dt).done;
  }
  w.ui.hideAnswers();
  while (l.wipe < 1) l.wipe = Math.min(1, l.wipe + (yield) * 3.5);
}

// ---------- touch ----------

// Tapping a treat counts it. Tapping the word says it again. Tapping the pet says hello.
export function tapBoard(w, x, y) {
  const l = w.learn;
  if (l.a.hit(x, y)) { sound.play(l.a.voice); w.burst('heart', l.a, 2); return; }
  if (!l.q || l.right) return;
  const b = w.things.board;
  const [px, py] = [x - b.x, y - b.y];
  if (l.q.kind === 'words') { if (Math.abs(px) < 350 && py > -610 && py < -150) { sound.play('tap'); repeat(w); } return; }
  const near = l.items.filter((i) => i.on).map((i) => ({ i, d: Math.hypot(i.x - px, i.y - py) })).sort((p, q) => p.d - q.d)[0];
  if (!near || near.d > near.i.size * 0.75) return;
  l.idle = 0;
  if (!l.ready || l.plan) { near.i.hop = 1; sound.play('pop'); return; } // still being told, or counting together
  if (near.i.n && l.counted < l.items.length) { near.i.hop = 1; sound.play('pop'); return; } // counted already
  if (l.counted === l.items.length) { l.counted = 0; for (const i of l.items) i.n = 0; } // all counted: start again
  tick(w, l, near.i);
}

// ---------- what is written on the board ----------

function drawWork(ctx, l, t) {
  drawStars(ctx, l.done, BAL.learnRound, l.pop);
  if (!l.q) return;
  ctx.save();
  ctx.globalAlpha = 1 - l.wipe;
  if (l.q.kind === 'adding') drawSum(ctx, l, t); else drawSpelling(ctx, l, t);
  ctx.restore();
}

const box = (ctx, x, y, bw, bh, color) => {
  rr(ctx, x - bw / 2, y - bh / 2, bw, bh, 26);
  ctx.setLineDash([15, 12]);
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.setLineDash([]);
};

function drawSum(ctx, l, t) {
  const { a, b, answer } = l.q;
  box(ctx, -SIDE, MID, 284, 268, CHALK.one);
  box(ctx, SIDE, MID, 284, 268, CHALK.two);
  chalk(ctx, '+', 0, MID + 2, 76);
  const badge = (i) => i.n > 0;
  for (const i of l.items) {
    if (i.show <= 0) continue;
    const up = Math.sin(i.hop * Math.PI) * 24;
    const k = i.show < 1 ? i.show * (1.6 - 0.6 * i.show) : 1;
    ctx.save();
    ctx.translate(i.x, i.y - up);
    ctx.rotate(Math.sin(t * 2 + i.x) * 0.04);
    drawFood(ctx, l.food, i.size * k);
    ctx.restore();
  }
  for (const i of l.items.filter(badge)) {
    const up = Math.sin(i.hop * Math.PI) * 24;
    ell(ctx, i.x + i.size * 0.32, i.y - i.size * 0.32 - up, 21);
    ink(ctx, '#fffdf8', '#7a5568', 2.5);
    chalk(ctx, String(i.n), i.x + i.size * 0.32, i.y - i.size * 0.32 - up + 1.5, 29, '#5a3a4e');
  }
  const y = -200;
  const [first, second] = [l.items.some((i) => i.side < 0 && i.on), l.items.some((i) => i.side > 0 && i.on)];
  if (first) chalk(ctx, String(a), -190, y, 98, CHALK.one);
  if (second) { chalk(ctx, '+', -95, y - 4, 84); chalk(ctx, String(b), 0, y, 98, CHALK.two); chalk(ctx, '=', 95, y - 4, 84); }
  if (second && !l.reveal) box(ctx, 205, y - 4, 96, 88, CHALK.answer);
  if (l.reveal) chalk(ctx, String(answer), 205, y, 98 * (1 + Math.sin(l.reveal * Math.PI) * 0.5), CHALK.answer);
}

function drawSpelling(ctx, l, t) {
  const word = l.q.answer;
  if (l.reveal) {
    const k = clamp(l.reveal, 0, 1);
    rr(ctx, -108 * k, -420 - 108 * k, 216 * k, 216 * k, 26);
    ink(ctx, '#fff8ec', CHALK.answer, 4);
    ctx.save();
    ctx.translate(0, -420);
    ctx.rotate(Math.sin(t * 5) * 0.04);
    drawWord(ctx, word, 184 * k * (1 + Math.sin(k * Math.PI) * 0.25));
    ctx.restore();
  } else {
    box(ctx, 0, -420, 216, 216, CHALK.plain);
    chalk(ctx, '?', 0, -412, 140 + Math.sin(t * 3) * 6, 'rgba(253,249,238,0.75)');
  }
  chalk(ctx, word, 0, -230, Math.min(116, 1080 / word.length), l.reveal ? CHALK.answer : CHALK.plain);
}
