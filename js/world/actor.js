// One pet in the room: where it is, what it is doing, and how it moves between poses.
// What it does is written as small step-by-step scripts (see behaviors.js). Each `yield` waits one frame.
import { clamp, lerp, ell, rand } from '../art/draw.js';
import { drawPet } from '../art/pet.js';
import { SPECIES, MAGIC_COATS } from '../../data/pets.js';
import { BAL } from '../../data/balance.js';
import { drawPlaster } from '../art/vet.js';
import { inLake } from '../art/places.js';
import { BASE, SNAP, poseTarget } from './poses.js';
import * as sound from '../audio/sound.js';

// Things further back in the room are drawn a little smaller.
export const depthScale = (y) => 0.84 + (y - 600) * 0.00105;

export class Actor {
  constructor(world, pet, x, y) {
    this.world = world;
    this.pet = pet;
    this.x = x;
    this.y = y;
    this.z = 0;        // height above the floor (below 0: hidden inside something)
    this.floorZ = 0;   // height of whatever it is standing on
    this.hopZ = 0;
    this.dir = Math.random() < 0.5 ? -1 : 1;
    this.act = 'stand';
    this.actT = rand(0, 3);
    this.phase = 0;
    this.pose = { ...BASE };
    this.script = null;
    this.busy = false; // true while the child has asked for something, so it won't wander off
    this.using = null; // the thing it is in or on
    this.going = null; // the thing it is on its way to
    this.den = null;   // walls that hide it while it is sunk inside something (see the box)
    this.exit = null;  // where it hops down to
    this.recent = [];
    this.lookAt = null;
    this.blinkIn = rand(1, 4);
    this.squash = 0;
    this.spin = 0;
    this.mouth = 0;
    this.dirt = 0;
    this.muddy = 0;    // seconds it stays muddy after a roll in the mud
    this.swim = false; // in the water, with only the top half showing
    this.magic = null; // a color from the rainbow pot, for a while
    this.plaster = 0;  // seconds it keeps the bandage from its check-up
    this.foam = null;
    this.blanket = null;
    this.wantsTuck = false;
    this.strokeT = 0;
    this.petted = 0;   // how much stroking so far; short strokes add up
    this.nudge = { x: 0, y: 0 }; // moves its wish bubble clear of the others
  }

  get look() { return { species: this.pet.species, coat: this.magic?.coat || SPECIES[this.pet.species].coats[this.pet.coat] }; }
  get s() { return depthScale(this.y); }
  get voice() { return SPECIES[this.pet.species].sound; }

  run(script, busy = false, going = null) {
    this.script?.return?.();
    this.using = null;
    this.going = going;
    this.lookAt = null;
    this.mouth = 0;
    this.spin = 0;
    // Whatever comes next, hop down off (or out of) the furniture first.
    this.script = script && this.aloft ? this.landThen(script) : script;
    this.busy = busy;
  }

  // Not on the ground: up on something, down in something, or over the water.
  get aloft() { return Math.abs(this.z) >= 1 || (this.world.place === 'pond' && inLake(this.x, this.y, this.world.k)); }

  *landThen(script) {
    yield* this.land();
    yield* script;
  }

  setAct(name) {
    if (this.act === name) return;
    this.act = name;
    this.actT = 0;
  }

  // ---------- script steps ----------

  *wait(sec) {
    for (let t = 0; t < sec;) t += yield;
  }

  *hold(act, sec) {
    this.setAct(act);
    yield* this.wait(sec);
  }

  *land() {
    if (!this.aloft) { this.z = 0; return; }
    const to = this.exit || { x: this.x, y: clamp(this.y + 30, 668, 742) };
    this.exit = null;
    yield* this.jumpTo(to.x, to.y, 0, 0.42, 50);
  }

  // Go down into something, or come up out of it.
  *sinkTo(z, sec) {
    const from = this.z;
    for (let t = 0; t < sec;) {
      t += yield;
      this.z = lerp(from, z, Math.min(1, t / sec));
    }
    this.z = z;
  }

  // The rainbow pot: a new color each time.
  enchant() {
    const n = ((this.magic?.n ?? Math.floor(rand(0, MAGIC_COATS.length))) + 1) % MAGIC_COATS.length;
    const c = MAGIC_COATS[n];
    this.magic = { n, left: BAL.magicSeconds, coat: this.pet.species === 'panda' ? { ...c, limb: c.dark, paw: c.dark } : c };
  }

  *walkTo(x, y, speed = 1) {
    yield* this.land();
    const hops = this.pet.species === 'bunny';
    x = clamp(x, -this.world.reach, this.world.reach);
    for (;;) {
      const dx = x - this.x;
      const dy = y - this.y;
      const d = Math.hypot(dx, dy * 1.5);
      if (d < 5) break;
      const dt = yield;
      this.step(dx, dy, d, dt, speed, hops);
    }
    this.hopZ = 0;
    this.setAct('stand');
  }

  step(dx, dy, d, dt, speed, hops = this.pet.species === 'bunny') {
    if (d < 1) { this.hopZ = 0; this.setAct('sitUp'); return; } // already there, e.g. waiting under a high ball
    if (Math.abs(dx) > 5) this.dir = Math.sign(dx);
    this.setAct(hops ? 'hop' : 'walk');
    const k = hops ? Math.max(0, Math.sin(this.phase)) : 1;
    const v = Math.min(d, 215 * speed * dt * (hops ? (k > 0 ? 1.7 : 0.25) : 1));
    this.x += (dx / d) * v;
    this.y += (dy / d) * v;
    if (hops) {
      this.phase += dt * 9.5 * Math.sqrt(speed);
      this.hopZ = k * 30;
    } else {
      this.phase += v * 0.062;
    }
  }

