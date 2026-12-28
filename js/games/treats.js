// Treat Catch: slide a finger, the pet runs underneath and catches falling treats.
// There is nothing bad to catch and no way to lose.
import { rand, pick, clamp, lerp, ell, ink, rr, heart } from '../art/draw.js';
import { drawFood } from '../art/things.js';
import { drawPet } from '../art/pet.js';
import { BASE, SNAP, poseTarget } from '../world/poses.js';
import { menu } from '../core/rules.js';
import { BAL } from '../../data/balance.js';
import * as sound from '../audio/sound.js';

export class Treats {
  constructor(world, actor, done) {
    this.w = world;
    this.a = actor;
    this.done = done;
    this.menu = menu(actor.pet); // only things this pet likes to eat fall down
    this.x = 0;
    this.goal = 0;
    this.dir = 1;
    this.phase = 0;
    this.pose = { ...BASE };
    this.treats = [];
    this.left = BAL.treatSeconds;
    this.next = 0.9;
    this.caught = 0;
    this.chew = 0;
    this.pop = 0;
    this.t = 0;
    this.ended = false;
  }

  get ground() { return this.w.view.y0 + this.w.view.h - 75; }

  down(x) {
    this.goal = x;
    return { move: (nx) => { this.goal = nx; }, up() {} };
  }

  update(dt) {
    this.t += dt;
    this.left = Math.max(0, this.left - dt);
    this.pop = Math.max(0, this.pop - dt * 4);
    this.chew = Math.max(0, this.chew - dt);
    const half = this.w.view.w / 2;

    // Pet runs to the finger
    const reach = half - 80;
    const dx = clamp(this.goal, -reach, reach) - this.x;
    const v = Math.min(Math.abs(dx), 980 * dt);
    const moving = Math.abs(dx) > 6;
    if (moving) { this.dir = Math.sign(dx); this.x += this.dir * v; this.phase += v * 0.045; }
    const mouth = { x: this.x + this.dir * 40, y: this.ground - 175 };

    // New treats
    this.next -= dt;
    if (this.next < 0 && this.left > 1.2) {
      const progress = 1 - this.left / BAL.treatSeconds;
      this.next = lerp(1, 0.62, progress) * rand(0.8, 1.2);
      const last = this.treats[this.treats.length - 1]?.x ?? 0;
      const special = Math.random() < 0.16;
      this.treats.push({
        id: special ? this.a.pet.favorite : pick(this.menu),
        special,
        x: clamp(last + rand(-430, 430), -reach + 20, reach - 20),
        y: this.w.view.y0 - 40,
        v: rand(250, 320) + progress * 110,
        rot: rand(0, 6),
        vr: rand(-2, 2),
        done: 0,
      });
    }
    let near = 0;
    for (const f of this.treats) {
      if (f.done) { f.done += dt * 3; continue; }
      f.y += f.v * dt;
      f.rot += f.vr * dt;
      const d = Math.hypot(f.x - mouth.x, (f.y - mouth.y) * 0.8);
      near = Math.max(near, 1.4 - d / 190);
      if (Math.abs(f.x - mouth.x) < 112 && Math.abs(f.y - mouth.y) < 62) {
        f.done = 2;
        this.caught += f.special ? 3 : 1;
        this.pop = 1;
        this.chew = 0.4;
        sound.play(f.special ? 'heart' : 'pop');
        sound.play('munch');
        for (let i = 0; i < (f.special ? 9 : 4); i++) this.w.particle(f.special ? 'star' : 'crumb', mouth.x + rand(-30, 30), mouth.y, { vx: rand(-160, 160), vy: rand(-260, -80), g: 600, life: 0.8 });
      } else if (f.y > this.ground - 12) { f.y = this.ground - 12; f.done = 0.01; }
    }
    this.treats = this.treats.filter((f) => f.done < 2);

    const bunny = this.a.pet.species === 'bunny';
    const t = poseTarget(moving ? (bunny ? 'hop' : 'catching') : 'sitUp', this.t, this);
    t.open = this.chew > 0 ? Math.abs(Math.sin(this.t * 22)) * 0.6 : clamp(near, 0, 1);
    t.lookY = -1;
    if (this.left === 0) { Object.assign(t, poseTarget('joy', this.t, this)); }
    const k = 1 - Math.exp(-dt * 16);
    for (const key in t) this.pose[key] = SNAP.has(key) ? t[key] : lerp(this.pose[key], t[key], k);

    if (this.left === 0 && !this.treats.length && !this.ended) {
      this.ended = true;
      this.done(this.caught);
    }
  }

