// The pond, the farm and the magic forest: the land, the animals who live there, and the things to buy for them.
// Same rules as things.js: each thing is drawn with its origin on the ground where it stands, `back` behind a pet
// using it and `front` in front. s.ox and s.oy: how far it has moved from its spot. eats: likes being given food.
import { TAU, lerp, clamp, ell, rr, ink, star, heart, shade } from './draw.js';
import { drawLand, roundTree } from './outside.js';

const L = '#7a5568';
const { sin, cos, abs, max, min, PI } = Math;

// The water: middle, and how wide and deep it looks. Pets that swim go up and down on it.
export const LAKE = { x: 0, y: 540, rx: 448, ry: 78 };
export const inLake = (x, y, k, grow = 0) => Math.hypot((x - LAKE.x) / (LAKE.rx * k + grow), (y - LAKE.y) / (LAKE.ry + grow * 0.4)) < 1;
export const PADS = [-168, -56, 56, 168];

const line = (ctx, pts, color, w) => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y)); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.stroke(); };
const eye = (ctx, x, y, r = 4.5) => { ell(ctx, x, y, r, r * 1.15); ctx.fillStyle = '#33242f'; ctx.fill(); ell(ctx, x + r * 0.3, y - r * 0.4, r * 0.35); ctx.fillStyle = '#fff'; ctx.fill(); };
const blink = (t) => t % 3.9 < 0.14;
const shut = (ctx, x, y, r = 5) => { ctx.beginPath(); ctx.arc(x, y - 2, r, 0.2, PI - 0.2); ctx.strokeStyle = '#33242f'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.stroke(); };

// ---------- land ----------

export function drawPondBase(ctx, v) {
  const { k = 1 } = v;
  const cold = v.season === 'winter';
  drawLand(ctx, v, {
    seed: 11,
    bare: (x, y) => inLake(x, y, k, 26),
    behind(c) { for (const [x, s] of [[-590, 1.3], [-455, 1], [520, 1.15], [650, 1.4], [380, 0.85]]) roundTree(ctx, x * k, 505, s, c); },
    ground() {
      ell(ctx, LAKE.x, LAKE.y + 3, LAKE.rx * k + 20, LAKE.ry + 11); ink(ctx, cold ? '#ffffff' : '#ead9aa', cold ? '#c3d6e4' : '#cdb883', 3);
      const g = ctx.createLinearGradient(0, LAKE.y - LAKE.ry, 0, LAKE.y + LAKE.ry);
      g.addColorStop(0, cold ? '#b5dcf0' : '#a5e0f7');
      g.addColorStop(1, cold ? '#8fc6e4' : '#6cc0ea');
      ell(ctx, LAKE.x, LAKE.y, LAKE.rx * k, LAKE.ry); ctx.fillStyle = g; ctx.fill();
      for (const [x, y, r] of [[-430, 612, 16], [-400, 622, 11], [418, 606, 15], [330, 624, 12], [448, 590, 10]]) { ell(ctx, x * k, y, r * 1.3, r * 0.8); ink(ctx, '#d3cdd6', '#a59cab', 2.5); }
    },
  });
}

export function drawFarmBase(ctx, v) {
  const { x0, w, k = 1 } = v;
  drawLand(ctx, v, {
    seed: 23,
    behind(c) {
      // Rows of corn on the hill
      ctx.lineCap = 'round';
      for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) line(ctx, [[(330 + i * 34 - r * 10) * k, 372 + r * 27], [(330 + i * 34 - r * 10) * k, 354 + r * 27]], v.season === 'winter' ? '#c3d5e0' : r % 2 ? '#e8c257' : '#f3d36d', 11);
      // The barn
      ctx.save();
      ctx.translate(-196 * k, 506);
      ctx.beginPath(); ctx.moveTo(-122, 0); ctx.lineTo(-122, -150); ctx.lineTo(-84, -206); ctx.lineTo(0, -246); ctx.lineTo(84, -206); ctx.lineTo(122, -150); ctx.lineTo(122, 0); ctx.closePath(); ink(ctx, '#e2675f', L, 4);
      ctx.strokeStyle = 'rgba(120,40,50,0.2)'; ctx.lineWidth = 3; for (let x = -96; x < 110; x += 24) { ctx.beginPath(); ctx.moveTo(x, -4); ctx.lineTo(x, -150); ctx.stroke(); }
      line(ctx, [[-132, -144], [-90, -208], [0, -252], [90, -208], [132, -144]], L, 21); line(ctx, [[-132, -144], [-90, -208], [0, -252], [90, -208], [132, -144]], v.season === 'winter' ? '#ffffff' : '#fff4e2', 14);
      rr(ctx, -52, -104, 104, 106, 6); ink(ctx, '#c44f4d', '#fff4e2', 5);
      line(ctx, [[-46, -98], [46, -4]], '#fff4e2', 7); line(ctx, [[46, -98], [-46, -4]], '#fff4e2', 7);
      ell(ctx, 0, -166, 24); ink(ctx, '#7a4048', '#fff4e2', 5); ctx.fillStyle = '#ffd65c'; heart(ctx, 0, -166, 11); ctx.fill();
      ctx.restore();
      roundTree(ctx, -600 * k, 504, 1.2, c); roundTree(ctx, 612 * k, 504, 1.3, c);
      // Rail fence
      for (let x = Math.floor(x0 / 118) * 118; x < x0 + w + 20; x += 118) { rr(ctx, x - 8, 418, 16, 92, 5); ink(ctx, '#c79a68', '#8a6340', 2.5); }
      for (const y of [434, 468]) { rr(ctx, x0 - 10, y, w + 20, 14, 5); ink(ctx, '#d8ae7c', '#8a6340', 2.5); }
    },
    ground() { ctx.fillStyle = v.season === 'winter' ? 'rgba(200,214,226,0.6)' : 'rgba(226,190,132,0.6)'; ell(ctx, 200 * k, 596, 250 * k, 34); ctx.fill(); },
  });
}

