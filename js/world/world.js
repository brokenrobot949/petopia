// The world: holds the pets and the things around them, draws everything, and turns touches into actions.
// World units: every place is 900 tall, x = 0 is the middle, the wall meets the floor at y = 500.
import { TAU, rand, clamp, lerp, ell, ink, heart, star } from '../art/draw.js';
import { THINGS, PIANO_KEYS, drawRoomBase, drawBird, drawButterfly, drawBall, drawSoap, drawSponge, drawFood, paw } from '../art/things.js';
import { drawGardenBase, drawSky, drawStars } from '../art/garden.js';
import { drawPondBase, drawFarmBase, drawForestBase, drawGlow } from '../art/places.js';
import { drawFalling } from '../art/outside.js';
import { drawIcon } from '../art/icons.js';
import { care, playing } from '../core/rules.js';
import { ITEMS } from '../../data/items.js';
import { placeOf, isPlace, seasonOf, SEASON_THING } from '../../data/places.js';
import { LINES, PET_LINES } from '../../data/lines.js';
import { Actor } from './actor.js';
import { USE, nextIdle, hello } from './behaviors.js';
import * as act from './activities.js';
import { tapPlot, shakeTree, updateGarden, plotNeeds } from './garden.js';
import { tapPlace, tapSmall, asked, looksOn, feedFriend, settle, updatePlaces, smallOnes, drawFairies, placeNeeds } from './places.js';
import { startVet, holdTool, drawVet } from './vet.js';
import { startLearn, endLearn, tapBoard } from './learn.js';
import { trace, drawLesson } from './tricks.js';
import * as sound from '../audio/sound.js';

export const BASES = { room: drawRoomBase, garden: drawGardenBase, pond: drawPondBase, farm: drawFarmBase, forest: drawForestBase };
const RIDES = ['box', 'piano', 'trampoline', 'tower', 'pool', 'tunnel', 'slide', 'swing', 'pads', 'boat', 'dive', 'mud', 'hay', 'tractor', 'cloud', 'pot', 'bloom', ...Object.values(SEASON_THING)];
const TOYS = new Set(['fish', ...RIDES]);
const SOLO = new Set(['bed', 'water', ...RIDES, 'shroom0', 'shroom1', 'shroom2', 'shroom3', 'shroom4']); // room for one pet at a time
const CONFETTI = ['#ff7d96', '#ffd65c', '#6cc4ee', '#8ddb86', '#b79bff'];
const tabOf = (id) => ITEMS.find((i) => i.id === id).tab;
const FLY_COLORS = ['#ffb04d', '#ff8fb8', '#8fb8ff', '#b79bff'];
const bounce = (u) => (u > 1 ? 0 : Math.abs(Math.cos(u * Math.PI * 2.5)) * Math.pow(1 - u, 1.6));

