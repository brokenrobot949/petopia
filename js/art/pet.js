// Draws a pet from layered parts. The same body is shared by every species; ears, tail and face differ.
// Origin is the ground right under the pet, facing right, about 250 units tall.
// `p` is a pose (see js/world/poses.js); `fx` holds extras: dirt 0-1, foam [{x,y,r}], blanket color, collar,
// wear { head, face, neck, back } and t (time, for fluttering).
import { TAU, shade, ell, ink, lerp } from './draw.js';
import { OUTFIT_ART, wings } from './outfits.js';

const LW = 4.5;

function legPath(ctx, hx, hy, fx, fy) {
  ctx.beginPath();
  ctx.moveTo(hx, hy);
  ctx.quadraticCurveTo(hx + (fx - hx) * 0.25, hy + (fy - hy) * 0.7, fx, fy);
}

function leg(ctx, hip, fx, fy, r, pass, fur, soft, line) {
  ctx.lineCap = 'round';
  if (pass !== 'fill') {
    legPath(ctx, hip[0], hip[1], fx, fy - 12);
    ctx.strokeStyle = line;
    ctx.lineWidth = 30 + LW * 2;
    ctx.stroke();
    ell(ctx, fx + 5, fy - 10, 21 + LW, 12 + LW);
    ctx.fillStyle = line;
    ctx.fill();
    if (r > 16) { ell(ctx, hip[0], hip[1], r + LW, r * 0.92 + LW); ctx.fill(); }
  }
  if (pass !== 'line') {
    legPath(ctx, hip[0], hip[1], fx, fy - 12);
    ctx.strokeStyle = fur;
    ctx.lineWidth = 30;
    ctx.stroke();
    if (r > 16) { ell(ctx, hip[0], hip[1], r, r * 0.92); ctx.fillStyle = fur; ctx.fill(); }
    ell(ctx, fx + 5, fy - 10, 21, 12);
    ctx.fillStyle = soft;
    ctx.fill();
  }
}

function tail(ctx, species, base, angle, c) {
  ctx.save();
  ctx.translate(base[0], base[1]);
  ctx.rotate(angle);
  if (species === 'bunny') {
    ell(ctx, -8, 2, 23, 21);
    ink(ctx, c.soft, c.line, LW);
  } else if (species === 'panda') {
    ell(ctx, -6, 0, 19, 17);
    ink(ctx, c.fur, c.line, LW);
  } else if (species === 'lion') { // long and thin, with a tuft at the end
    const path = () => { ctx.beginPath(); ctx.moveTo(10, 6); ctx.bezierCurveTo(-46, 14, -58, -24, -44, -58); };
    const tuft = () => { ctx.beginPath(); ctx.moveTo(-54, -50); ctx.bezierCurveTo(-76, -72, -58, -100, -30, -110); ctx.bezierCurveTo(-22, -84, -18, -64, -34, -48); ctx.closePath(); };
    path(); ctx.strokeStyle = c.line; ctx.lineWidth = 13 + LW * 2; ctx.stroke();
    tuft(); ink(ctx, c.mane || c.dark, c.line, LW);
    path(); ctx.strokeStyle = c.fur; ctx.lineWidth = 13; ctx.stroke();
  } else if (species === 'fox') {
    const brush = () => {
      ctx.beginPath();
      ctx.moveTo(8, -6);
      ctx.bezierCurveTo(-30, -4, -44, -22, -46, -48);
      ctx.bezierCurveTo(-48, -78, -42, -92, -34, -104);
      ctx.bezierCurveTo(-6, -84, 6, -44, -8, -26);
      ctx.quadraticCurveTo(0, -12, 12, 10);
      ctx.closePath();
    };
    brush();
    ink(ctx, c.fur, c.line, LW);
    ctx.save();
    brush();
    ctx.clip();
    ctx.beginPath();
    ctx.moveTo(-60, -66);
    for (const [x, y] of [[-44, -56], [-32, -70], [-20, -56], [-8, -70], [10, -60], [10, -120], [-60, -120]]) ctx.lineTo(x, y);
    ctx.closePath();
    ink(ctx, c.soft);
    ctx.restore();
  } else {
    const w = species === 'kitten' ? 17 : 21;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(10, 6);
      if (species === 'kitten') ctx.bezierCurveTo(-52, 14, -62, -34, -44, -62);
      else ctx.quadraticCurveTo(-28, 2, -36, -38);
    };
    path();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = w + LW * 2;
    ctx.stroke();
    if (species === 'kitten') { ctx.lineTo(-30, -84); ctx.stroke(); }
    path();
    ctx.strokeStyle = c.fur;
    ctx.lineWidth = w;
    ctx.stroke();
    ctx.beginPath();
    if (species === 'kitten') { ctx.moveTo(-46, -58); ctx.lineTo(-30, -84); } else { ctx.moveTo(-34, -30); ctx.lineTo(-36, -38); }
    ctx.strokeStyle = species === 'kitten' ? c.dark : c.soft;
    ctx.stroke();
  }
  ctx.restore();
}