// The forest is always a little magic: a violet evening, glowing plants, and no seasons.
export function drawForestBase(ctx, v) {
  const { x0, y0, w, h, k = 1 } = v;
  const g = ctx.createLinearGradient(0, y0, 0, 500);
  g.addColorStop(0, '#5a4fa3'); g.addColorStop(0.6, '#9a7fcb'); g.addColorStop(1, '#f0b9dc');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, 500 - y0);
  ell(ctx, 120 * k, 470, 330 * k, 250); ctx.fillStyle = 'rgba(255,226,240,0.35)'; ctx.fill();
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [n, c, wide, base] of [[13, '#8b74c0', 30, 480], [9, '#6f5cab', 52, 500]]) {
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.2 + rnd() * 0.6) / n) * w;
      const s = wide * (0.7 + rnd() * 0.6);
      ctx.beginPath(); ctx.moveTo(x - s, base + 10); ctx.quadraticCurveTo(x - s * 0.4, base - 60, x - s * 0.42, y0 - 10); ctx.lineTo(x + s * 0.42, y0 - 10); ctx.quadraticCurveTo(x + s * 0.4, base - 60, x + s, base + 10); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
    }
    for (let x = x0 - 30; x < x0 + w + 60; x += wide * 2.3) { ell(ctx, x, y0 + 4, wide * 1.7, wide * (1.3 + rnd())); ctx.fillStyle = c; ctx.fill(); }
  }
  for (let i = 0, x = x0 - 20; x < x0 + w + 60; x += 88, i++) { ell(ctx, x, 474 + (i % 3) * 8, 62, 46); ctx.fillStyle = i % 2 ? '#4f9d9a' : '#5aaca2'; ctx.fill(); }
  const f = ctx.createLinearGradient(0, 500, 0, y0 + h);
  f.addColorStop(0, '#5fb5a4'); f.addColorStop(1, '#93d8b4');
  ctx.fillStyle = f; ctx.fillRect(x0, 500, w, y0 + h - 500);
  ctx.fillStyle = '#4fa597';
  for (let x = x0; x < x0 + w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 503); ctx.lineTo(x + 7, 486); ctx.lineTo(x + 14, 503); ctx.fill(); }
  for (let i = 0; i < 44; i++) {
    const x = x0 + rnd() * w;
    const y = 540 + rnd() * (y0 + h - 555);
    if (i % 4) line(ctx, [[x - 6, y - 11], [x, y], [x + 6, y - 11]], 'rgba(50,128,120,0.5)', 4);
    else { ell(ctx, x, y - 8, 15); ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fill(); star(ctx, x, y - 8, 8, 0, 0.5); ctx.fillStyle = ['#fff6c2', '#ffd3ee', '#d3f1ff'][i % 3]; ctx.fill(); }
  }
}

// Little lights drifting between the trees.
export function drawGlow(ctx, v, t) {
  for (let i = 0; i < 18; i++) {
    const x = v.x0 + ((i * 0.618) % 1) * v.w + sin(t * 0.4 + i * 1.9) * 46;
    const y = 170 + ((i * 0.377) % 1) * 430 + sin(t * 0.7 + i) * 24;
    ctx.globalAlpha = 0.3 + 0.6 * abs(sin(t * 0.9 + i * 1.3));
    ell(ctx, x, y, 12); ctx.fillStyle = 'rgba(255,240,180,0.35)'; ctx.fill();
    ell(ctx, x, y, 4); ctx.fillStyle = '#fff9d8'; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- animals ----------

export function drawDuck(ctx, t, o = {}) {
  ctx.beginPath(); ctx.moveTo(-50, -26); ctx.quadraticCurveTo(-40, 2, 4, 2); ctx.bezierCurveTo(42, 2, 48, -30, 26, -38); ctx.quadraticCurveTo(-10, -48, -26, -34); ctx.quadraticCurveTo(-42, -40, -50, -26); ctx.closePath(); ink(ctx, '#fffdf6', '#8c7a6b', 3);
  ctx.beginPath(); ctx.ellipse(-8, -20, 23, 13, -0.12 + sin(t * 3) * 0.05 - (o.flap || 0) * 0.6, 0, TAU); ink(ctx, '#ece2d2', '#a8988a', 2);
  const nod = sin(t * 2.4) * 2 + (o.eat ? 14 + sin(t * 16) * 5 : 0);
  ctx.save(); ctx.translate(30, -34); ctx.rotate(nod * 0.02);
  ctx.beginPath(); ctx.moveTo(-14, 6); ctx.quadraticCurveTo(-10, -18, -10, -30); ctx.lineTo(12, -30); ctx.quadraticCurveTo(10, -10, 10, 8); ctx.closePath(); ink(ctx, '#fffdf6', '#8c7a6b', 3); ink(ctx, '#fffdf6');
  ell(ctx, 2, -38, 19, 18); ink(ctx, '#fffdf6', '#8c7a6b', 3); ell(ctx, 0, -20, 9, 12); ink(ctx, '#fffdf6');
  ctx.beginPath(); ctx.moveTo(17, -42); ctx.quadraticCurveTo(38, -42, 40, -34); ctx.quadraticCurveTo(30, -28, 16, -32); ctx.closePath(); ink(ctx, '#ffad42', '#b3702a', 2.5);
  if (blink(t)) shut(ctx, 7, -42, 4); else eye(ctx, 7, -43, 3.6);
  ctx.fillStyle = '#ff8fb0'; ctx.save(); ctx.translate(-9, -53); ctx.rotate(-0.4); for (const k of [-1, 1]) { ell(ctx, k * 8, 0, 8, 6, k * 0.4); ctx.fill(); } ell(ctx, 0, 0, 4); ctx.fillStyle = '#ffd65c'; ctx.fill(); ctx.restore();
  ctx.restore();
}

export function drawDuckling(ctx, t, s = 1) {
  ctx.save();
  ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-23, -14); ctx.quadraticCurveTo(-16, 2, 2, 2); ctx.bezierCurveTo(20, 2, 22, -16, 10, -18); ctx.quadraticCurveTo(-10, -20, -23, -14); ctx.closePath(); ink(ctx, '#ffdc5e', '#b98a2c', 2.5);
  ell(ctx, 11, -25 + sin(t * 4) * 1.2, 13, 12); ink(ctx, '#ffdc5e', '#b98a2c', 2.5); ell(ctx, 6, -14, 10, 7); ink(ctx, '#ffdc5e');
  ctx.beginPath(); ctx.moveTo(22, -27); ctx.lineTo(33, -22); ctx.lineTo(21, -19); ctx.closePath(); ink(ctx, '#ff9a45', '#b3702a', 2);
  eye(ctx, 14, -28, 2.6);
  ell(ctx, -5, -8, 9, 5); ink(ctx, '#f5c93f');
  ctx.restore();
}

function drawFrog(ctx, t, happy) {
  const puff = 1 + max(0, sin(t * 3)) * 0.05;
  for (const k of [-1, 1]) { ell(ctx, k * 27, -9, 17, 11, k * 0.5); ink(ctx, '#74c768', '#3d7d45', 3); }
  ell(ctx, 0, -20, 28 * puff, 23); ink(ctx, '#8ad97b', '#3d7d45', 3);
  ell(ctx, 0, -12, 18, 13); ink(ctx, '#d9f5c4');
  for (const k of [-1, 1]) { ell(ctx, k * 14, -43, 10); ink(ctx, '#8ad97b', '#3d7d45', 3); ell(ctx, k * 14, -44, 7); ink(ctx, '#fff'); if (happy || blink(t)) { ell(ctx, k * 14, -44, 7); ink(ctx, '#8ad97b'); shut(ctx, k * 14, -43, 4.5); } else eye(ctx, k * 14, -43, 3.6); }
  ctx.beginPath(); ctx.arc(0, -32, 13, 0.25, PI - 0.25); ctx.strokeStyle = '#3d7d45'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,130,130,0.5)'; ell(ctx, -20, -27, 5, 3.5); ctx.fill(); ell(ctx, 20, -27, 5, 3.5); ctx.fill();
}