  *jumpTo(x, y, z, dur = 0.5, height = 80) {
    const from = { x: this.x, y: this.y, z: this.z };
    if (Math.abs(x - from.x) > 8) this.dir = Math.sign(x - from.x);
    this.hopZ = 0;
    this.setAct('crouch');
    yield* this.wait(0.14);
    this.swim = false;
    sound.play('hop');
    this.setAct('air');
    for (let t = 0; t < dur;) {
      t += yield;
      const u = Math.min(1, t / dur);
      this.x = lerp(from.x, x, u);
      this.y = lerp(from.y, y, u);
      this.z = lerp(from.z, z, u) + height * 4 * u * (1 - u);
    }
    this.z = z;
    this.floorZ = z;
    this.squash = 1;
    this.setAct('stand');
  }

  // ---------- every frame ----------

  update(dt) {
    this.actT += dt;
    this.plaster = Math.max(0, this.plaster - dt);
    this.muddy = Math.max(0, this.muddy - dt);
    if (this.magic && (this.magic.left -= dt) < 0) { this.magic = null; this.world.burst('sparkle', this, 12); }
    if (this.script) {
      const r = this.script.next(dt);
      if (r.done && this.script) { this.script = null; this.busy = false; this.using = this.going = null; this.lookAt = null; }
    }
    this.strokeT = Math.max(0, this.strokeT - dt);
    if (this.strokeT === 0) this.petted = Math.max(0, this.petted - dt * 45);
    if (this.act !== 'hop') this.hopZ = Math.max(0, this.hopZ - dt * 200);
    this.squash = Math.max(0, this.squash - dt * 4);
    this.blinkIn -= dt;
    if (this.blinkIn < -0.12) this.blinkIn = rand(1.6, 5);

    const t = poseTarget(this.act, this.actT, this);
    if (this.strokeT > 0 && !this.using && this.act !== 'sleep') Object.assign(t, poseTarget('cuddle', this.actT, this));
    if (this.mouth) t.open = Math.max(t.open, this.mouth);
    if (this.lookAt) {
      const h = this.head();
      const dx = (this.lookAt.x - h.x) * this.dir;
      const dy = this.lookAt.y - h.y;
      const d = Math.hypot(dx, dy) || 1;
      t.lookX = dx / d;
      t.lookY = dy / d;
      t.headRot += clamp((dy / d) * 0.22, -0.25, 0.18);
    }
    t.blink = this.blinkIn < 0 ? 1 : 0;
    t.spin = this.spin;
    const q = Math.sin(this.squash * Math.PI) * 0.13;
    t.sx += q;
    t.sy -= q;
    const k = 1 - Math.exp(-dt * 15);
    for (const key in t) this.pose[key] = SNAP.has(key) ? t[key] : lerp(this.pose[key], t[key], k);
  }

  head() {
    return { x: this.x + this.pose.headX * this.s * this.dir, y: this.y - this.z - this.hopZ + this.pose.headY * this.s };
  }

  toLocal(wx, wy) {
    return { x: (wx - this.x) / (this.s * this.dir), y: (wy - (this.y - this.z - this.hopZ)) / this.s };
  }

  hit(wx, wy) {
    const l = this.toLocal(wx, wy);
    if (this.z < -20 && l.y > -this.z) return false;
    return Math.hypot(l.x - this.pose.headX, (l.y - this.pose.headY + 8) * 0.92) < 96
      || Math.hypot((l.x - this.pose.bodyX) / 96, (l.y - this.pose.bodyY) / 78) < 1;
  }

  draw(ctx) {
    const s = this.s;
    const up = this.z + this.hopZ;
    if (this.z > -5) {
      const k = clamp(1 - (up - this.floorZ) / 340, 0.35, 1);
      ell(ctx, this.x + 6 * this.dir, this.y - this.floorZ, 88 * s * k, 17 * s * k);
      ctx.fillStyle = 'rgba(90,50,60,0.2)';
      ctx.fill();
    }
    ctx.save();
    if (this.z < 0) {
      ctx.beginPath();
      const d = this.den || { x: this.x, half: 400, rim: 0, ears: 0 };
      ctx.rect(d.x - d.half, this.y - d.rim - 1, d.half * 2, d.rim + 1);
      ctx.rect(d.x - d.half - d.ears, this.y - 900, (d.half + d.ears) * 2, 900 - d.rim);
      ctx.clip();
    }
    ctx.translate(this.x, this.y - up);
    ctx.scale(s * this.dir, s);
    drawPet(ctx, this.look, this.pose, { collar: this.pet.collar, wear: this.act === 'sleep' ? { ...this.pet.wear, face: null } : this.pet.wear, t: this.world.t, dirt: this.dirt, foam: this.foam, blanket: this.blanket });
    if (this.plaster > 0 && !this.blanket && !this.spin) drawPlaster(ctx, this.pose.fnx, this.pose.fny - 26, 0.9);
    ctx.restore();
    if (this.swim) { // ripples where the water meets the fur
      const r = (this.world.t * 0.9) % 1;
      ctx.lineCap = 'round';
      for (const [rx, a] of [[80, 0.9], [84 + r * 34, 0.7 * (1 - r)]]) { ctx.beginPath(); ctx.ellipse(this.x, this.y, rx * s, rx * s * 0.17, 0, 0, Math.PI); ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 5; ctx.stroke(); }
    }
  }
}
