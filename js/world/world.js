// The room: holds the pets and furniture, draws everything, and turns touches into actions.
// World units: the room is 900 tall, x = 0 is the middle, the wall meets the floor at y = 500.
import { TAU, rand, clamp, lerp, ell, ink, heart, star } from '../art/draw.js';
import { THINGS, PIANO_KEYS, drawRoomBase, drawBird, drawButterfly, drawBall, drawSoap, drawSponge, drawFood, paw } from '../art/things.js';
import { drawIcon } from '../art/icons.js';
import { care } from '../core/rules.js';
import { Actor } from './actor.js';
import { USE, nextIdle, hello } from './behaviors.js';
import * as act from './activities.js';
import * as sound from '../audio/sound.js';

const ALWAYS = ['window', 'rug', 'lamp', 'plant', 'water'];
const TOYS = new Set(['box', 'piano', 'trampoline', 'tower', 'fish']);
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
    this.mode = 'idle';    // idle (start screen), free, bath, sleep, game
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
    this.resize();
    this.refresh();
  }

  get ui() { return this.game.ui; }
  say(text, opts) { this.sayFn(text, opts); }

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
    this.view = { x0: -vw / 2, y0: -(vh - 900) * 0.6, w: vw, h: vh, k: this.k };
    const b = this.base.getContext('2d');
    const s = this.base.width / vw;
    b.setTransform(s, 0, 0, s, -this.view.x0 * s, -this.view.y0 * s);
    drawRoomBase(b, this.view);
    for (const id in this.things) this.things[id].x = THINGS[id].x * this.k;
    const win = THINGS.window;
    this.bird.x = win.x * this.k + 62;
    this.bird.y = win.y + 2;
  }

  makeThing(id) {
    const d = THINGS[id];
    return { id, x: d.x * this.k, y: d.y, wig: 0, dip: 0, drop: 0, on: true, keys: new Array(PIANO_KEYS).fill(0) };
  }

  // Match the room to the saved game: furniture owned and pets adopted.
  refresh() {
    const { state } = this.game;
    for (const id of [...ALWAYS, ...state.owned]) {
      if (id === 'ball') this.ball ||= { x: 110, y: 720, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, held: false, carrier: null };
      else this.things[id] ||= this.makeThing(id);
    }
    const pets = state.pets.length ? state.pets : this.demo();
    this.actors = pets.map((p, i) => this.actors.find((a) => a.pet === p) || new Actor(this, p, [-60, 180, -240][i] ?? 0, 690 + i * 14));
    if (!this.actors.includes(this.selected)) this.selected = this.actors[0];
  }

  // Pets shown on the very first start screen, before one is adopted.
  demo() {
    this.demoPets ||= ['puppy', 'kitten', 'bunny'].map((species, i) => ({ species, coat: 0, collar: ['#ef5d7a', '#3fa7d6', '#9b6bd3'][i], name: '' }));
    return this.demoPets;
  }

  has(id) { return id === 'ball' ? !!this.ball : !!this.things[id]; }
  inUse(id, except) { return this.actors.some((a) => a !== except && a.using === id); }
  actorOf(pet) { return this.actors.find((a) => a.pet === pet); }

  addThing(id) {
    this.refresh();
    if (id === 'ball') Object.assign(this.ball, { x: 0, y: 715, z: 520, vz: 0, vx: 90 });
    else this.things[id].drop = 1;
    const a = this.helper();
    this.selected = a;
    // Watch it arrive, then rush over to try it.
    a.run(this.tryNew(a, id), 'told');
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
      this.say(`${a.pet.name} loves you more and more!`);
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

  holdFood(id, x, y) {
    this.heldFood = { id, x, y };
    const a = this.helper('food', x);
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
    else this.tossFood(f.id, f.x, f.y, a);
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

  startBath(a = this.helper('bath')) { this.selected = a; act.startBath(this, a); this.ui.showTray('none'); }
  endBath() { this.bath = null; this.mode = 'free'; this.ui.showTray('main'); }
  startBubbles(a = this.helper('play')) { this.selected = a; act.startBubbles(this, a); }
  startSleep(a = this.helper('sleep')) { act.startSleep(this, a); this.ui.showTray('sleep'); }
  wakeUp() { act.wakeUp(this); this.ui.showTray('main'); }
  allAsleep() { return this.mode === 'sleep' && this.actors.every((a) => a.act === 'sleep'); }

  useThing(id, x) {
    const th = this.things[id];
    th.wig = 1;
    if (id === 'lamp') { th.on = !th.on; sound.play('click'); }
    if (id === 'window') this.callBird();
    if (id === 'plant') { sound.play('rustle'); this.releaseButterfly(th.x, th.y - 190); }
    if (id === 'lights') { th.set = (th.set || 0) + 1; sound.play('sparkle'); return; }
    if (id === 'fish') sound.play('bubble');
    if (id === 'box') sound.play('rustle');
    if (this.inUse(id, null)) return;
    const a = this.helper(null, x);
    if (!this.free(a)) return;
    this.selected = a;
    a.run(this.told(a, id), 'told');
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
    return { x: clamp(h.x + 78 * a.dir, v.x0 + 90, v.x0 + v.w - 90), y: Math.max(h.y - 150 * a.s - (a.pet.species === 'bunny' ? 34 : 0), v.y0 + 200) };
  }

  showsBubble(a) {
    if (this.mode === 'sleep') return a.wantsTuck ? 'blanket' : null;
    return this.mode === 'free' && a.pet.wish && a.busy !== true && !this.soapParty ? a.pet.wish : null;
  }

  // Returns a gesture { move, up } for the rest of the touch.
  down(x, y) {
    if (this.mode === 'game') return this.treats.down(x, y);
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
    if (this.mode !== 'free') return null;

    const soap = this.soap.find((s) => Math.hypot(s.x - x, s.y - y) < s.r + 24);
    if (soap) { this.popSoap(soap); return this.popDrag(); }
    for (const a of front) if (this.showsBubble(a) && this.inBubble(a, x, y)) { this.selected = a; this.ui.grant(a.pet.wish, a); return null; }
    if (this.ball && !this.ball.carrier && Math.hypot(this.ball.x - x, this.ball.y - this.ball.z - 30 - y) < 62) return this.grabBall(x, y);
    const a = front.find((o) => o.hit(x, y));
    if (a) return this.pat(a, x, y);
    if (this.fly && Math.hypot(this.fly.x - x, this.fly.y - y) < 60) { this.fly.scare = 1; sound.play('sparkle'); return null; }
    const id = this.thingAt(x, y);
    if (id === 'piano') return this.playKeys(x);
    if (id && id !== 'rug') { this.useThing(id, x); return null; }
    if (y > 560) {
      const h = this.helper(null, x);
      if (this.free(h)) { this.selected = h; h.run(this.come(h, x, y), 'told'); }
      sound.play('tap');
      this.particle('ring', x, y, { life: 0.5 });
    }
    return null;
  }

  *come(a, x, y) {
    yield* a.walkTo(x, clamp(y, 612, 742), 1.5);
    yield* a.hold('joy', 0.7);
    yield* a.hold('sit', 1);
  }

  inBubble(a, x, y) {
    const b = this.bubbleSpot(a);
    return Math.hypot(b.x - x, b.y - y) < 80;
  }

  thingAt(x, y) {
    return Object.values(this.things)
      .filter((t) => { const h = THINGS[t.id].hit; return x > t.x + h[0] && x < t.x + h[2] && y > t.y + h[1] - 12 && y < t.y + h[3] + 12; })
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
    if (!this.inUse('piano', null)) {
      const a = this.helper(null, x);
      if (this.free(a) && a.pet) { this.selected = a; a.run(this.told(a, 'piano'), 'told'); }
    }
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

    for (const th of Object.values(this.things)) {
      th.wig = Math.max(0, th.wig - dt * 1.3);
      th.dip = Math.max(0, th.dip - dt * 5);
      for (let i = 0; i < PIANO_KEYS; i++) th.keys[i] = Math.max(0, th.keys[i] - dt);
      if (th.drop > 0) {
        const before = th.drop;
        th.drop = Math.max(0, th.drop - dt * (th.id === 'tub' ? 1.6 : 0.95));
        if (before > 0.8 && th.drop <= 0.8) sound.play('bonk');
      }
      if (th.leaving) { th.gone = (th.gone || 0) + dt * 2; if (th.gone > 1) delete this.things[th.id]; }
    }

    for (const a of this.actors) {
      if (!a.script && this.mode !== 'bath') {
        // Leftover food (dropped before a bath or bedtime, say) never goes to waste.
        const snack = this.mode === 'free' && this.floorFood.find((f) => !f.eater?.script || f.eater === a);
        if (snack) a.run(act.eatFromFloor(a, this, snack.id, snack), 'told');
        else nextIdle(a, this);
      }
      a.update(dt);
      const bathing = this.bath?.a === a;
      if (!bathing) a.dirt = lerp(a.dirt, a.pet.wish === 'bath' ? 0.85 : 0, 1 - Math.exp(-dt * 1.5));
    }
    if (this.ball) this.updateBall(dt);
    for (const f of this.floorFood) {
      if (f.z > 0) { f.vz -= 1500 * dt; f.z += f.vz * dt; if (f.z <= 0) { f.z = 0; if (f.vz < -260) { f.vz *= -0.35; f.z = 1; } } }
    }
    this.updateVisitors(dt);
    this.updateSoap(dt);

    // Camera moves in close for bath time.
    const close = this.mode === 'bath' && this.bath.phase !== 'in';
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

  updateVisitors(dt) {
    const bird = this.bird;
    const was = bird.here > 0;
    bird.here = Math.max(0, bird.here - dt);
    bird.t = lerp(bird.t, was ? 1 : 0, 1 - Math.exp(-dt * 4));
    if (this.mode === 'sleep') return;
    if ((this.birdIn -= dt) < 0) { this.birdIn = rand(28, 50); bird.here = 8; }
    const f = this.fly;
    if (!f) {
      if ((this.flyIn -= dt) < 0) { this.flyIn = rand(30, 55); this.releaseButterfly(this.things.window.x, 300); }
      return;
    }
    f.t += dt;
    f.life -= dt;
    if (Math.hypot(f.tx - f.x, f.ty - f.y) < 40 || f.scare > 0) {
      f.tx = rand(-0.85, 0.85) * this.reach;
      f.ty = f.scare > 0 ? rand(230, 330) : rand(330, 560);
      f.scare = 0;
    }
    if (f.life < 0) { f.tx = this.things.window.x; f.ty = 250; }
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
      ctx.translate(th.x + (th.gone ? th.gone * th.gone * -1400 : 0), th.y - (th.id === 'lights' ? -lift * 0.2 : lift));
      THINGS[th.id][layer](ctx, th, t + th.x, night, v);
      ctx.restore();
    };
    const things = Object.values(this.things);
    paint(this.things.window, 'back');
    if (this.bird.t > 0.03) drawBird(ctx, this.bird.x + (1 - this.bird.t) * 90, this.bird.y - (1 - this.bird.t) * 170, t, this.bird.here > 0 ? 1 : 0);
    for (const th of things) if (THINGS[th.id].flat) paint(th, 'back');

    const items = [];
    for (const th of things) {
      const d = THINGS[th.id];
      if (d.flat || d.wall) continue;
      items.push([th.y, () => paint(th, 'back')]);
      if (d.front) items.push([th.y + 0.5, () => paint(th, 'front')]);
    }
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
    if (this.fly) drawButterfly(ctx, this.fly.x, this.fly.y, this.fly.t, this.fly.color);
    if (this.bath && this.bath.phase !== 'out' && this.bath.phase !== 'in') this.drawBathTools(ctx);

    // Night falls over everything; lamps glow through it.
    if (night > 0.01) {
      ctx.fillStyle = `rgba(38,30,98,${0.5 * night})`;
      ctx.fillRect(v.x0 - 10, v.y0 - 10, v.w + 20, v.h + 20);
    }
    if (this.things.lamp.on) {
      const l = this.things.lamp;
      const g = ctx.createRadialGradient(l.x, l.y - 280, 20, l.x, l.y - 280, 330);
      g.addColorStop(0, `rgba(255,222,140,${0.2 + night * 0.4})`);
      g.addColorStop(1, 'rgba(255,222,140,0)');
      ctx.fillStyle = g;
      ctx.fillRect(l.x - 340, l.y - 620, 680, 680);
    }
    if (this.things.lights) paint(this.things.lights, 'back');
    for (const s of this.soap) { ctx.save(); ctx.translate(s.x, s.y); drawSoap(ctx, s.r, t + s.o); ctx.restore(); }
    for (const a of this.actors) { const icon = this.showsBubble(a); if (icon) this.drawBubble(ctx, a, icon); }
    this.drawParticles(ctx);
  }

  drawBubble(ctx, a, icon) {
    const b = this.bubbleSpot(a);
    const h = a.head();
    const k = 1 + Math.sin(this.t * 4) * 0.04;
    ctx.fillStyle = '#fffdf8';
    ctx.strokeStyle = 'rgba(122,85,104,0.55)';
    ctx.lineWidth = 4;
    for (const [u, r] of [[0.3, 7], [0.5, 11]]) { ell(ctx, lerp(h.x + 30 * a.dir, b.x, u), lerp(h.y - 62 * a.s, b.y + 30, u), r); ctx.fill(); ctx.stroke(); }
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.scale(k, k);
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