export function drawHen(ctx, t, { sit = false, eat = false } = {}) {
  if (!sit) for (const x of [-6, 9]) { line(ctx, [[x, -22], [x, -2]], '#e8942f', 5); line(ctx, [[x - 5, 0], [x + 9, 0]], '#e8942f', 5); }
  ctx.translate(0, sit ? 8 : 0);
  ctx.beginPath(); ctx.moveTo(-46, -66); ctx.quadraticCurveTo(-50, -18, -4, -16); ctx.bezierCurveTo(34, -16, 40, -44, 30, -70); ctx.quadraticCurveTo(6, -46, -16, -54); ctx.quadraticCurveTo(-32, -54, -46, -66); ctx.closePath(); ink(ctx, '#fffaf0', '#9a7f6d', 3);
  ctx.beginPath(); ctx.ellipse(-8, -38, 19, 13, 0.15 + sin(t * 2) * 0.04, 0, TAU); ink(ctx, '#f3e2c8', '#c4a98f', 2);
  const peck = eat ? abs(sin(t * 9)) : max(0, sin(t * 0.9) * sin(t * 6) - 0.55) * (sit ? 0 : 2);
  ctx.save(); ctx.translate(20, -58); ctx.rotate(peck * 0.9);
  for (const [x, y, r] of [[-3, -31, 6], [5, -34, 7], [13, -30, 5.5]]) { ell(ctx, x, y, r); ink(ctx, '#ef5a5f', '#a8323f', 2.5); }
  ell(ctx, 5, -14, 16, 17); ink(ctx, '#fffaf0', '#9a7f6d', 3); ell(ctx, 2, 2, 12, 12); ink(ctx, '#fffaf0');
  ctx.beginPath(); ctx.moveTo(20, -18); ctx.lineTo(34, -12); ctx.lineTo(19, -8); ctx.closePath(); ink(ctx, '#ffb13d', '#b3702a', 2);
  ell(ctx, 18, -1, 4.5, 7); ink(ctx, '#ef5a5f');
  if (sit ? sin(t * 0.7) > -0.2 : blink(t)) shut(ctx, 10, -15, 4); else eye(ctx, 10, -17, 3.2);
  ctx.restore();
}

export function drawChick(ctx, t, run) {
  for (const k of [-1, 1]) line(ctx, [[k * 5, -8], [k * 5 + (run ? sin(t * 22 + k) * 5 : 0), -1]], '#e8942f', 3);
  ell(ctx, 0, -19, 15, 14); ink(ctx, '#ffe06a', '#bd922f', 2.5);
  ell(ctx, 8, -33, 11, 10.5); ink(ctx, '#ffe06a', '#bd922f', 2.5); ell(ctx, 4, -25, 9, 6); ink(ctx, '#ffe06a');
  ell(ctx, -4, -19, 7, 5, 0.3 + (run ? sin(t * 24) * 0.4 : 0)); ink(ctx, '#f7cc48');
  ctx.beginPath(); ctx.moveTo(17, -35); ctx.lineTo(25, -31); ctx.lineTo(17, -28); ctx.closePath(); ink(ctx, '#ff9a45');
  eye(ctx, 11, -35, 2.4);
}

export const drawEgg = (ctx, s = 1) => {
  ctx.save(); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, -25); ctx.bezierCurveTo(15, -25, 21, 0, 19, 10); ctx.bezierCurveTo(15, 28, -15, 28, -19, 10); ctx.bezierCurveTo(-21, 0, -15, -25, 0, -25); ctx.closePath(); ink(ctx, '#ffe9d2', '#b98d6a', 3);
  ctx.fillStyle = '#eab98d'; for (const [x, y, r] of [[-7, -4, 2.5], [6, -11, 2], [9, 5, 2.5], [-4, 12, 2]]) { ell(ctx, x, y, r); ctx.fill(); }
  ell(ctx, -8, -10, 3.5, 6, 0.4); ink(ctx, 'rgba(255,255,255,0.85)');
  ctx.restore();
};

function drawSheep(ctx, s, t) {
  const eat = s.eat > 0;
  for (const x of [-38, -20, 22, 40]) { rr(ctx, x - 7, -34, 14, 36, 5); ink(ctx, '#6d5b66', '#47384a', 2.5); }
  const puffs = [[-50, -62, 25], [-32, -88, 27], [0, -96, 29], [32, -86, 27], [48, -60, 24], [-28, -46, 26], [4, -42, 27], [32, -44, 24], [0, -68, 38]];
  const k = 1 + s.wig * 0.12 + sin(t * 1.8) * 0.01;
  ctx.save(); ctx.translate(0, -66); ctx.scale(k, k); ctx.translate(0, 66);
  for (const [x, y, r] of puffs) { ell(ctx, x, y, r); ink(ctx, null, '#b3a398', 3); }
  for (const [x, y, r] of puffs) { ell(ctx, x, y, r); ctx.fillStyle = '#fffaf1'; ctx.fill(); }
  ctx.restore();
  ctx.save(); ctx.translate(58, -80 + sin(t * 1.4) * 2 + (eat ? 8 + sin(t * 16) * 3 : 0)); ctx.rotate(sin(t * 0.7) * 0.06);
  for (const d of [-1, 1]) { ell(ctx, d * 26, -4, 13, 7, d * 0.35); ink(ctx, '#7c6975', '#47384a', 2.5); }
  ctx.beginPath(); ctx.ellipse(0, 6, 22, 29, 0, 0, TAU); ink(ctx, '#7c6975', '#47384a', 3);
  for (const [x, y, r] of [[-14, -22, 11], [2, -27, 13], [16, -20, 10]]) { ell(ctx, x, y, r); ink(ctx, '#fffaf1', '#b3a398', 2); }
  for (const d of [-1, 1]) if (s.wig > 0 || blink(t)) { ctx.save(); ctx.translate(d * 9, 2); ctx.beginPath(); ctx.arc(0, 0, 4, PI, 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); } else { ell(ctx, d * 9, 0, 5, 6); ctx.fillStyle = '#fff'; ctx.fill(); eye(ctx, d * 9 + 1, 1, 3); }
  ctx.beginPath(); ctx.arc(0, 18, 6, 0.2, PI - 0.2); ctx.strokeStyle = '#ffc6cf'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawCow(ctx, s, t) {
  const eat = s.eat > 0;
  const c = '#8a5b45';
  line(ctx, [[-74, -112], [-92 + sin(t * 2) * 8, -76], [-88 + sin(t * 2) * 12, -52]], c, 7); ell(ctx, -88 + sin(t * 2) * 12, -46, 8, 12); ink(ctx, '#7a4d3a');
  for (const x of [-54, -34, 32, 52]) { rr(ctx, x - 10, -46, 20, 48, 6); ink(ctx, '#fffaf4', c, 3); rr(ctx, x - 10, -12, 20, 14, 5); ink(ctx, '#6d5560'); }
  ell(ctx, 6, -40, 22, 13); ink(ctx, '#ffb9c4', c, 2.5);
  const body = () => rr(ctx, -78, -126, 152, 86, 40);
  body(); ink(ctx, '#fffaf4', c, 3.5);
  ctx.save(); body(); ctx.clip(); ctx.fillStyle = '#c98a64'; for (const [x, y, a, b] of [[-48, -108, 32, 25], [14, -66, 27, 21], [44, -118, 23, 18], [-66, -52, 20, 16]]) { ell(ctx, x, y, a, b, 0.3); ctx.fill(); } ctx.restore();
  ctx.save(); ctx.translate(84, -128 + sin(t * 1.2) * 2 + (eat ? 10 + sin(t * 14) * 3 : 0)); ctx.rotate(sin(t * 0.8) * 0.05 - s.wig * 0.12);
  for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 16, -28); ctx.quadraticCurveTo(d * 30, -36, d * 26, -50); ctx.quadraticCurveTo(d * 16, -44, d * 8, -32); ctx.closePath(); ink(ctx, '#ffedc4', c, 2.5); ell(ctx, d * 40, -14, 17, 9, d * 0.3); ink(ctx, '#c98a64', c, 2.5); ell(ctx, d * 40, -13, 9, 4.5, d * 0.3); ink(ctx, '#ffc6cf'); }
  rr(ctx, -31, -36, 62, 66, 26); ink(ctx, '#fffaf4', c, 3.5);
  ell(ctx, 14, -14, 16, 20, 0.2); ink(ctx, '#c98a64');
  ell(ctx, 0, 24, 31, 19); ink(ctx, '#ffc6cf', c, 3);
  ctx.fillStyle = '#b86f7c'; ell(ctx, -11, 20, 3.5, 5); ctx.fill(); ell(ctx, 11, 20, 3.5, 5); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 27, 9, 0.2, PI - 0.2); ctx.strokeStyle = '#b86f7c'; ctx.lineWidth = 3; ctx.stroke();
  for (const d of [-1, 1]) if (s.wig > 0.2 || blink(t)) shut(ctx, d * 14, -11, 5); else eye(ctx, d * 14, -12, 5);
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(74, -92, 21, 9, -0.2, 0.1, PI - 0.1); ctx.strokeStyle = '#e8506a'; ctx.lineWidth = 7; ctx.stroke();
  ctx.save(); ctx.translate(77, -80); ctx.rotate(sin(t * 6) * 0.2 * (0.2 + s.wig)); rr(ctx, -10, 0, 20, 19, 6); ink(ctx, '#ffd04f', '#a8741f', 2.5); ctx.restore();
}