export class World {
  constructor(canvas, game) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    // Walls and floor never change, so they sit on their own layer behind the pets and are drawn once.
    this.base = document.createElement('canvas');
    this.base.id = 'backdrop';
    this.base.setAttribute('aria-hidden', 'true');
    canvas.before(this.base);
    this.game = game;      // { state, ui, changed() }
    this.t = 0;
    this.sharpness = 2;    // most screen pixels per unit; lowered on slow tablets
    this.mode = 'idle';    // idle (start screen), free, bath, vet, learn, sleep, game
    this.night = 0;
    this.nightNow = 0;
    this.cam = { x: 0, y: 450, z: 1 };
    this.k = 1;
    this.actors = [];
    this.selected = null;
    this.things = {};
    this.particles = [];
    this.soap = [];
    this.floorFood = [];
    this.heldFood = null;
    this.ball = null;
    this.fly = null;
    this.flyIn = 14;
    this.birdIn = 9;
    this.bird = { x: 0, y: 0, t: 0, here: 0 };
    this.sayFn = () => {};
    this.moving = null;    // on the way to another place
    this.posing = null;    // having a photo taken
    this.lesson = null;    // learning a trick
    this.show = null;      // tricks done in a row
    this.vet = null;       // a check-up
    this.learn = null;     // questions at the chalkboard
    this.askedLately = []; // so that the same question doesn't come back too soon
    this.hunt = null;      // looking for the ducklings
    this.song = null;      // playing the mushroom song
    this.chicks = [];
    this.fairies = [];
    this.resize();
    this.refresh();
    settle(this);
  }

  get place() { return this.game.state.place; }
  get outdoors() { return this.place !== 'room'; }
  // How far back pets wander, and the furthest back they can walk.
  get front() { return placeOf(this.place).front; }
  get edge() { return placeOf(this.place).edge; }
  get season() { return seasonOf(this.game.state.settings.season, new Date().getMonth()); }
  get tune() { return this.place; } // which list of tunes plays (data/tunes.js)

  // Start again with another child's pets.
  reset() {
    for (const a of this.actors) a.run(null);
    Object.assign(this, {
      mode: 'idle', night: 0, nightNow: 0, actors: [], selected: null, things: {}, particles: [], soap: [], soapParty: null,
      floorFood: [], heldFood: null, ball: null, fly: null, bath: null, moving: null, posing: null, lesson: null, show: null, vet: null, learn: null, askedLately: [],
    });
    this.refresh();
    this.resize();
    settle(this);
  }

  get ui() { return this.game.ui; }

  // Ready for something new to start: not in the bath, asleep, in the doorway or posing for a photo.
  get calm() { return this.mode === 'free' && !this.moving && !this.posing; }

  say(text, opts) { this.sayFn(text, opts); }
  hush() { this.hushFn?.(); }

  // ---------- setup ----------

  resize() {
    const w = this.canvas.clientWidth || innerWidth;
    const h = this.canvas.clientHeight || innerHeight;
    const dpr = Math.min(this.sharpness, devicePixelRatio || 1);
    this.dpr = dpr;
    this.canvas.width = this.base.width = Math.round(w * dpr);
    this.canvas.height = this.base.height = Math.round(h * dpr);
    const aspect = w / h;
    const vw = Math.max(1190, 900 * aspect);
    const vh = vw / aspect;
    this.k = clamp(vw / 1200, 1, 1.22);
    this.reach = Math.min(vw / 2 - 95, 640 * this.k);
    this.view = { x0: -vw / 2, y0: -(vh - 900) * 0.6, w: vw, h: vh, k: this.k, door: this.game.state.owned.includes('garden'), season: this.season };
    const b = this.base.getContext('2d');
    const s = this.base.width / vw;
    b.setTransform(s, 0, 0, s, -this.view.x0 * s, -this.view.y0 * s);
    BASES[this.place](b, this.view);
    for (const id in this.things) this.things[id].x = THINGS[id].x * this.k;
    const win = THINGS.window;
    // Where the bird sits: the window sill, the fence, or on top of the signpost
    [this.bird.x, this.bird.y] = this.place === 'room' ? [win.x * this.k + 62, win.y + 2] : this.place === 'garden' ? [-176 * this.k, 412] : [THINGS.path.x * this.k, 346];
  }

  makeThing(id) {
    const d = THINGS[id];
    const th = { id, x: d.x * this.k, y: d.y, wig: 0, dip: 0, drop: 0, open: 0, on: true, keys: new Array(PIANO_KEYS).fill(0) };
    if (id === 'tree') th.fruit = [1, 1, 1, 0.7, 1];
    if (id.startsWith('plot')) {
      th.i = Number(id[4]);
      th.plot = this.game.state.plots[th.i];
      th.size = [0.2, 0.55, 1][th.plot.stage];
      th.can = 0;
    }
    if (id.startsWith('nest')) th.i = Number(id[4]);
    return th;
  }

  // A grown-up picked another season.
  newSeason() {
    for (const id of Object.values(SEASON_THING)) if (this.things[id]) { for (const a of this.actors) if (a.using === id || a.going === id) a.run(null); delete this.things[id]; }
    this.refresh();
    this.resize();
  }

  // Match the room to the saved game: furniture owned and pets adopted.
  refresh() {
    const { state } = this.game;
    const here = state.owned.filter((id) => !isPlace(id) && (id === 'ball' || tabOf(id) === this.place));
    if (this.place === 'room' && state.owned.includes('garden')) here.push('door');
    if (this.place === 'garden') here.push(SEASON_THING[this.season]);
    for (const id of [...placeOf(this.place).always, ...here]) {
      if (id === 'ball') this.ball ||= { x: 110, y: 720, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, held: false, carrier: null };
      else this.things[id] ||= this.makeThing(id);
    }
    const pets = state.pets.length ? playing(state) : this.demo();
    this.actors = pets.map((p, i) => this.actors.find((a) => a.pet === p) || new Actor(this, p, [-60, 180, -240, 330, -380][i] ?? 0, 690 + (i % 4) * 14));
    if (!this.actors.includes(this.selected)) this.selected = this.actors[0];
  }

  // Pets shown on the very first start screen, before one is adopted.
  demo() {
    this.demoPets ||= ['puppy', 'kitten', 'bunny'].map((species, i) => ({ species, coat: 0, collar: ['#ef5d7a', '#3fa7d6', '#9b6bd3'][i], name: '' }));
    return this.demoPets;
  }

  has(id) { return id === 'ball' ? !!this.ball : !!this.things[id]; }
  // Taken by a pet that is on it, or on its way to it.
  inUse(id, except) { return this.actors.some((a) => a !== except && (a.using === id || (a.going === id && SOLO.has(id)))); }
  actorOf(pet) { return this.actors.find((a) => a.pet === pet); }

  addThing(id) {
    if (isPlace(id)) { // everyone runs to look (the first time, through a new door in the wall)
      this.refresh();
      this.resize();
      this.goTo(id);
      return;
    }
    if (id !== 'ball' && tabOf(id) !== this.place) this.setPlace(tabOf(id));
    this.refresh();
    if (id === 'ball') Object.assign(this.ball, { x: 0, y: 715, z: 520, vz: 0, vx: 90 });
    else this.things[id].drop = 1;
    const a = this.helper();
    this.selected = a;
    // Watch it arrive, then rush over to try it.
    a.run(this.tryNew(a, id), 'told', id);
  }

  *tryNew(a, id) {
    yield* a.land();
    a.lookAt = id === 'ball' ? this.ball : { x: this.things[id].x, y: this.things[id].y - 80 };
    yield* a.hold('joy', 1.1);
    a.lookAt = null;
    yield* USE[id](a, this, this.things[id]);
    this.reward(a, 'play');
  }

  addPet(pet) {
    this.refresh();
    const a = this.actorOf(pet);
    a.x = 0;
    a.y = 715;
    a.dir = 1;
    this.selected = a;
    a.run(hello(a), true);
    this.burst('heart', a, 10);
    this.burst('star', a, 8);
  }

  // The child chose who is out: some pets go for a nap in the pet house, and others come running in.
  changeTeam() {
    const before = this.actors;
    const team = playing(this.game.state);
    this.dropFood(true);
    for (const a of before) {
      if (team.includes(a.pet)) continue;
      a.run(null);
      if (this.ball?.carrier === a) Object.assign(this.ball, { carrier: null, z: 0 });
      for (let i = 0; i < 3; i++) this.particle('zzz', a.x + i * 16, a.y - a.z - 110, { vx: 16, vy: -42, life: 2.2, wait: i * 0.35 });
    }
    this.refresh();
    const from = this.wayOut || { x: -this.reach };
    this.actors.filter((a) => !before.includes(a)).forEach((a, i) => {
      Object.assign(a, { x: from.x + i * 12, y: 612 + i * 5 });
      a.run(act.arrive(a, this, i), 'told');
    });
    this.ui.showTray('main');
  }

  // ---------- in and out ----------

  // Everyone runs to the way out, the picture closes like an eye, and opens again somewhere else.
  goTo(place) {
    if (!this.calm || place === this.place) return;
    this.dropFood(true);
    const out = this.wayOut;
    this.moving = { to: place, t: 0, done: false, x: out.x, y: out.y - 110 };
    out.opening = true;
    this.actors.forEach((a, i) => a.run(act.leave(a, out, i), true));
    this.ui.showTray('none');
    sound.play('click');
    this.say(LINES[placeOf(place).line]);
  }

  get wayOut() { return this.things[placeOf(this.place).out]; }

  setPlace(place) {
    for (const a of this.actors) a.run(null);
    if (this.ball) Object.assign(this.ball, { carrier: null, held: false, x: 150, y: 728, z: 0, vx: 0, vy: 0, vz: 0 });
    this.game.state.place = place;
    sound.setTune(this.tune);
    Object.assign(this, { things: {}, floorFood: [], fly: null, flyIn: 5, soap: [], soapParty: null, particles: this.particles.filter((p) => p.type === 'coin') });
    this.refresh();
    this.resize();
    settle(this);
    const from = this.wayOut;
    this.actors.forEach((a, i) => {
      Object.assign(a, { x: from.x + i * 12, y: 612 + i * 5, z: 0, floorZ: 0, hopZ: 0, den: null, exit: null, swim: false });
      a.run(act.arrive(a, this, i), 'told');
    });
    this.game.changed();
  }

  updateMoving(dt) {
    const m = this.moving;
    m.t += dt;
    if (m.t > 1.35 && !m.done) {
      m.done = true;
      this.setPlace(m.to);
      const th = this.wayOut;
      Object.assign(m, { x: th.x, y: th.y - 110 });
    }
    if (m.t > 2) { this.moving = null; this.ui.showTray('main'); }
  }

  drawMoving(ctx) {
    const { t, x, y } = this.moving;
    const open = t < 1.35 ? clamp((1.3 - t) / 0.5, 0, 1) : clamp((t - 1.4) / 0.6, 0, 1);
    if (open >= 1) return;
    const v = this.view;
    ctx.beginPath();
    ctx.rect(v.x0 - 20, v.y0 - 20, v.w + 40, v.h + 40);
    ctx.moveTo(x, y);
    ctx.arc(x, y, Math.hypot(v.w, v.h) * open * open, 0, TAU, true);
    ctx.fillStyle = '#fff3e0';
    ctx.fill('evenodd');
  }

  // ---------- choosing a pet to act ----------

  free(a) { return !a.busy || a.busy === 'told'; }

  // The pet that should respond: one wishing for this, else the last one touched, else the closest.
  helper(kind = null, x = 0) {
    const ready = this.actors.filter((a) => this.free(a));
    const pool = ready.length ? ready : this.actors;
    return pool.find((a) => kind && a.pet.wish === kind)
      || (pool.includes(this.selected) ? this.selected : null)
      || [...pool].sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  }

  // ---------- rewards ----------

  reward(a, kind, opts) {
    const r = care(this.game.state, a.pet, kind, opts);
    const h = a.head();
    this.burst('heart', a, r.wish ? 7 : 3);
    for (let i = 0; i < r.coins; i++) this.flyCoin(h.x, h.y - 40, i * 0.16);
    if (r.heartUp) {
      sound.play('fanfare');
      this.burst('star', a, 14);
      this.say(PET_LINES.closer, { name: a.pet.name });
    } else if (r.wish) sound.play('heart');
    this.game.changed();
    return r;
  }

  flyCoin(x, y, wait = 0) {
    this.particles.push({ type: 'coin', x, y, sx: x + rand(-60, 60), sy: y - rand(50, 100), ox: x, oy: y, life: 0, max: 1.15, wait, size: 1 });
  }

  // ---------- sparkles and such ----------

  particle(type, x, y, o = {}) {
    if (this.particles.length > 220) this.particles.shift();
    this.particles.push({ type, x, y, vx: 0, vy: 0, g: 0, rot: 0, vr: 0, size: 1, life: 0, wait: 0, ...o, max: o.life || o.max || 1 });
    this.particles[this.particles.length - 1].life = 0;
  }

  burst(type, a, n) {
    const h = a.head();
    for (let i = 0; i < n; i++) {
      const o = { vx: rand(-110, 110), vy: rand(-190, -60), g: 60, vr: rand(-3, 3), life: rand(0.9, 1.5), size: rand(0.7, 1.2) };
      if (type === 'crumb') Object.assign(o, { vy: rand(-120, -20), g: 700, life: 0.6 });
      if (type === 'note') Object.assign(o, { vx: rand(-30, 30), vy: -110, g: 0, hue: Math.floor(rand(0, 4)) });
      this.particle(type, h.x + rand(-50, 50), h.y + (type === 'crumb' ? 50 : -50) + rand(-20, 20), o);
    }
  }

  zzz(a) {
    const h = a.head();
    this.particle('zzz', h.x + 40 * a.dir, h.y - 60, { vx: 16 * a.dir, vy: -42, life: 2.2 });
  }

  releaseButterfly(x, y) {
    if (!this.fly) this.fly = { x, y, t: rand(0, 9), life: 18, color: FLY_COLORS[Math.floor(rand(0, 4))], scare: 0, tx: rand(-200, 200), ty: 420 };
  }

  callBird() {
    if (this.bird.here <= 0) sound.play('bird');
    this.bird.here = 7;
  }

  pianoKey(i) {
    const p = this.things.piano;
    if (p) p.keys[i] = 0.35;
    sound.note(i);
  }

  popSoap(b) {
    if (!this.soap.includes(b)) return;
    this.soap.splice(this.soap.indexOf(b), 1);
    if (this.soapParty) this.soapParty.popped++;
    sound.play('pop');
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU;
      this.particle('drop', b.x + Math.cos(a) * b.r, b.y + Math.sin(a) * b.r, { vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, g: 300, life: 0.45, size: 0.7 });
    }
  }

  // ---------- food ----------

  // `to` is the pet the food was picked for, unless it is busy.
  holdFood(id, x, y, to = null) {
    this.heldFood = { id, x, y };
    const a = this.actors.includes(to) && this.free(to) ? to : this.helper('food', x);
    this.eater = a;
    this.selected = a;
    a.run(act.followFood(a, this), 'told');
  }

  moveFood(x, y) { if (this.heldFood) Object.assign(this.heldFood, { x, y }); }

  dropFood(cancel = false) {
    const f = this.heldFood;
    const a = this.eater;
    this.heldFood = null;
    if (!f || cancel) return;
    const h = a.head();
    if (Math.hypot(f.x - h.x, f.y - h.y) < 165 * a.s && a.z === 0) a.run(act.eatFromHand(a, this, f.id), true);
    else if (!feedFriend(this, f)) this.tossFood(f.id, f.x, f.y, a);
  }

  // Food let go anywhere else lands on the floor, and the pet trots over to it.
  tossFood(id, x, y, a = this.helper('food', x)) {
    const floor = y < 640 ? 700 : clamp(y, 640, 742);
    const item = { id, x: clamp(x, -this.reach + 60, this.reach - 60), y: floor, z: Math.max(0, floor - y), vz: 0, size: 1 };
    this.floorFood.push(item);
    this.selected = a;
    a.run(act.eatFromFloor(a, this, id, item), true);
  }

  // ---------- activities ----------

  startBath(a = this.helper('bath')) { if (!this.calm) return; this.selected = a; act.startBath(this, a); this.ui.showTray('none'); }
  endBath() { this.bath = null; this.mode = 'free'; this.ui.showTray('main'); }
  startVet(a = this.helper('vet')) { if (!this.calm) return; this.selected = a; startVet(this, a); this.ui.showTray('none'); }
  endVet() { this.vet = null; this.mode = 'free'; this.ui.showTray('main'); }
  startLearn(a = this.actors.find((o) => o.pet.idea > 0) || this.helper()) { if (!this.calm) return; this.selected = a; this.ui.showTray('learn'); startLearn(this, a); }
  stopLearn() { endLearn(this, true); }
  startBubbles(a = this.helper('play')) { if (!this.calm) return; this.selected = a; act.startBubbles(this, a); }
  startSleep(a = this.helper('sleep')) { if (!this.calm) return; act.startSleep(this, a); this.ui.showTray('sleep'); }
  wakeUp() { act.wakeUp(this); this.ui.showTray('main'); }
  allAsleep() { return this.mode === 'sleep' && this.actors.every((a) => a.act === 'sleep'); }

  useThing(id, x, y) {
    const th = this.things[id];
    th.wig = 1;
    if (id === 'lamp') { th.on = !th.on; sound.play('click'); }
    if (id === 'window') this.callBird();
    if (id === 'plant') { sound.play('rustle'); this.releaseButterfly(th.x, th.y - 190); }
    if (id === 'lights') { th.set = (th.set || 0) + 1; sound.play('sparkle'); return; }
    if (id === 'fish') sound.play('bubble');
    if (id === 'box') sound.play('rustle');
    if (id === 'door' || id === 'home' || id === 'path') { this.ui.wayOut(); return; }
    if (id === 'tree') { shakeTree(this, th); return; }
    if (th.plot) { tapPlot(this, th.i); return; }
    if (th.push > 0) { th.push = Math.min(0.85, th.push + 0.16); sound.play('whee'); return; } // push the swing higher
    if (tapPlace(this, id, th, x, y)) return;
    this.sendTo(id, x);
  }

  // Send a pet to something, unless one is on it already. A pet that was heading there anyway gets to go.
  sendTo(id, x) {
    if (this.actors.some((a) => a.using === id)) return;
    const a = (SOLO.has(id) && this.actors.find((o) => o.going === id)) || this.helper(null, x);
    if (!this.free(a)) return;
    this.selected = a;
    a.run(this.told(a, id), 'told', id);
  }

  *told(a, id) {
    yield* USE[id](a, this, this.things[id]);
    if (TOYS.has(id)) this.reward(a, 'play');
  }

  // ---------- touch ----------

  toWorld(cx, cy) {
    const s = this.scale();
    return { x: (cx * this.dpr - this.canvas.width / 2) / s + this.cam.x, y: (cy * this.dpr - this.canvas.height / 2) / s + this.cam.y };
  }
  scale() { return (this.canvas.width / this.view.w) * this.cam.z; }

  bubbleSpot(a) {
    const h = a.head();
    const v = this.view;
    const tall = (a.pet.species === 'bunny' ? 34 : 0) + (['party', 'wizard'].includes(a.pet.wear?.head) ? 40 : 0);
    return { x: clamp(h.x + 78 * a.dir + a.nudge.x, v.x0 + 90, v.x0 + v.w - 90), y: Math.max(h.y - 150 * a.s - tall + a.nudge.y, v.y0 + 200) };
  }

  // Wish bubbles drift apart, so each one can be seen and tapped.
  spreadBubbles(dt) {
    const shown = this.actors.filter((a) => this.showsBubble(a));
    const ease = Math.exp(-dt * 1.2);
    for (const a of this.actors) { a.nudge.x *= ease; a.nudge.y *= ease; }
    for (let i = 0; i < shown.length; i++) {
      for (let j = i + 1; j < shown.length; j++) {
        const p = this.bubbleSpot(shown[i]);
        const q = this.bubbleSpot(shown[j]);
        const dx = q.x - p.x || 1;
        const dy = q.y - p.y;
        const d = Math.hypot(dx, dy);
        if (d > 165) continue;
        const push = ((165 - d) / d) * Math.min(0.5, dt * 5);
        shown[i].nudge.x -= dx * push;
        shown[i].nudge.y -= dy * push * 0.5;
        shown[j].nudge.x += dx * push;
        shown[j].nudge.y += dy * push * 0.5;
      }
    }
  }

  showsBubble(a) {
    if (this.mode === 'sleep') return a.wantsTuck ? 'blanket' : null;
    const thought = a.pet.wish || (a.pet.idea > 0 ? 'learn' : null);
    return this.mode === 'free' && a.busy !== true && !this.soapParty && !this.posing && !this.moving && !this.hunt && !this.song ? thought : null;
  }

  // Returns a gesture { move, up } for the rest of the touch.
  down(x, y) {
    if (this.mode === 'game') return this.treats.down(x, y);
    if (this.mode === 'vet') return holdTool(this, x, y);
    if (this.mode === 'learn') { tapBoard(this, x, y); return null; }
    if (this.mode === 'bath') {
      let px = x;
      let py = y;
      this.bath.sponge.down = true;
      return {
        move: (nx, ny) => { if (this.bath) act.scrub(this, nx, ny, Math.hypot(nx - px, ny - py)); px = nx; py = ny; },
        up: () => { if (this.bath) this.bath.sponge.down = false; },
      };
    }
    const front = [...this.actors].sort((a, b) => b.y - a.y);
    if (this.mode === 'sleep') {
      const a = front.find((o) => o.hit(x, y) || (o.wantsTuck && this.inBubble(o, x, y)));
      if (a && !act.tuck(this, a) && a.act === 'sleep') { this.zzz(a); sound.play('purr'); }
      return null;
    }
    if (this.mode !== 'free' || this.moving) return null;
    if (this.posing) { this.posing.now = true; return null; }
    if (this.lesson) return trace(this, x, y);

    const soap = this.soap.find((s) => Math.hypot(s.x - x, s.y - y) < s.r + 24);
    if (soap) { this.popSoap(soap); return this.popDrag(); }
    for (const a of front) if (this.showsBubble(a) && this.inBubble(a, x, y)) { this.selected = a; this.ui.grant(this.showsBubble(a), a); return null; }
    const wanted = asked(this, x, y);
    if (wanted) { this.useThing(wanted, x, y); return null; }
    if (this.ball && !this.ball.carrier && Math.hypot(this.ball.x - x, this.ball.y - this.ball.z - 30 - y) < 62) return this.grabBall(x, y);
    const a = front.find((o) => o.hit(x, y));
    if (a) return this.pat(a, x, y);
    if (this.fly && Math.hypot(this.fly.x - x, this.fly.y - y) < 60) { this.fly.scare = 1; sound.play('sparkle'); return null; }
    if (tapSmall(this, x, y)) return null;
    const id = this.thingAt(x, y);
    if (id === 'piano') return this.playKeys(x);
    if (id && id !== 'rug') { this.useThing(id, x, y); return null; }
    if (y > 560) {
      const h = this.helper(null, x);
      if (this.free(h)) { this.selected = h; h.run(this.come(h, x, y), 'told'); }
      sound.play('tap');
      this.particle('ring', x, y, { life: 0.5 });
    }
    return null;
  }

  *come(a, x, y) {
    yield* a.walkTo(x, clamp(y, this.edge, 742), 1.5);
    yield* a.hold('joy', 0.7);
    yield* a.hold('sit', 1);
  }

  inBubble(a, x, y) {
    const b = this.bubbleSpot(a);
    return Math.hypot(b.x - x, b.y - y) < 80;
  }

  // Is this spot on the thing? Some things move about (ox, oy).
  over(t, x, y, room = 0) {
    const h = THINGS[t.id].hit;
    const [px, py] = [t.x + (t.ox || 0), t.y - (t.oy || 0)];
    return x > px + h[0] - room && x < px + h[2] + room && y > py + h[1] - 12 - room && y < py + h[3] + 12 + room;
  }

  thingAt(x, y) {
    return Object.values(this.things)
      .filter((t) => !t.leaving && !['tub', 'table', 'board'].includes(t.id) && this.over(t, x, y)) // these only come out for a bath, a check-up or a lesson
      .sort((a, b) => (THINGS[a.id].flat ? 0 : 1) - (THINGS[b.id].flat ? 0 : 1) || a.y - b.y).pop()?.id;
  }

  popDrag() {
    return { move: (x, y) => { const s = this.soap.find((o) => Math.hypot(o.x - x, o.y - y) < o.r + 14); if (s) this.popSoap(s); }, up() {} };
  }

  playKeys(x) {
    const p = this.things.piano;
    const at = (px) => clamp(Math.floor((px - p.x + 148) / 37), 0, PIANO_KEYS - 1);
    let last = at(x);
    this.pianoKey(last);
    this.sendTo('piano', x);
    return { move: (nx) => { const k = at(nx); if (k !== last) { last = k; this.pianoKey(k); } }, up() {} };
  }

  // Stroking earns hearts; a quick tap just says hello.
  pat(a, x, y) {
    this.selected = a;
    let px = x;
    let py = y;
    let far = 0;
    let since = 0;
    return {
      move: (nx, ny) => {
        const d = Math.hypot(nx - px, ny - py);
        px = nx;
        py = ny;
        if (!a.hit(nx, ny)) return;
        far += d;
        since += d;
        if (far < 25) return;
        if (a.strokeT === 0 && !a.using && this.free(a)) a.run(enjoy(a), 'told');
        a.strokeT = 0.45;
        if (since > 110) { since = 0; this.burst('heart', a, 1); sound.play('purr'); }
        a.petted += d;
        if (a.petted > 620) { a.petted = 0; this.reward(a, 'cuddle'); }
      },
      up: () => {
        if (far >= 25) return;
        sound.play(a.voice);
        this.burst('heart', a, 1);
        this.ui.picked(a);
        if (!a.using && this.free(a)) a.run(hello(a), 'told');
      },
    };
  }

  grabBall(x, y) {
    const b = this.ball;
    b.held = true;
    let last = { x, y, t: performance.now() };
    let vx = 0;
    let vy = 0;
    const put = (nx, ny) => {
      b.x = clamp(nx, -this.reach - 40, this.reach + 40);
      b.y = ny < 690 ? 700 : clamp(ny + 30, 640, 748);
      b.z = Math.max(0, b.y - ny - 30);
    };
    put(x, y);
    return {
      move: (nx, ny) => {
        const now = performance.now();
        const dt = Math.max(8, now - last.t) / 1000;
        vx = lerp(vx, (nx - last.x) / dt, 0.5);
        vy = lerp(vy, (ny - last.y) / dt, 0.5);
        last = { x: nx, y: ny, t: now };
        put(nx, ny);
      },
      up: () => {
        b.held = false;
        if (performance.now() - last.t > 120) vx = vy = 0;
        b.vx = clamp(vx * 0.8, -900, 900);
        b.vz = clamp(-vy * 0.8, 160, 950);
        b.vy = 0;
        const a = this.helper('play', b.x);
        if (this.free(a)) { this.selected = a; act.throwBall(this, a); }
      },
    };
  }

  // ---------- every frame ----------

  update(dt) {
    this.t += dt;
    this.nightNow = lerp(this.nightNow, this.night, 1 - Math.exp(-dt * 2));
    this.updateParticles(dt);
    if (this.mode === 'game') { this.treats.update(dt); return; }

    if (this.moving) this.updateMoving(dt);
    if (this.posing) this.updatePhoto(dt);
    if (this.lesson && this.lesson.a.script !== this.lesson.script) this.lesson = null;
    if (this.place === 'garden') updateGarden(this, dt);
    updatePlaces(this, dt);
    // Whatever stands in the middle at the front makes room when everyone looks at one pet.
    if (this.learn && this.learn.a.script !== this.learn.script) endLearn(this); // the pet was called away
    const busy = ['bath', 'vet', 'learn', 'sleep'].includes(this.mode) || this.posing || this.lesson;
    for (const th of Object.values(this.things)) if (th.y > 725 && Math.abs(th.x) < 60 && !['rug', 'tub', 'table', 'board'].includes(th.id)) th.tuck = clamp((th.tuck || 0) + (busy ? dt : -dt) * 3, 0, 1);
    for (const th of Object.values(this.things)) {
      th.open = clamp(th.open + (th.opening ? 2.5 : -2) * dt, 0, 1);
      th.wig = Math.max(0, th.wig - dt * 1.3);
      th.dip = Math.max(0, th.dip - dt * 5);
      for (let i = 0; i < PIANO_KEYS; i++) th.keys[i] = Math.max(0, th.keys[i] - dt);
      if (th.drop > 0) {
        const before = th.drop;
        th.drop = Math.max(0, th.drop - dt * (['tub', 'table', 'board'].includes(th.id) ? 1.6 : 0.95));
        if (before > 0.8 && th.drop <= 0.8) sound.play('bonk');
      }
      if (th.leaving) { th.gone = (th.gone || 0) + dt * 2; if (th.gone > 1) delete this.things[th.id]; }
    }

    for (const a of this.actors) {
      if (!a.script && !['bath', 'vet', 'learn'].includes(this.mode)) {
        // Leftover food (dropped before a bath or bedtime, say) never goes to waste.
        const snack = this.mode === 'free' && this.floorFood.find((f) => !f.eater?.script || f.eater === a);
        if (snack) a.run(act.eatFromFloor(a, this, snack.id, snack), 'told');
        else if (this.song || this.hunt) a.run(looksOn(a, this), 'told');
        else nextIdle(a, this);
      }
      a.update(dt);
      const bathing = this.bath?.a === a;
      if (!bathing) a.dirt = lerp(a.dirt, a.pet.wish === 'bath' || a.muddy > 0 ? 0.85 : 0, 1 - Math.exp(-dt * 1.5));
    }
    if (this.ball) this.updateBall(dt);
    for (const f of this.floorFood) {
      if (f.z > 0) { f.vz -= 1500 * dt; f.z += f.vz * dt; if (f.z <= 0) { f.z = 0; if (f.vz < -260) { f.vz *= -0.35; f.z = 1; } } }
    }
    this.updateVisitors(dt);
    this.updateSoap(dt);
    this.spreadBubbles(dt);

    // Camera moves in close for bath time and check-ups.
    const close = (this.mode === 'bath' && this.bath.phase !== 'in') || (this.mode === 'vet' && this.vet.phase !== 'in');
    const r = 1 - Math.exp(-dt * 3);
    this.cam.z = lerp(this.cam.z, close ? 1.32 : 1, r);
    const halfW = this.view.w / 2 / this.cam.z;
    const halfH = this.view.h / 2 / this.cam.z;
    const v = this.view;
    this.cam.x = clamp(lerp(this.cam.x, 0, r), v.x0 + halfW, v.x0 + v.w - halfW);
    this.cam.y = clamp(lerp(this.cam.y, close ? 590 : v.y0 + v.h / 2, r), v.y0 + halfH, v.y0 + v.h - halfH);
  }

  updateBall(dt) {
    const b = this.ball;
    if (b.carrier) {
      const h = b.carrier.head();
      b.x = h.x + 34 * b.carrier.dir;
      b.y = b.carrier.y + 1;
      b.z = b.y - h.y - 72;
      return;
    }
    if (b.held) return;
    b.vz -= 1500 * dt;
    b.x += b.vx * dt;
    b.y = clamp(b.y + b.vy * dt, 640, 748);
    b.z += b.vz * dt;
    b.spin += (b.vx * dt) / 34;
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -130) { b.vz *= -0.62; sound.play('bonk'); } else b.vz = 0;
      b.vx *= Math.exp(-dt * 1.4);
      b.vx *= b.vz ? 0.85 : 1;
    }
    const wall = this.view.w / 2 - 45;
    if (Math.abs(b.x) > wall) { b.x = Math.sign(b.x) * wall; b.vx *= -0.7; }
    if (Math.abs(b.vx) < 5) b.vx = 0;
  }

  // Where butterflies come from and go home to.
  get nest() { const from = this.things.window || this.things.tree || this.things.oak; return { x: from ? from.x : 560 * this.k, y: 250 }; }

  updateVisitors(dt) {
    const bird = this.bird;
    const was = bird.here > 0;
    bird.here = Math.max(0, bird.here - dt);
    bird.t = lerp(bird.t, was ? 1 : 0, 1 - Math.exp(-dt * 4));
    if (this.mode === 'sleep') return;
    if ((this.birdIn -= dt) < 0) { this.birdIn = rand(28, 50); bird.here = 8; }
    const f = this.fly;
    if (!f) {
      if ((this.flyIn -= dt) < 0) { this.flyIn = rand(30, 55); this.releaseButterfly(this.nest.x, this.nest.y + 50); }
      return;
    }
    f.t += dt;
    f.life -= dt;
    if (Math.hypot(f.tx - f.x, f.ty - f.y) < 40 || f.scare > 0) {
      f.tx = rand(-0.85, 0.85) * this.reach;
      f.ty = f.scare > 0 ? rand(230, 330) : rand(330, 560);
      f.scare = 0;
    }
    if (f.life < 0) { f.tx = this.nest.x; f.ty = this.nest.y; }
    const d = Math.hypot(f.tx - f.x, f.ty - f.y) || 1;
    f.x += ((f.tx - f.x) / d) * 105 * dt;
    f.y += ((f.ty - f.y) / d) * 85 * dt + Math.sin(f.t * 5) * 0.9;
    if (f.life < -1 && d < 60) this.fly = null;
  }

  updateSoap(dt) {
    const p = this.soapParty;
    const v = this.view;
    if (p) {
      p.next -= dt;
      if (p.left > 0 && p.next < 0) {
        p.left--;
        p.next = rand(0.3, 0.7);
        this.soap.push({ x: rand(-0.75, 0.75) * this.reach, y: v.y0 + v.h + 60, r: rand(26, 52), v: rand(85, 135), o: rand(0, 9) });
        sound.play('bubble');
      }
      if (p.left === 0 && !this.soap.length) {
        this.soapParty = null;
        if (p.popped) this.reward(p.a, 'play');
      }
    }
    for (const s of this.soap) {
      s.y -= s.v * dt;
      s.x += Math.sin(this.t * 1.6 + s.o) * 26 * dt;
    }
    this.soap = this.soap.filter((s) => s.y > v.y0 - 60);
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.life += dt;
      if (p.type === 'coin') {
        const u = p.life / p.max;
        if (u < 0.4) {
          const q = 1 - Math.pow(1 - u / 0.4, 2);
          p.x = lerp(p.ox, p.sx, q);
          p.y = lerp(p.oy, p.sy, q);
        } else {
          const to = this.ui.coinSpot();
          const t = this.toWorld(to.x, to.y);
          const q = Math.pow((u - 0.4) / 0.6, 2);
          p.x = lerp(p.sx, t.x, q);
          p.y = lerp(p.sy, t.y, q);
        }
        if (u >= 1) { this.ui.coinLanded(); sound.play('coin'); }
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life < p.max);
  }

  // ---------- drawing ----------

  camera() {
    const s = this.scale();
    this.ctx.setTransform(s, 0, 0, s, this.canvas.width / 2 - this.cam.x * s, this.canvas.height / 2 - this.cam.y * s);
  }

  // Keep the background layer lined up with the camera.
  moveBackdrop() {
    const { cam, view: v, dpr } = this;
    const s = this.scale();
    const x = ((v.x0 - cam.x) * s + this.canvas.width / 2) / dpr;
    const y = ((v.y0 - cam.y) * s + this.canvas.height / 2) / dpr;
    const to = cam.z < 1.001 ? 'none' : `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${cam.z.toFixed(4)})`;
    if (to !== this.backdropAt) this.base.style.transform = this.backdropAt = to;
  }

  draw() {
    const { ctx, view: v, t } = this;
    const night = this.nightNow;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.camera();
    this.moveBackdrop();
    if (this.mode === 'game') { this.treats.draw(ctx); this.drawParticles(ctx); return; }

    const paint = (th, layer) => {
      ctx.save();
      const lift = th.drop > 0 ? bounce(1 - th.drop) * 620 : 0;
      ctx.translate(th.x + (th.ox || 0) + (th.gone ? th.gone * th.gone * -1400 : 0), th.y - (th.id === 'lights' ? -lift * 0.2 : lift));
      if (th.tuck > 0) ctx.scale(1 - th.tuck, 1 - th.tuck);
      THINGS[th.id][layer](ctx, th, t + th.x, night, v);
      ctx.restore();
    };
    const things = Object.values(this.things);
    const forest = this.place === 'forest';
    if (this.outdoors && !forest) drawSky(ctx, v, t, night);
    if (forest) drawGlow(ctx, v, t);
    for (const id of ['window', 'door']) if (this.things[id]) paint(this.things[id], 'back');
    if (this.bird.t > 0.03) drawBird(ctx, this.bird.x + (1 - this.bird.t) * 90, this.bird.y - (1 - this.bird.t) * 170, t, this.bird.here > 0 ? 1 : 0);
    for (const th of things) if (THINGS[th.id].flat) paint(th, 'back');

    // Little things in the air. During a lesson they stay behind the chalkboard, so that they never cover what a child is counting.
    const air = () => {
      if (this.fly) drawButterfly(ctx, this.fly.x, this.fly.y, this.fly.t, this.fly.color);
      drawFairies(ctx, this);
      if (this.outdoors && !forest) drawFalling(ctx, v, t, this.season);
    };
    const soap = () => { for (const s of this.soap) { ctx.save(); ctx.translate(s.x, s.y); drawSoap(ctx, s.r, t + s.o); ctx.restore(); } };
    if (this.things.board) { air(); soap(); }

    const items = [];
    for (const th of things) {
      const d = THINGS[th.id];
      if (d.flat || d.wall) continue;
      items.push([th.y, () => paint(th, 'back')]);
      if (d.front) items.push([th.y + 0.5, () => paint(th, 'front')]);
    }
    items.push(...smallOnes(ctx, this));
    for (const a of this.actors) items.push([a.y + 0.2, () => a.draw(ctx)]);
    for (const f of this.floorFood) items.push([f.y + 1, () => {
      ell(ctx, f.x, f.y, 26 * f.size, 7 * f.size); ctx.fillStyle = 'rgba(90,50,60,0.18)'; ctx.fill();
      ctx.save(); ctx.translate(f.x, f.y - f.z - 22); drawFood(ctx, f.id, 66 * Math.max(0.15, f.size)); ctx.restore();
    }]);
    if (this.ball) {
      const b = this.ball;
      items.push([b.y, () => {
        if (!b.carrier) { const k = clamp(1 - b.z / 500, 0.3, 1); ell(ctx, b.x, b.y, 34 * k, 9 * k); ctx.fillStyle = 'rgba(90,50,60,0.2)'; ctx.fill(); }
        ctx.save(); ctx.translate(b.x, b.y - b.z - 31); drawBall(ctx, b.carrier ? 25 : 32, b.spin); ctx.restore();
      }]);
    }
    items.sort((p, q) => p[0] - q[0]);
    for (const it of items) it[1]();
    if (this.mode === 'free' && !this.posing) for (const th of things) { const need = this.needs(th); if (need) this.drawBadge(ctx, th, need); }
    if (!this.things.board) air();
    if (this.bath && this.bath.phase !== 'out' && this.bath.phase !== 'in') this.drawBathTools(ctx);
    if (this.vet) drawVet(ctx, this);

    // Night falls over everything; lamps glow through it.
    if (night > 0.01) {
      ctx.fillStyle = `rgba(38,30,98,${0.5 * night})`;
      ctx.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20);
    }
    const l = this.outdoors ? night > 0.02 && (this.things.home || this.things.oak) : this.things.lamp.on && this.things.lamp;
    if (l) {
      const g = ctx.createRadialGradient(l.x, l.y - 280, 20, l.x, l.y - 280, 330);
      g.addColorStop(0, `rgba(255,222,140,${0.2 + night * 0.4})`);
      g.addColorStop(1, 'rgba(255,222,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(l.x - 340, l.y - 620, 680, 680);
    }
    if (this.outdoors && night > 0.02) drawStars(ctx, v, t, night);
    if (this.things.lights) paint(this.things.lights, 'back');
    if (!this.things.board) soap();
    const wishing = this.actors.filter((a) => this.showsBubble(a));
    for (const a of wishing) this.drawTrail(ctx, a);
    for (const a of wishing) this.drawBubble(ctx, a, this.showsBubble(a));
    drawLesson(ctx, this);
    this.drawParticles(ctx);
    if (this.moving) this.drawMoving(ctx);
    if (this.posing?.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.posing.flash})`; ctx.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20); }
  }

  // What the badge above something shows, if it has one: { icon, y }.
  needs(th) {
    const icon = th.plot && plotNeeds(th);
    return icon ? { icon, y: -(th.plot.seed ? [128, 150, 206][th.plot.stage] : 112) } : placeNeeds(this, th);
  }

  // A round badge: plant, water, pick, or play a game.
  drawBadge(ctx, th, { icon, y: up }) {
    const x = th.x + (th.ox || 0);
    const y = th.y + up + Math.sin(this.t * 4 + th.x) * 5;
    ell(ctx, x, y, 33);
    ink(ctx, icon === 'pick' ? '#fff0b8' : '#fffdf8', 'rgba(122,85,104,0.55)', 3);
    ctx.save();
    ctx.translate(x, y);
    drawIcon(ctx, icon, 46, this.t);
    ctx.restore();
  }

  // ---------- photos ----------

  // Everyone lines up and smiles. Tapping the screen takes the picture right away.
  startPhoto() {
    if (!this.calm) return;
    this.dropFood(true);
    this.posing = { t: 0, smiled: 0, now: false, shot: null, flash: 0 };
    const n = this.actors.length;
    [...this.actors].sort((a, b) => a.x - b.x).forEach((a, i) => {
      const x = (i - (n - 1) / 2) * (n > 3 ? 150 : 225);
      a.run(act.smile(a, this, x, n > 3 && i % 2 ? 662 : 736), true);
    });
    document.body.classList.add('posing');
    this.say(LINES.smile);
  }

  updatePhoto(dt) {
    const p = this.posing;
    if (p.shot) {
      p.flash -= dt * 2.2;
      if (p.flash > 0) return;
      this.posing = null;
      document.body.classList.remove('posing');
      this.ui.showPhoto(p.shot);
      return;
    }
    p.t += dt;
    if (p.t > 5 || this.actors.every((a) => a.act === 'smile')) p.smiled += dt;
    if (p.smiled < 1.3 && !(p.now && p.t > 0.3)) return;
    sound.play('shutter');
    this.draw();
    p.shot = this.snapshot();
    p.flash = 1;
  }

  // The middle of the screen as a picture.
  snapshot() {
    const { width: W, height: H } = this.canvas;
    const h = Math.min(H, W * 0.75);
    const w = h / 0.75;
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 750;
    const x = c.getContext('2d');
    for (const layer of [this.base, this.canvas]) x.drawImage(layer, (W - w) / 2, H - h, w, h, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.86);
  }

  // The little dots between a pet and its wish bubble.
  drawTrail(ctx, a) {
    const b = this.bubbleSpot(a);
    const h = a.head();
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = 'rgba(122,85,104,0.55)';
    ctx.lineWidth = 4;
    for (const [u, r] of [[0.3, 7], [0.5, 11]]) { ell(ctx, lerp(h.x + 30 * a.dir, b.x, u), lerp(h.y - 62 * a.s, b.y + 30, u), r); ctx.fill(); ctx.stroke(); }
  }

  drawBubble(ctx, a, icon) {
    const b = this.bubbleSpot(a);
    const k = 1 + Math.sin(this.t * 4) * 0.04;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(k, k);
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = 'rgba(122,85,104,0.55)';
    ctx.lineWidth = 4;
    const puffs = [[-34, -16, 34], [8, -32, 37], [38, -4, 33], [18, 28, 34], [-24, 24, 34]];
    for (const [x, y, r] of puffs) { ell(ctx, x, y, r); ctx.stroke(); }
    for (const [x, y, r] of puffs) { ell(ctx, x, y, r); ctx.fill(); }
    drawIcon(ctx, icon, 78, this.t);
    ctx.restore();
  }

  drawBathTools(ctx) {
    const b = this.bath;
    const { a } = b;
    if (b.phase === 'rinse') {
      ctx.save();
      ctx.translate(0, this.cam.y - this.view.h / 2 / this.cam.z + 70);
      ell(ctx, 0, 0, 92, 26); ink(ctx, '#c9d4e6', '#7a5568', 4);
      ell(ctx, 0, 12, 76, 13); ink(ctx, '#8d9bb5');
      ctx.restore();
      return;
    }
    // Progress as a ring of soap around a heart
    const h = a.head();
    const cx = 0;
    const cy = 806;
    ell(ctx, cx, cy, 52); ink(ctx, '#fffdf8', 'rgba(122,85,104,0.5)', 3);
    ctx.beginPath(); ctx.arc(cx, cy, 41, -Math.PI / 2, -Math.PI / 2 + TAU * b.progress); ctx.strokeStyle = '#6cc4ee'; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.stroke();
    ctx.save(); ctx.translate(cx, cy); drawIcon(ctx, 'bubbles', 46); ctx.restore();
    const s = b.sponge;
    let { x, y } = s;
    if (!s.down && b.scrubT <= 0) { // show how: the sponge rubs by itself until it is picked up
      x = h.x + Math.sin(this.t * 4) * 70;
      y = h.y + 40 + Math.sin(this.t * 2.1) * 26;
      ctx.globalAlpha = 0.8;
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(this.t * 4) * 0.12); drawSponge(ctx); ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      if (p.wait > 0) continue;
      const u = p.life / p.max;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.type === 'coin' ? 1 : u > 0.65 ? (1 - u) / 0.35 : 1;
      const z = p.size;
      switch (p.type) {
        case 'heart': heart(ctx, 0, 0, 13 * z); ink(ctx, '#ff7d96', '#ffffff', 2.5); break;
        case 'star': star(ctx, 0, 0, 16 * z); ink(ctx, '#ffd65c', '#ffffff', 2.5); break;
        case 'sparkle': star(ctx, 0, 0, 15 * z, 0, 0.3, 4); ink(ctx, '#ffffff', '#9fd8f5', 2); break;
        case 'crumb': ell(ctx, 0, 0, 5 * z, 4 * z); ink(ctx, '#d99c58'); break;
        case 'drop': ell(ctx, 0, 0, 5 * z, 7 * z); ink(ctx, '#8ed6f7', '#ffffff', 1.5); break;
        case 'bit': ell(ctx, 0, 0, 10 * z, 5 * z); ctx.fillStyle = p.color; ctx.fill(); break;
        case 'puff': ell(ctx, 0, 0, 13 + u * 16); ctx.fillStyle = 'rgba(235,235,245,0.85)'; ctx.fill(); break;
        case 'dirt': ell(ctx, 0, 0, 7 * z, 5.5 * z); ink(ctx, '#8a5c3c'); break;
        case 'confetti': ctx.fillStyle = CONFETTI[p.hue]; ctx.scale(1, Math.cos(p.life * 8 + p.hue)); ctx.fillRect(-9, -6, 18, 12); break;
        case 'ring': ell(ctx, 0, 0, 16 + u * 46, 6 + u * 17); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6 * (1 - u); ctx.stroke(); break;
        case 'note': case 'zzz':
          ctx.font = `800 ${p.type === 'zzz' ? 30 + u * 22 : 46}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 8;
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#ffffff';
          ctx.fillStyle = p.type === 'zzz' ? '#8d7ad6' : ['#ef6d86', '#3fa7d6', '#f2a52e', '#9b6bd3'][p.hue];
          ctx.strokeText(p.type === 'zzz' ? 'z' : '♪', 0, 0);
          ctx.fillText(p.type === 'zzz' ? 'z' : '♪', 0, 0);
          break;
        case 'coin':
          ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.life * 7))), 1);
          ell(ctx, 0, 0, 22); ink(ctx, '#ffcf4d', '#b9822a', 3);
          ctx.fillStyle = '#c98a22'; paw(ctx, 0, 1, 0.34, 0);
          break;
      }
      ctx.restore();
    }
  }
}

function* enjoy(a) {
  yield;
  while (a.strokeT > 0) yield;
  yield* a.hold('sit', 1.2);
}