// A lion's fluffy mane, all the way round the head. It goes behind the collar, so whatever is worn there still shows.
const LOCKS = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU - Math.PI / 2; return [Math.cos(a) * 84, Math.sin(a) * 74 + 3, i % 2 ? 29 : 33]; });
function mane(ctx, c) {
  const color = c.mane || c.dark;
  for (const [x, y, r] of LOCKS) { ell(ctx, x, y, r); ink(ctx, null, c.line, LW); }
  for (const [x, y, r] of LOCKS) { ell(ctx, x, y, r); ink(ctx, color); }
  ell(ctx, 0, 3, 88, 78);
  ink(ctx, color);
  ctx.strokeStyle = shade(color, -0.2);
  ctx.lineWidth = 3.5;
  for (const [x, y] of LOCKS) { ctx.beginPath(); ctx.moveTo(x * 1.02, y * 1.02); ctx.lineTo(x * 1.17, y * 1.17); ctx.stroke(); }
}

function earsBehind(ctx, species, c, e) {
  if (species === 'lion') {
    for (const side of [-1, 1]) {
      ell(ctx, side * (56 + e * 8), -54 + e * 10, 23, 22);
      ink(ctx, c.fur, c.line, LW);
      ell(ctx, side * (55 + e * 8), -51 + e * 10, 12, 12);
      ink(ctx, c.inner);
    }
  } else if (species === 'panda') {
    for (const side of [-1, 1]) {
      ell(ctx, side * (54 + e * 8), -50 + e * 8, 25, 24);
      ink(ctx, c.dark, c.line, LW);
      ell(ctx, side * (54 + e * 8), -47 + e * 8, 12, 12);
      ink(ctx, c.inner);
    }
  } else if (species === 'fox') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 48, -38);
      ctx.scale(side, 1);
      ctx.rotate(0.2 + e * 0.6);
      const ear = () => {
        ctx.beginPath();
        ctx.moveTo(-34, 12);
        ctx.quadraticCurveTo(-16, -52, 8, -76);
        ctx.quadraticCurveTo(34, -42, 33, 24);
        ctx.closePath();
      };
      ear();
      ink(ctx, c.fur, c.line, LW);
      ctx.save();
      ear();
      ctx.clip();
      ctx.fillStyle = c.dark;
      ctx.fillRect(-40, -84, 90, 36);
      ctx.restore();
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.quadraticCurveTo(-4, -30, 9, -42);
      ctx.quadraticCurveTo(21, -22, 22, 14);
      ctx.closePath();
      ink(ctx, c.inner);
      ctx.restore();
    }
  } else if (species === 'kitten') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 47, -42);
      ctx.scale(side, 1);
      ctx.rotate(0.16 + e * 0.5);
      ctx.beginPath();
      ctx.moveTo(-32, 14);
      ctx.quadraticCurveTo(-10, -50, 12, -54);
      ctx.quadraticCurveTo(34, -34, 34, 22);
      ctx.closePath();
      ink(ctx, c.fur, c.line, LW);
      ctx.beginPath();
      ctx.moveTo(-14, 8);
      ctx.quadraticCurveTo(0, -32, 12, -36);
      ctx.quadraticCurveTo(22, -20, 23, 12);
      ctx.closePath();
      ink(ctx, c.inner);
      ctx.restore();
    }
  } else if (species === 'bunny') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 28, -50);
      ctx.scale(side, 1);
      ctx.rotate(0.14 + e * 0.9 + (side > 0 ? e * 0.5 : 0));
      ell(ctx, 0, -48, 21, 62);
      ink(ctx, c.fur, c.line, LW);
      ell(ctx, 1, -46, 10.5, 46);
      ink(ctx, c.inner);
      ctx.restore();
    }
  }
}