export function drawFairy(ctx, t, color) {
  ctx.save();
  ctx.globalAlpha = 0.55; ell(ctx, 0, 0, 30 + sin(t * 5) * 3); ctx.fillStyle = shade(color, 0.55); ctx.fill(); ctx.globalAlpha = 0.85;
  const f = 0.6 + abs(sin(t * 17)) * 0.4;
  for (const d of [-1, 1]) { ell(ctx, d * 14 * f, -9, 13 * f, 8, d * -0.6); ink(ctx, '#ffffff', shade(color, 0.2), 1.5); ell(ctx, d * 11 * f, 5, 9 * f, 6, d * 0.5); ink(ctx, '#ffffff', shade(color, 0.2), 1.5); }
  ctx.globalAlpha = 1;
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(10, 17); ctx.quadraticCurveTo(0, 21, -10, 17); ctx.closePath(); ink(ctx, color, shade(color, -0.35), 2);
  ell(ctx, 0, -10, 9.5); ink(ctx, '#ffe3c8', shade(color, -0.35), 2);
  ctx.beginPath(); ctx.arc(0, -12, 10, PI, TAU); ctx.fillStyle = shade(color, -0.2); ctx.fill();
  ctx.fillStyle = '#4a3a4c'; ell(ctx, -3.5, -8, 1.5); ctx.fill(); ell(ctx, 3.5, -8, 1.5); ctx.fill();
  ctx.restore();
}

// ---------- things ----------

const reeds = (x, y) => ({
  x, y, hit: [-56, -142, 56, 14],
  back(ctx, s, t) {
    const sway = (i) => sin(t * 1.3 + i + x) * 4 + sin(t * 26) * 7 * s.wig;
    if (s.duck) { // somebody is peeping out
      const up = 0.5 + 0.5 * sin(t * 1.7 + x);
      ctx.save(); ctx.translate(-4, -26 - up * 22); drawDuckling(ctx, t, 1.05); ctx.restore();
    }
    [[-40, -92], [-22, -122], [0, -104], [22, -128], [40, -88]].forEach(([dx, h], i) => {
      ctx.beginPath(); ctx.moveTo(dx * 0.7, 4); ctx.quadraticCurveTo(dx * 0.8, h * 0.5, dx + sway(i), h); ctx.strokeStyle = '#4c8f55'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#79c178'; ctx.lineWidth = 5; ctx.stroke();
      if (i % 2) { ell(ctx, dx + sway(i), h, 9, 20, sway(i) * 0.02); ink(ctx, '#a9734d', '#6d4630', 2.5); }
    });
    for (const [dx, a] of [[-30, -0.35], [-10, -0.1], [12, 0.12], [32, 0.4]]) { ctx.save(); ctx.translate(dx, 6); ctx.rotate(a + sway(dx) * 0.01); ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-6, -44, 0, -66); ctx.quadraticCurveTo(8, -40, 9, 0); ctx.closePath(); ink(ctx, '#6fbb6e', '#3f7d49', 2.5); ctx.restore(); }
  },
});