  draw(ctx) {
    const v = this.w.view;
    const { x0, y0, w, h } = v;
    const gy = this.ground;
    const g = ctx.createLinearGradient(0, y0, 0, gy);
    g.addColorStop(0, '#8fd4f7');
    g.addColorStop(1, '#e6f8ff');
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, w, h);
    ell(ctx, x0 + w * 0.84, y0 + 130, 60); ink(ctx, '#ffe27a', '#fff3c0', 9);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let i = 0; i < 4; i++) {
      const cx = ((this.t * 12 + i * 430) % (w + 300)) + x0 - 150;
      const cy = y0 + 150 + (i % 2) * 120;
      ell(ctx, cx, cy, 78, 30); ctx.fill(); ell(ctx, cx - 28, cy - 24, 36, 32); ctx.fill(); ell(ctx, cx + 24, cy - 18, 34, 28); ctx.fill();
    }
    ctx.fillStyle = '#b5e3a4'; ell(ctx, x0 + w * 0.2, gy + 60, w * 0.42, 230); ctx.fill();
    ctx.fillStyle = '#9dd68d'; ell(ctx, x0 + w * 0.82, gy + 70, w * 0.45, 200); ctx.fill();
    for (let x = x0 + 20; x < x0 + w; x += 88) { rr(ctx, x, gy - 104, 40, 110, 14); ink(ctx, '#fffaf1', '#cdbfae', 3); }
    rr(ctx, x0 - 10, gy - 74, w + 20, 18, 6); ink(ctx, '#fffaf1', '#cdbfae', 3);
    ctx.fillStyle = '#7fca76'; ctx.fillRect(x0, gy - 22, w, h);
    ctx.fillStyle = '#6cba66';
    for (let x = x0; x < x0 + w; x += 46) { ctx.beginPath(); ctx.moveTo(x, gy - 20); ctx.lineTo(x + 8, gy - 38); ctx.lineTo(x + 17, gy - 20); ctx.fill(); }
    const petals = ['#ff9fb8', '#ffd65c', '#c5a8ff'];
    for (let i = 0; i < 9; i++) {
      const fx = x0 + 70 + i * (w / 9);
      for (let k = 0; k < 5; k++) { ell(ctx, fx + Math.cos(k * 1.257) * 9, gy + 38 + Math.sin(k * 1.257) * 9, 7); ctx.fillStyle = petals[i % 3]; ctx.fill(); }
      ell(ctx, fx, gy + 38, 5.5); ctx.fillStyle = '#fff8dc'; ctx.fill();
    }

    for (const f of this.treats) {
      if (f.done) ctx.globalAlpha = clamp(1 - f.done / 2, 0, 1);
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.special) { ell(ctx, 0, 0, 54 + Math.sin(this.t * 8) * 4); ctx.fillStyle = 'rgba(255,226,122,0.6)'; ctx.fill(); }
      ctx.rotate(f.rot);
      drawFood(ctx, f.id, f.special ? 88 : 78);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    ell(ctx, this.x, gy + 2, 92, 16); ctx.fillStyle = 'rgba(50,90,50,0.22)'; ctx.fill();
    ctx.save();
    ctx.translate(this.x, gy - (this.a.pet.species === 'bunny' ? Math.max(0, Math.sin(this.phase)) * 26 : 0));
    ctx.scale(1.05 * this.dir, 1.05);
    drawPet(ctx, this.a.look, this.pose, { collar: this.a.pet.collar, wear: this.a.pet.wear, t: this.t });
    ctx.restore();

    // Score and time left
    const s = 1 + this.pop * 0.25;
    ctx.save();
    ctx.translate(0, y0 + 158); // below the caption
    rr(ctx, -250, -40, 500, 80, 40); ink(ctx, '#fff8ec', 'rgba(122,85,104,0.35)', 3);
    rr(ctx, -90, -13, 316, 26, 13); ink(ctx, '#f0e2d2');
    rr(ctx, -90, -13, Math.max(26, 316 * (this.left / BAL.treatSeconds)), 26, 13); ink(ctx, '#ffb547');
    ctx.save(); ctx.translate(-205, 0); drawFood(ctx, 'biscuit', 50); ctx.restore();
    ctx.translate(-135, 2);
    ctx.scale(s, s);
    ctx.font = '800 46px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#5a3a4e';
    ctx.fillText(String(this.caught), 0, 0);
    ctx.restore();
    if (this.left === 0) { ctx.save(); ctx.translate(this.x, gy - 330); heart(ctx, 0, 0, 34 + Math.sin(this.t * 8) * 4); ink(ctx, '#ff7d96', '#fff', 5); ctx.restore(); }
  }
}