function earsFront(ctx, species, c, e) {
  if (species === 'lion') { // a tuft of mane over the forehead
    const locks = [[-22, -64, 17], [22, -64, 17], [0, -60, 20]];
    for (const [x, y, r] of locks) { ell(ctx, x, y, r); ink(ctx, null, c.line, LW); }
    for (const [x, y, r] of locks) { ell(ctx, x, y, r); ink(ctx, c.mane || c.dark); }
    ell(ctx, 0, -78, 44, 14);
    ink(ctx, c.mane || c.dark);
  }
  if (species !== 'puppy') return;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 58, -44);
    ctx.scale(side, 1);
    ctx.rotate(-0.1 - e);
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.bezierCurveTo(20, -26, 44, 6, 40, 50);
    ctx.bezierCurveTo(38, 82, 8, 84, 2, 54);
    ctx.bezierCurveTo(-2, 30, -8, 14, -14, -10);
    ctx.closePath();
    ink(ctx, c.dark, c.line, LW);
    ctx.restore();
  }
}

function face(ctx, species, c, p) {
  const fx = 9 * p.turn;
  const lx = p.lookX * 4;
  const ly = p.lookY * 4;

  // Cheeks and muzzle
  ctx.fillStyle = 'rgba(255,120,130,0.34)';
  ell(ctx, fx - 54, 27, 14, 9); ctx.fill();
  ell(ctx, fx + 54, 27, 14, 9); ctx.fill();
  ctx.fillStyle = c.soft;
  if (species === 'puppy') { ell(ctx, fx, 32, 36, 25); ctx.fill(); } else {
    ell(ctx, fx - 13, 31, 20, 16); ctx.fill();
    ell(ctx, fx + 13, 31, 20, 16); ctx.fill();
  }

  // Mouth (behind the nose)
  const my = species === 'puppy' ? 35 : 28;
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 3.6;
  ctx.lineCap = 'round';
  if (p.open > 0.12) {
    const o = p.open;
    ell(ctx, fx, my + 5 + o * 9, 12 + o * 5, 4 + o * 14);
    ink(ctx, '#8c3a4b', c.line, 2);
    ctx.save();
    ell(ctx, fx, my + 5 + o * 9, 12 + o * 5, 4 + o * 14);
    ctx.clip();
    ell(ctx, fx, my + 12 + o * 18, 11 + o * 3, 4 + o * 8);
    ctx.fillStyle = '#ff8c9b';
    ctx.fill();
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(fx - 14, my + 1);
    ctx.quadraticCurveTo(fx - 8, my + 10, fx, my + 2);
    ctx.quadraticCurveTo(fx + 8, my + 10, fx + 14, my + 1);
    ctx.stroke();
    if (p.tongue > 0.3) {
      ctx.beginPath();
      ctx.moveTo(fx - 1, my + 6);
      ctx.bezierCurveTo(fx - 2, my + 24 * p.tongue, fx + 16, my + 24 * p.tongue, fx + 13, my + 5);
      ctx.closePath();
      ink(ctx, '#ff8c9b', c.line, 1.6);
    }
  }
  if (species === 'bunny' && p.open < 0.5) {
    ctx.beginPath();
    ctx.rect(fx - 6, my + 5, 12, 10);
    ink(ctx, '#ffffff', c.line, 1.5);
    ctx.beginPath();
    ctx.moveTo(fx, my + 5);
    ctx.lineTo(fx, my + 14);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  // Nose
  if (species === 'puppy' || species === 'panda' || species === 'fox') {
    ell(ctx, fx, 19, species === 'puppy' ? 14 : 11, species === 'puppy' ? 10.5 : 8); ink(ctx, c.nose);
    ell(ctx, fx - 4, 15.5, 5, 2.8); ink(ctx, 'rgba(255,255,255,0.5)');
  } else {
    ctx.beginPath();
    ctx.moveTo(fx - 8, 16);
    ctx.quadraticCurveTo(fx, 12, fx + 8, 16);
    ctx.quadraticCurveTo(fx + 4, 24, fx, 25);
    ctx.quadraticCurveTo(fx - 4, 24, fx - 8, 16);
    ink(ctx, c.nose);
  }
  if (species === 'lion') { // whisker dots
    ctx.fillStyle = shade(c.line, 0.15);
    for (const s of [-1, 1]) for (const [x, y] of [[17, 27], [25, 32], [16, 35]]) { ell(ctx, fx + s * x, y, 2.1); ctx.fill(); }
  }
  if (species === 'kitten') {
    ctx.strokeStyle = shade(c.line, 0.15);
    ctx.lineWidth = 2.2;
    ctx.globalAlpha = 0.65;
    for (const s of [-1, 1]) {
      for (const k of [-1, 0.4]) {
        ctx.beginPath();
        ctx.moveTo(fx + s * 36, 27 + k * 5);
        ctx.quadraticCurveTo(fx + s * 60, 24 + k * 9, fx + s * 84, 28 + k * 13);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Eyes
  for (const s of [-1, 1]) {
    const ex = fx + s * 34;
    const ey = 2;
    if (p.sleep > 0.5 || p.happy > 0.5) {
      const up = p.sleep > 0.5 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(ex - 13, ey + (up > 0 ? 0 : 5));
      ctx.quadraticCurveTo(ex, ey + up * 14, ex + 13, ey + (up > 0 ? 0 : 5));
      ctx.strokeStyle = species === 'panda' ? '#fff3e6' : '#3a2a35'; // a panda's closed eyes sit on dark patches
      ctx.lineWidth = 5;
      ctx.stroke();
      continue;
    }
    const open = Math.max(0.08, 1 - p.blink);
    ctx.save();
    ctx.translate(ex, ey);
    ctx.scale(1, open);
    ell(ctx, 0, 0, 14, 18); ink(ctx, '#33242f', species === 'panda' ? c.soft : null, 1.5);
    ell(ctx, lx, 8 + ly * 0.4, 9, 7); ink(ctx, 'rgba(150,100,120,0.45)');
    ell(ctx, -4.5 + lx, -6 + ly, 5.8, 6.6); ink(ctx, '#ffffff');
    ell(ctx, 5 + lx, 5 + ly, 2.8, 3); ink(ctx, '#ffffff');
    ctx.restore();
  }
}

function headMarks(ctx, species, c, p) {
  const fx = 9 * p.turn;
  ctx.fillStyle = c.dark;
  if (species === 'panda') {
    for (const s of [-1, 1]) { ell(ctx, fx + s * 37, 6, 25, 31, s * 0.45); ctx.fill(); }
  } else if (species === 'fox') {
    // White cheeks that meet under the nose
    ctx.fillStyle = c.soft;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx, 8);
      ctx.bezierCurveTo(fx + s * 20, 24, fx + s * 46, 22, fx + s * 96, -8);
      ctx.lineTo(fx + s * 96, 90);
      ctx.lineTo(fx, 90);
      ctx.closePath();
      ctx.fill();
    }
  } else if (species === 'lion') {
    ctx.fillStyle = c.soft;
    for (const s of [-1, 1]) { ell(ctx, fx + s * 34, -22, 13, 8, s * 0.2); ctx.fill(); }
  } else if (species === 'puppy') {
    ctx.globalAlpha = 0.75;
    ell(ctx, fx + 38, -2, 29, 33, 0.2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = c.soft;
    ctx.beginPath();
    ctx.moveTo(fx - 12, -80);
    ctx.quadraticCurveTo(fx + 2, -10, fx - 10, 24);
    ctx.lineTo(fx + 12, 24);
    ctx.quadraticCurveTo(fx + 4, -20, fx + 14, -80);
    ctx.fill();
  } else if (species === 'kitten') {
    for (const [x, h] of [[-19, 22], [0, 32], [19, 22]]) {
      ctx.beginPath();
      ctx.moveTo(fx + x - 6, -78);
      ctx.lineTo(fx + x + 6, -78);
      ctx.quadraticCurveTo(fx + x * 0.8 + 4, -68 + h, fx + x * 0.7, -62 + h);
      ctx.quadraticCurveTo(fx + x * 0.8 - 5, -68 + h, fx + x - 6, -78);
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      ell(ctx, s * 80, 2, 16, 5, s * 0.25); ctx.fill();
      ell(ctx, s * 78, 18, 14, 4.5, s * -0.1); ctx.fill();
    }
  } else {
    ctx.globalAlpha = 0.6;
    ell(ctx, fx - 4, -62, 34, 16); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

const SMUDGES = [[-30, -22, 17, 10], [12, 8, 20, 12], [-44, 16, 12, 9], [34, -20, 12, 8]];

export function drawPet(ctx, look, p, fx = {}) {
  const { species, coat: c } = look;
  const line = c.line;
  const limb = c.limb || c.fur;
  const pawColor = c.paw || c.soft;
  const wear = fx.foam ? {} : fx.wear || {}; // nothing on in the bath
  const t = fx.t || 0;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.scale(p.sx, p.sy);
  if (p.spin) {
    ctx.translate(0, -p.pivot);
    ctx.rotate(p.spin);
    ctx.translate(0, p.pivot);
  }
  const cs = Math.cos(p.bodyRot);
  const sn = Math.sin(p.bodyRot);
  const at = (x, y) => [p.bodyX + x * cs - y * sn, p.bodyY + x * sn + y * cs];
  const hind = at(-36, 14);
  const front = at(40, 16);
  const farFur = shade(limb, -0.14);
  const farSoft = shade(pawColor, -0.12);
  // Run a drawing in the body's own space: middle of the body, leaning with it.
  const onBody = (draw) => { ctx.save(); ctx.translate(p.bodyX, p.bodyY); ctx.rotate(p.bodyRot); draw(); ctx.restore(); };

  if (wear.back === 'wings' && !fx.blanket) onBody(() => wings(ctx, t, true));

  leg(ctx, [front[0] + 12, front[1] - 4], p.ffx, p.ffy, 0, 'both', farFur, farSoft, line);
  leg(ctx, [hind[0] + 14, hind[1] - 4], p.hfx, p.hfy, 0, 'both', farFur, farSoft, line);
  tail(ctx, species, at(-62, -12), p.bodyRot * 0.6 + p.tail, c);

  const haunch = lerp(14, 37, p.haunch);
  const body = () => ell(ctx, p.bodyX, p.bodyY, 72, p.bodyRy, p.bodyRot);
  body();
  ink(ctx, null, line, LW);
  leg(ctx, front, p.fnx, p.fny, 0, 'line', limb, pawColor, line);
  leg(ctx, hind, p.hnx, p.hny, haunch, 'line', limb, pawColor, line);
  body();
  ink(ctx, c.fur);

  // Belly, markings and smudges stay inside the body shape.
  ctx.save();
  body();
  ctx.clip();
  ctx.translate(p.bodyX, p.bodyY);
  ctx.rotate(p.bodyRot);
  ell(ctx, 16, 40, 64, 26);
  ink(ctx, c.soft);
  if (species === 'kitten') {
    ctx.fillStyle = c.dark;
    for (const x of [-40, -16, 8]) { ell(ctx, x, -44, 6.5, 24, 0.12); ctx.fill(); }
  } else if (species === 'puppy') {
    ell(ctx, -38, -32, 34, 24, -0.2);
    ink(ctx, c.dark);
  } else if (species === 'panda') {
    ell(ctx, 48, -6, 26, 62, 0.1);
    ink(ctx, c.dark);
  }
  if (fx.dirt > 0.02) {
    ctx.globalAlpha = Math.min(0.75, fx.dirt);
    ctx.fillStyle = '#8a6545';
    for (const [x, y, a, b] of SMUDGES) { ell(ctx, x, y, a, b, 0.3); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  if (p.haunch > 0.3) {
    ell(ctx, hind[0], hind[1], haunch, haunch * 0.92);
    ctx.strokeStyle = shade(limb, -0.2);
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  leg(ctx, hind, p.hnx, p.hny, haunch, 'fill', limb, pawColor, line);
  leg(ctx, front, p.fnx, p.fny, 0, 'fill', limb, pawColor, line);

  if (wear.back && !fx.blanket) onBody(() => (wear.back === 'wings' ? wings(ctx, t, false) : OUTFIT_ART[wear.back](ctx, t)));

  if (fx.blanket) drawBlanket(ctx, p, fx.blanket);

  // Lying down, a lion holds its head a bit higher, so the mane rests on the floor instead of sinking into it.
  ctx.translate(p.headX, p.headY - (species === 'lion' && !p.spin ? Math.max(0, p.headY + 108) * 0.6 : 0));
  ctx.rotate(p.headRot);

  if (species === 'lion') mane(ctx, c);

  // Collar and tag peek out under the chin.
  if (wear.neck && !fx.blanket) {
    ctx.save();
    ctx.translate(-8, 50);
    OUTFIT_ART[wear.neck](ctx, t, fx.collar);
    ctx.restore();
  } else if (fx.collar && !fx.blanket) {
    ctx.beginPath();
    ctx.ellipse(-8, 50, 42, 22, 0, 0.1, Math.PI - 0.1);
    ctx.strokeStyle = line;
    ctx.lineWidth = 19;
    ctx.stroke();
    ctx.strokeStyle = fx.collar;
    ctx.lineWidth = 12;
    ctx.stroke();
    ell(ctx, -4, 82, 9.5);
    ink(ctx, '#ffd65c', '#a8741f', 2.5);
  }

  earsBehind(ctx, species, c, p.ear);
  ell(ctx, 0, 0, 80, 68);
  ink(ctx, c.fur, line, LW);
  ctx.save();
  ell(ctx, 0, 0, 80, 68);
  ctx.clip();
  headMarks(ctx, species, c, p);
  if (fx.dirt > 0.02) {
    ctx.globalAlpha = Math.min(0.75, fx.dirt);
    ctx.fillStyle = '#8a6545';
    ell(ctx, -46, -34, 17, 10, 0.4); ctx.fill();
    ell(ctx, 58, 36, 14, 9, -0.3); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  face(ctx, species, c, p);
  if (wear.face) { ctx.save(); ctx.translate(9 * p.turn, 2); OUTFIT_ART[wear.face](ctx, t); ctx.restore(); }
  earsFront(ctx, species, c, p.ear);
  if (wear.head) { ctx.save(); ctx.translate(4 * p.turn, -58); OUTFIT_ART[wear.head](ctx, t); ctx.restore(); }
  ctx.restore();

  if (fx.foam) {
    for (const f of fx.foam) {
      ell(ctx, f.x, f.y, f.r);
      ctx.fillStyle = 'rgba(255,255,255,0.93)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,190,225,0.75)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * 0.62, Math.PI * 1.05, Math.PI * 1.5);
      ctx.stroke();
    }
  }
}

function drawBlanket(ctx, p, color) {
  const { bodyX: x, bodyY: y } = p;
  ctx.beginPath();
  ctx.moveTo(x - 92, 2);
  ctx.bezierCurveTo(x - 104, y - 40, x - 60, y - 66, x, y - 60);
  ctx.bezierCurveTo(x + 42, y - 56, x + 60, y - 20, x + 62, 4);
  ctx.quadraticCurveTo(x - 10, 14, x - 92, 2);
  ctx.closePath();
  ink(ctx, color, shade(color, -0.45), LW);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [dx, dy] of [[-58, 18], [-22, -22], [-12, 30], [22, -4], [-62, -18], [36, 34]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, 6.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}