const nest = (x) => ({
  x, y: 590, hit: [-52, -96, 52, 16], eats: true,
  back(ctx, s, t) {
    const egg = s.egg;
    if (egg) { ctx.save(); ctx.translate(-6, -26); drawHen(ctx, t + x, { eat: s.eat > 0 }); ctx.restore(); }
    ell(ctx, 0, -10, 47, 17); ink(ctx, '#e3b65b', '#9c7430', 3);
    ell(ctx, 0, -14, 34, 9); ink(ctx, '#b98d3f');
    if (egg) { ctx.save(); ctx.translate(0, -24); ctx.rotate(sin(t * 9) * 0.09 * (sin(t * 1.3) > 0.4 ? 1 : 0)); drawEgg(ctx, 0.92); ctx.restore(); } else { ctx.save(); ctx.translate(-2, -14 - s.wig * 8); drawHen(ctx, t + x, { sit: true, eat: s.eat > 0 }); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(-48, -11); ctx.bezierCurveTo(-46, 14, 46, 14, 48, -11); ctx.quadraticCurveTo(0, 8, -48, -11); ctx.closePath(); ink(ctx, '#f0c86e', '#9c7430', 3);
    for (const [a, b] of [[-34, -2], [-14, 5], [10, 5], [30, 0]]) line(ctx, [[a - 7, b - 4], [a + 8, b + 1]], 'rgba(156,116,48,0.6)', 2.5);
  },
});

export const SHROOM_COLORS = ['#ff7f9d', '#ffb44d', '#ffe067', '#7fdc9a', '#7fb6ff'];
const shroom = (i) => ({
  x: -262 + i * 118, y: 596 + (i % 2) * 12, hit: [-52, -120, 52, 14],
  back(ctx, s, t) {
    const c = SHROOM_COLORS[i];
    const lit = clamp(s.lit || 0, 0, 1);
    const dip = s.dip || 0;
    if (lit > 0) { const g = ctx.createRadialGradient(0, -70, 10, 0, -70, 130); g.addColorStop(0, `rgba(255,250,200,${0.85 * lit})`); g.addColorStop(1, 'rgba(255,250,200,0)'); ctx.fillStyle = g; ctx.fillRect(-130, -200, 260, 260); }
    ctx.scale(1 + dip * 0.08, 1 - dip * 0.14);
    ctx.beginPath(); ctx.moveTo(-16, 2); ctx.quadraticCurveTo(-12, -34, -17, -62); ctx.lineTo(17, -62); ctx.quadraticCurveTo(12, -34, 18, 2); ctx.quadraticCurveTo(0, 9, -16, 2); ctx.closePath(); ink(ctx, '#fff4e2', '#7b6796', 3);
    ctx.beginPath(); ctx.moveTo(-54, -56); ctx.bezierCurveTo(-54, -122, 54, -122, 54, -56); ctx.quadraticCurveTo(0, -40, -54, -56); ctx.closePath(); ink(ctx, lit > 0 ? shade(c, 0.35) : c, shade(c, -0.45), 3.5);
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (const [x, y, r] of [[-26, -74, 8], [2, -92, 9], [28, -72, 7], [4, -64, 5]]) { ell(ctx, x, y, r, r * 0.8); ctx.fill(); }
    if (lit > 0) { ctx.beginPath(); ctx.arc(0, -30, 5, 0, TAU); ctx.fillStyle = '#7b4a68'; ctx.fill(); } else { ctx.beginPath(); ctx.arc(0, -32, 5, 0.2, PI - 0.2); ctx.strokeStyle = '#7b4a68'; ctx.lineWidth = 2.5; ctx.stroke(); }
    for (const d of [-1, 1]) { ell(ctx, d * 7, -40, 2.4, lit > 0 ? 3.4 : 2.6); ctx.fillStyle = '#4a3a4c'; ctx.fill(); }
  },
});

export const PLACE_THINGS = {
  // The way to everywhere else: a signpost with a picture on each arm
  path: {
    x: -536, y: 566, hit: [-76, -226, 82, 12],
    back(ctx, s, t) {
      ctx.rotate(sin(t * 20) * 0.03 * s.wig);
      rr(ctx, -9, -206, 18, 210, 6); ink(ctx, '#b98358', L, 3.5);
      ell(ctx, 0, -210, 13); ink(ctx, '#ffd65c', L, 3);
      const arm = (y, d, c, draw) => { ctx.save(); ctx.translate(0, y); ctx.beginPath(); ctx.moveTo(-d * 52, -19); ctx.lineTo(d * 52, -19); ctx.lineTo(d * 74, 0); ctx.lineTo(d * 52, 19); ctx.lineTo(-d * 52, 19); ctx.closePath(); ink(ctx, c, L, 3.5); draw(); ctx.restore(); };
      arm(-172, 1, '#ffb86b', () => { ctx.fillStyle = '#fff'; heart(ctx, 0, 0, 12); ctx.fill(); });
      arm(-124, -1, '#8fd0f7', () => { ctx.save(); ctx.translate(-2, 13); drawDuckling(ctx, 0, 0.8); ctx.restore(); });
      arm(-76, 1, '#c3a6f5', () => { ctx.fillStyle = '#fff3a8'; star(ctx, 0, 0, 14, 0, 0.5); ctx.fill(); });
      ell(ctx, 0, 0, 34, 10); ink(ctx, '#7cc070');
    },
  },

  // ---- pond ----
  lake: {
    x: 0, y: LAKE.y, flat: true, hit: [-430, -66, 430, 66],
    back(ctx, s, t, night, v) {
      const k = v?.k || 1;
      ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4;
      for (const [x, y, len, o] of [[-250, -38, 60, 0], [-90, -54, 46, 2], [120, -34, 66, 4], [300, -14, 54, 1], [-330, 6, 50, 3], [-60, 34, 62, 5], [210, 40, 56, 2.6]]) { const u = sin(t * 0.9 + o); ctx.globalAlpha = 0.35 + 0.35 * u; ctx.beginPath(); ctx.moveTo(x * k + u * 12, y); ctx.lineTo(x * k + len + u * 12, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      const f = s.leap;
      if (!f) return;
      const u = f.t / 0.95; // a fish jumps out where the water was tapped
      ctx.save(); ctx.translate(f.x + f.d * (u - 0.5) * 120, f.y - sin(u * PI) * 120); ctx.scale(f.d, 1); ctx.rotate(lerp(-0.9, 1, u));
      ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-42, -13); ctx.lineTo(-42, 13); ctx.closePath(); ink(ctx, '#ff9a5c', '#b3552a', 3); ell(ctx, 0, 0, 28, 15); ink(ctx, '#ffb26b', '#b3552a', 3); ell(ctx, 4, 6, 18, 7); ink(ctx, '#ffe2bd'); eye(ctx, 15, -3, 3.5);
      ctx.restore();
    },
  },

  duck: {
    x: 0, y: 506, hit: [-66, -96, 76, 26], eats: true,
    back(ctx, s, t) {
      for (const [i, d] of (s.line || []).entries()) if (d.here > 0) { ctx.save(); ctx.translate(d.x, 3 + sin(t * 3 + i) * 2); ctx.scale(d.dir * d.here, d.here); drawDuckling(ctx, t + i, 1); ctx.restore(); }
      ctx.translate(0, sin(t * 2.2) * 2);
      ctx.scale(s.dir || 1, 1); drawDuck(ctx, t, { eat: s.eat > 0, flap: s.wig });
      ctx.beginPath(); ctx.ellipse(0, 4, 56, 9, 0, 0, PI); ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 4; ctx.stroke();
    },
  },

  frog: {
    x: -300, y: 566, hit: [-66, -92, 66, 22], eats: true,
    back(ctx, s, t) {
      ell(ctx, 0, 2, 58, 17); ink(ctx, '#6fbf6b', '#3d7d45', 3);
      ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(56, -12); ctx.lineTo(62, 6); ctx.closePath(); ctx.fillStyle = '#7cc9ee'; ctx.fill();
      const up = s.wig > 0 ? abs(sin(s.wig * PI * 2)) * 46 * s.wig : 0;
      ctx.translate(-4, -2 - up); drawFrog(ctx, t, s.wig > 0 || s.eat > 0);
    },
  },

  reeds0: reeds(-392, 600), reeds1: reeds(532, 604), reeds2: reeds(-176, 478), reeds3: reeds(214, 476),

  pads: {
    x: -20, y: 602, hit: [-222, -34, 222, 24], picture: [-120, -84, 120, 40],
    back(ctx, s, t, night, v) {
      (v ? PADS : [-62, 58]).forEach((x, i) => {
        const dip = s.dips?.[i] || 0;
        const y = (i % 2 ? -10 : 0) + dip * 9 + sin(t * 1.6 + i) * 1.5;
        ell(ctx, x, y + 4, 52, 16); ctx.fillStyle = 'rgba(40,110,150,0.25)'; ctx.fill();
        ell(ctx, x, y, 50, 15); ink(ctx, '#7fce78', '#3d7d45', 3);
        line(ctx, [[x, y], [x + 34, y - 9]], '#3d7d45', 3);
        if (i % 2) { for (let n = 0; n < 5; n++) { ell(ctx, x - 26 + cos(n * 1.257 - PI / 2) * 9, y - 9 + sin(n * 1.257 - PI / 2) * 7, 8, 6); ink(ctx, '#ffd3e4', '#c5809e', 1.8); } ell(ctx, x - 26, y - 9, 5); ink(ctx, '#ffd65c'); }
      });
    },
  },

  boat: {
    x: 60, y: 556, hit: [-112, -196, 112, 24], seat: 10,
    back(ctx, s, t) {
      ctx.rotate(sin(t * 1.7) * 0.025);
      rr(ctx, -5, -190, 10, 170, 4); ink(ctx, '#c79a68', L, 3);
      const belly = 74 + sin(t * 1.3) * 5;
      ctx.beginPath(); ctx.moveTo(8, -184); ctx.quadraticCurveTo(belly, -120, 74, -56); ctx.lineTo(8, -56); ctx.closePath(); ink(ctx, '#ffffff', L, 3.5);
      ctx.fillStyle = '#ff7f9d'; heart(ctx, 32, -90, 17); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-8, -170); ctx.lineTo(-52, -56); ctx.lineTo(-8, -56); ctx.closePath(); ink(ctx, '#ffe08a', L, 3.5);
      ctx.beginPath(); ctx.moveTo(-5, -190); ctx.lineTo(-34, -199 + sin(t * 6) * 3); ctx.lineTo(-5, -208); ctx.closePath(); ink(ctx, '#ef5d7a', L, 2.5);
      ell(ctx, 0, -32, 96, 15); ink(ctx, '#a86d48', L, 3.5);
    },
    front(ctx, s, t) {
      ctx.save(); ctx.rotate(sin(t * 1.7) * 0.025);
      ctx.beginPath(); ctx.moveTo(-108, -38); ctx.quadraticCurveTo(-88, 12, -52, 12); ctx.lineTo(56, 12); ctx.quadraticCurveTo(94, 10, 112, -42); ctx.quadraticCurveTo(0, -10, -108, -38); ctx.closePath(); ink(ctx, '#ef7d62', L, 4);
      ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-90, -14); ctx.quadraticCurveTo(0, 10, 92, -16); ctx.stroke();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 13, 84, 9, 0, 0, PI); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 5; ctx.stroke();
    },
  },

  dive: {
    x: 424, y: 676, hit: [-150, -230, 62, 12],
    back(ctx, s) {
      const bend = (s.dip || 0) * 12;
      for (const x of [-34, 34]) { line(ctx, [[x, 0], [x, -214]], L, 17); line(ctx, [[x, 0], [x, -214]], '#8fb8ff', 10); }
      for (let i = 1; i < 6; i++) { rr(ctx, -32, -30 * i - 5, 64, 10, 5); ink(ctx, '#ffd65c', L, 2.5); }
      ctx.beginPath(); ctx.moveTo(44, -176); ctx.lineTo(-60, -176); ctx.quadraticCurveTo(-110, -176, -146, -174 + bend); ctx.strokeStyle = L; ctx.lineWidth = 21; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#ff8fb0'; ctx.lineWidth = 14; ctx.stroke();
      line(ctx, [[-34, -214], [34, -214]], L, 15); line(ctx, [[-34, -214], [34, -214]], '#8fb8ff', 8);
    },
  },

  // ---- farm ----
  coop: {
    x: 212, y: 556, hit: [-150, -226, 150, -36],
    back(ctx, s, t) {
      for (const x of [-88, 88]) { rr(ctx, x - 8, -40, 16, 44, 4); ink(ctx, '#a87555', L, 3); }
      rr(ctx, -112, -146, 224, 112, 8); ink(ctx, '#ffe1b0', L, 3.5);
      ctx.strokeStyle = 'rgba(170,115,60,0.3)'; ctx.lineWidth = 3; for (const y of [-118, -90, -62]) { ctx.beginPath(); ctx.moveTo(-108, y); ctx.lineTo(108, y); ctx.stroke(); }
      ell(ctx, 0, -88, 33); ink(ctx, '#7a5648', L, 3.5);
      ctx.save(); ell(ctx, 0, -88, 33); ctx.clip(); ctx.translate(-4, -36 + (1 - clamp(s.wig * 2, 0, 1)) * 26); drawHen(ctx, t); ctx.restore();
      for (const x of [-74, 74]) { rr(ctx, x - 20, -110, 40, 38, 6); ink(ctx, '#bfe8fb', L, 3); line(ctx, [[x, -108], [x, -74]], '#fffaf1', 5); }
      ctx.beginPath(); ctx.moveTo(-138, -136); ctx.lineTo(-88, -214); ctx.lineTo(88, -214); ctx.lineTo(138, -136); ctx.closePath(); ink(ctx, '#ef7d62', L, 4);
      ctx.strokeStyle = 'rgba(140,50,50,0.3)'; ctx.lineWidth = 4; for (const y of [-162, -188]) { const q = 138 - (-136 - y) * 0.64; ctx.beginPath(); ctx.moveTo(-q + 6, y); ctx.lineTo(q - 6, y); ctx.stroke(); }
    },
  },
  nest0: nest(100), nest1: nest(212), nest2: nest(324),

  sheep: { x: -66, y: 586, hit: [-82, -134, 92, 10], eats: true, back(ctx, s, t) { ell(ctx, 4, 0, 72, 12); ctx.fillStyle = 'rgba(90,50,60,0.16)'; ctx.fill(); ctx.translate(0, -(s.hop || 0)); drawSheep(ctx, s, t); } },
  cow: { x: -330, y: 580, hit: [-96, -186, 130, 10], eats: true, back(ctx, s, t) { ell(ctx, 0, 0, 92, 13); ctx.fillStyle = 'rgba(90,50,60,0.16)'; ctx.fill(); ctx.translate(0, -(s.hop || 0)); drawCow(ctx, s, t); } },

  mud: {
    x: -404, y: 716, flat: true, hit: [-136, -46, 136, 40],
    back(ctx, s, t) {
      for (const [x, y, a, b] of [[0, 0, 130, 36], [-86, 12, 46, 18], [92, -8, 42, 18]]) { ell(ctx, x, y, a, b); ink(ctx, null, '#75503a', 3.5); }
      for (const [x, y, a, b] of [[0, 0, 130, 36], [-86, 12, 46, 18], [92, -8, 42, 18]]) { ell(ctx, x, y, a, b); ctx.fillStyle = '#9b6d4d'; ctx.fill(); }
      ell(ctx, -8, -8, 92, 18); ink(ctx, '#b28462');
      for (const [x, o] of [[-52, 0], [30, 1.3], [80, 2.1]]) { const r = (t * 0.5 + o) % 1; ell(ctx, x, -4 + o * 4, 9 * r, 7 * r); ctx.fillStyle = `rgba(214,176,140,${1 - r})`; ctx.fill(); }
    },
  },

  hay: {
    x: 498, y: 640, hit: [-150, -196, 116, 14],
    back(ctx, s, t) {
      const bale = (x, y, w) => { rr(ctx, x, y, w, 66, 13); ink(ctx, '#f2cc66', '#a67c2e', 3.5); for (const u of [0.28, 0.72]) line(ctx, [[x + w * u, y + 3], [x + w * u, y + 63]], '#d9674f', 6); ctx.strokeStyle = 'rgba(166,124,46,0.5)'; ctx.lineWidth = 3; for (const [a, b] of [[0.1, 18], [0.45, 34], [0.86, 24], [0.4, 52]]) { ctx.beginPath(); ctx.moveTo(x + w * a, y + b); ctx.lineTo(x + w * a + 14, y + b - 5); ctx.stroke(); } };
      bale(-62, -66, 84); bale(20, -66, 88); bale(-18, -130, 92);
    },
    front(ctx, s, t) {
      ctx.save(); ctx.translate(-92, 8); ctx.scale(1, 1 + sin(t * 26) * 0.05 * s.wig);
      ctx.beginPath(); ctx.moveTo(-72, 4); ctx.bezierCurveTo(-60, -34, -34, -50, -4, -60); ctx.bezierCurveTo(30, -56, 60, -34, 74, 4); ctx.quadraticCurveTo(0, 16, -72, 4); ctx.closePath(); ink(ctx, '#f7d877', '#a67c2e', 3.5);
      for (let i = 0; i < 20; i++) { const u = (i * 0.618) % 1 - 0.5; const y = -((i * 0.37) % 1) * 44 * (1 - abs(u) * 1.6); line(ctx, [[u * 118 - 10, y - 3], [u * 118 + 10, y + (i % 3) * 3 - 3]], i % 2 ? '#d9ae48' : '#ffe9a6', 3.5); }
      ctx.restore();
    },
  },

  tractor: {
    x: 356, y: 738, hit: [-128, -172, 128, 10], seat: 66,
    back(ctx, s, t) {
      ctx.scale(s.dir || -1, 1);
      ctx.translate(0, s.on2 ? sin(t * 34) * 1.6 : 0);
      rr(ctx, 48, -164, 11, 52, 4); ink(ctx, '#6d6579', L, 3);
      rr(ctx, -92, -122, 20, 66, 9); ink(ctx, '#ffd65c', L, 3.5); // the back of the seat
      rr(ctx, -88, -72, 84, 18, 8); ink(ctx, '#ffd65c', L, 3.5);
    },
    front(ctx, s, t) {
      ctx.scale(s.dir || -1, 1);
      ctx.save(); ctx.translate(0, s.on2 ? sin(t * 34) * 1.6 : 0);
      ctx.beginPath(); ctx.moveTo(-86, -30); ctx.lineTo(-86, -62); ctx.lineTo(4, -62); ctx.quadraticCurveTo(10, -116, 24, -116); ctx.lineTo(96, -112); ctx.quadraticCurveTo(114, -108, 114, -84); ctx.lineTo(114, -30); ctx.closePath(); ink(ctx, '#e8505b', L, 4);
      ctx.fillStyle = '#ff9aa2'; rr(ctx, 34, -102, 58, 10, 5); ctx.fill();
      for (const x of [48, 66, 84]) line(ctx, [[x, -78], [x, -50]], 'rgba(120,30,50,0.45)', 5);
      ell(ctx, 112, -84, 9); ink(ctx, '#fff3a8', L, 3);
      ctx.restore();
      line(ctx, [[2, -92], [-14, -114]], L, 8); ctx.save(); ctx.translate(-16, -116); ctx.rotate(0.7); ell(ctx, 0, 0, 7, 21); ctx.strokeStyle = L; ctx.lineWidth = 7; ctx.stroke(); ctx.restore();
      const wheel = (x, r) => { ctx.save(); ctx.translate(x, -r + 4); ctx.rotate((s.roll || 0) / r); ctx.strokeStyle = '#4b4463'; ctx.lineWidth = 11; ctx.setLineDash([10, 9]); ell(ctx, 0, 0, r - 2); ctx.stroke(); ctx.setLineDash([]); ell(ctx, 0, 0, r - 5); ink(ctx, '#5d5579'); ell(ctx, 0, 0, r * 0.52); ink(ctx, '#ffd65c', L, 3); for (let i = 0; i < 4; i++) { ctx.rotate(PI / 2); ell(ctx, r * 0.3, 0, 3.5); ctx.fillStyle = L; ctx.fill(); } ctx.restore(); };
      wheel(-54, 46); wheel(78, 30);
    },
  },

  // ---- magic forest ----
  oak: {
    x: 474, y: 574, hit: [-128, -430, 128, 10], picture: [-150, -420, 150, 10],
    back(ctx, s, t) {
      const up = s.wig > 0 || s.awake;
      const sway = sin(t * 0.8) * 3 + sin(t * 24) * 7 * s.wig;
      ctx.beginPath(); ctx.moveTo(-104, 6); ctx.quadraticCurveTo(-62, -30, -60, -110); ctx.lineTo(-58, -250); ctx.lineTo(58, -250); ctx.lineTo(62, -110); ctx.quadraticCurveTo(64, -28, 108, 6); ctx.quadraticCurveTo(0, 22, -104, 6); ctx.closePath(); ink(ctx, '#a87a68', '#5d4158', 4);
      ctx.strokeStyle = 'rgba(93,65,88,0.3)'; ctx.lineWidth = 4; for (const [x, y, d] of [[-42, -40, 40], [40, -46, 36], [-46, -206, 26], [46, -214, 30]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x * 0.86, y - d / 2, x, y - d); ctx.stroke(); }
      const puffs = [[-92, -262, 60], [94, -258, 62], [-74, -340, 66], [72, -344, 68], [0, -380, 62], [0, -280, 74]];
      for (const [x, y, r] of puffs) { ell(ctx, x + sway, y, r); ink(ctx, null, '#4c3f86', 4); }
      for (const [x, y, r] of puffs) { ell(ctx, x + sway, y, r); ctx.fillStyle = '#b48be0'; ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; for (const [x, y, r] of [[-86, -356, 34], [10, -404, 30], [96, -272, 26]]) { ell(ctx, x + sway, y, r, r * 0.7); ctx.fill(); }
      for (const [i, [x, y]] of [[-100, -262], [-56, -334], [4, -372], [58, -318], [104, -262], [6, -290]].entries()) { star(ctx, x + sway, y, 11 + sin(t * 2.4 + i * 2) * 3, i, 0.5); ink(ctx, '#fff3a8', '#e0b04c', 2); }
      // A kind old face
      for (const d of [-1, 1]) {
        if (up && !blink(t)) { ell(ctx, d * 25, -158, 14, 16); ink(ctx, '#fff8ec', '#5d4158', 3); eye(ctx, d * 25 - 2, -156, 7); } else shut(ctx, d * 25, -156, 11);
        line(ctx, [[d * 14, -184 - s.wig * 6], [d * 38, -186 - s.wig * 9]], '#5d4158', 6);
        ell(ctx, d * 38, -128, 11, 7); ctx.fillStyle = 'rgba(255,130,150,0.45)'; ctx.fill();
      }
      ell(ctx, 0, -134, 11, 9); ink(ctx, '#c39482', '#5d4158', 3);
      if (up) { ctx.beginPath(); ctx.arc(0, -114, 19, 0, PI); ctx.closePath(); ink(ctx, '#7a3f55', '#5d4158', 3); } else { ctx.beginPath(); ctx.arc(0, -118, 15, 0.3, PI - 0.3); ctx.strokeStyle = '#5d4158'; ctx.lineWidth = 4; ctx.stroke(); }
      rr(ctx, -24, -62, 48, 66, 22); ink(ctx, '#ffd98a', '#5d4158', 3.5); ell(ctx, 12, -28, 4); ink(ctx, '#5d4158'); // a tiny door
    },
  },
  shroom0: shroom(0), shroom1: shroom(1), shroom2: shroom(2), shroom3: shroom(3), shroom4: shroom(4),

  cloud: {
    x: -406, y: 704, hit: [-128, -108, 128, 14], seat: 56,
    back(ctx, s, t) {
      const up = s.oy || 0;
      ell(ctx, 0, 0, 92 * (1 - up / 600), 14 * (1 - up / 600)); ctx.fillStyle = 'rgba(60,40,90,0.2)'; ctx.fill();
      ctx.translate(0, -up + sin(t * 1.6) * 4);
      if (up > 20) { ctx.lineCap = 'butt'; ['#ff9db0', '#ffd98a', '#fff3a8', '#a8e6b0', '#a5d0ff', '#cdb4ff'].forEach((c, i) => { ctx.beginPath(); ctx.arc(-(s.dir || 1) * 128, 6, 92 - i * 9, PI * (s.dir > 0 ? 1.5 : 1), PI * (s.dir > 0 ? 2 : 1.5)); ctx.strokeStyle = c; ctx.globalAlpha = clamp((up - 20) / 80, 0, 0.8); ctx.lineWidth = 10; ctx.stroke(); }); ctx.globalAlpha = 1; }
      const p = [[-84, -34, 32], [-44, -56, 38], [6, -62, 42], [54, -52, 36], [88, -32, 30], [0, -28, 46], [-46, -24, 34], [48, -22, 34]];
      for (const [x, y, r] of p) { ell(ctx, x, y, r, r * 0.86); ink(ctx, null, '#a99acb', 3.5); }
      for (const [x, y, r] of p) { ell(ctx, x, y, r, r * 0.86); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      ctx.fillStyle = '#e8e2f7'; ell(ctx, 0, -10, 84, 12); ctx.fill();
      for (const d of [-1, 1]) { shut(ctx, d * 17, -30, 6); ell(ctx, d * 32, -22, 8, 5); ctx.fillStyle = 'rgba(255,140,170,0.5)'; ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, -26, 7, 0.2, PI - 0.2); ctx.strokeStyle = '#5a4a6e'; ctx.lineWidth = 3; ctx.stroke();
    },
  },

  pot: {
    x: 412, y: 736, hit: [-104, -128, 104, 16],
    back(ctx, s, t) {
      ell(ctx, 0, -96, 88, 24); ink(ctx, '#5a4f86', '#3a3160', 4);
      const g = ctx.createLinearGradient(-76, 0, 76, 0);
      ['#ff8fa8', '#ffc46b', '#fff08a', '#8fe0a0', '#8cc4ff', '#c79bff'].forEach((c, i) => g.addColorStop(i / 5, c));
      ell(ctx, 0, -92, 76, 18); ctx.fillStyle = g; ctx.fill();
      for (let i = 0; i < 4; i++) { const u = (t * 0.6 + i * 0.27) % 1; ell(ctx, (i - 1.5) * 36, -94 - u * 34, 9 * (1 - u * 0.4)); ctx.fillStyle = `rgba(255,255,255,${0.75 * (1 - u)})`; ctx.fill(); }
    },
    front(ctx, s, t) {
      ctx.rotate(sin(t * 26) * 0.03 * s.wig);
      for (const x of [-52, 52]) line(ctx, [[x, -8], [x * 1.12, 8]], '#3a3160', 14);
      ctx.beginPath(); ctx.moveTo(-88, -96); ctx.bezierCurveTo(-116, 4, -66, 10, 0, 10); ctx.bezierCurveTo(66, 10, 116, 4, 88, -96); ctx.bezierCurveTo(60, -68, -60, -68, -88, -96); ctx.closePath(); ink(ctx, '#7566ab', '#3a3160', 4);
      ell(ctx, -56, -44, 9, 20, 0.2); ink(ctx, 'rgba(255,255,255,0.3)');
      ['#ff8fa8', '#fff08a', '#8cc4ff'].forEach((c, i) => { star(ctx, -34 + i * 34, -34 + (i % 2) * 8, 13, i * 0.3, 0.5); ctx.fillStyle = c; ctx.fill(); });
    },
  },

  bloom: {
    x: 0, y: 740, hit: [-122, -124, 122, 14],
    back(ctx, s, t) {
      const c = clamp(s.close || 0, 0, 1);
      for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 20, 2); ctx.quadraticCurveTo(d * 90, -34, d * 134, 2); ctx.quadraticCurveTo(d * 80, 18, d * 20, 2); ctx.closePath(); ink(ctx, '#62b98d', '#2f7a68', 3.5); }
      for (const a of [-1.15, -0.6, 0, 0.6, 1.15]) { ctx.save(); ctx.translate(0, -18); ctx.rotate(a * (1 - c * 0.72) + sin(t + a) * 0.02); ctx.beginPath(); ctx.moveTo(-20, 0); ctx.bezierCurveTo(-46, -50, -30, -96 - c * 60, 0, -112 - c * 70); ctx.bezierCurveTo(30, -96 - c * 60, 46, -50, 20, 0); ctx.closePath(); ink(ctx, '#ff9fd0', '#a34f8d', 3.5); ctx.restore(); }
      ell(ctx, 0, -28, 74, 20); ink(ctx, '#ffe27a', '#d9a03c', 3);
    },
    front(ctx, s, t) {
      const c = clamp(s.close || 0, 0, 1);
      ctx.scale(1 + c * 0.42, 1 + c * 0.12);
      for (const a of [-0.95, 0.95, -0.42, 0.42]) { ctx.save(); ctx.translate(0, 6); ctx.rotate(a * (1.25 - c * 0.85)); const h = 58 + c * 128; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.bezierCurveTo(-54, -h * 0.42, -34, -h * 0.86, 0, -h); ctx.bezierCurveTo(34, -h * 0.86, 54, -h * 0.42, 22, 0); ctx.closePath(); ink(ctx, abs(a) > 0.5 ? '#ff86c2' : '#ffb3dc', '#a34f8d', 3.5); ctx.restore(); }
    },
  },
};

// ---------- pictures for the map ----------

// A postcard of a place: its land with a few of its things, w wide and h high, from the top left corner.
const CARD = {
  garden: [['tree', 250], ['plot1', 0], ['home', -260]],
  pond: [['lake', 0], ['reeds2', -120], ['duck', 30], ['frog', -190]],
  farm: [['coop', 190], ['nest1', 190], ['sheep', -20], ['cow', -210]],
  forest: [['oak', 210], ['shroom0', -220], ['shroom2', -90], ['shroom4', 40]],
  room: [['window', -60], ['lamp', -250], ['rug', 0], ['plant', 240]],
};
export function drawPostcard(ctx, id, base, things, w, h, season) {
  const v = { x0: -330, y0: 160, w: 660, h: (660 * h) / w, k: id === 'room' ? 1 : 0.62, season };
  ctx.save();
  ctx.scale(w / 660, w / 660);
  ctx.translate(330, -160);
  base(ctx, v);
  for (const [name, x] of CARD[id]) {
    const d = things[name];
    const s = { wig: 0, on: true, egg: true, dir: 1, line: [{ x: -70, dir: 1, here: 1 }, { x: -115, dir: 1, here: 1 }], plot: { seed: 'flower', stage: 2 } };
    ctx.save(); ctx.translate(x, min(d.y, 700)); d.back(ctx, s, 1, 0, v); ctx.restore();
    if (d.front) { ctx.save(); ctx.translate(x, d.y); d.front(ctx, s, 1); ctx.restore(); }
  }
  ctx.restore();
}
