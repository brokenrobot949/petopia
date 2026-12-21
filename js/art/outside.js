// What every place outdoors shares: land and sky in the colors of the season, things that drift down, and the one
// thing each season brings to the garden. Same rules as things.js for things.
import { clamp, ell, rr, ink } from './draw.js';

const L = '#7a5568';
const { sin, cos, abs, PI } = Math;
export const GROUND = 500;

const LOOK = {
  spring: { sky: ['#86cdf5', '#e2f6ff'], grass: ['#8fd07f', '#a9de90'], tuft: 'rgba(86,158,82,0.55)', edge: '#7cc070', hill: ['#bfe6b4', '#b2dfa6', '#a3d698'], bush: ['#ffd3e2', '#86c97f'], tree: ['#ffc6da', '#b8708c'], flowers: true },
  summer: { sky: ['#7cc8f5', '#e2f6ff'], grass: ['#8fd07f', '#a9de90'], tuft: 'rgba(86,158,82,0.55)', edge: '#7cc070', hill: ['#bfe6b4', '#b2dfa6', '#a3d698'], bush: ['#86c97f', '#7ac174'], tree: ['#7ccb78', '#3f8550'], flowers: true },
  autumn: { sky: ['#9fd0ee', '#fff0dc'], grass: ['#c6c873', '#dcd791'], tuft: 'rgba(140,138,60,0.5)', edge: '#aeb05e', hill: ['#efdca6', '#e9cd90', '#e2bd7c'], bush: ['#eeb068', '#df8f54'], tree: ['#f4a652', '#a65f2b'], flowers: false },
  winter: { sky: ['#a6cbe9', '#f0f7fc'], grass: ['#e2edf7', '#f8fbff'], tuft: 'rgba(150,180,205,0.55)', edge: '#cddfec', hill: ['#eef5fa', '#e3eef6', '#d7e6f1'], bush: ['#d3e6ee', '#bcd6e2'], tree: ['#eaf4f8', '#7f9fb4'], flowers: false },
};
export const lookOf = (v) => LOOK[v?.season] || LOOK.summer;

// Sky, hills, bushes and grass. behind: drawn between the bushes and the grass. ground: drawn on the grass, before the
// tufts. bare(x, y): true where nothing should grow.
export function drawLand(ctx, v, { behind = null, ground = null, bare = () => false, seed = 7 } = {}) {
  const { x0, y0, w, h, k = 1 } = v;
  const c = lookOf(v);
  const g = ctx.createLinearGradient(0, y0, 0, GROUND);
  g.addColorStop(0, c.sky[0]);
  g.addColorStop(1, c.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, GROUND - y0);
  [[-430, 520, 420, 190], [330, 530, 520, 220], [-40, 540, 380, 150]].forEach(([x, y, rx, ry], i) => { ell(ctx, x * k, y, rx * k, ry); ctx.fillStyle = c.hill[i]; ctx.fill(); });
  for (let i = 0, x = x0 - 20; x < x0 + w + 60; x += 92, i++) { ell(ctx, x, 440 + (i % 3) * 8, 66, 52); ctx.fillStyle = c.bush[i % 2 ? 0 : 1]; ctx.fill(); }
  behind?.(c);
  const f = ctx.createLinearGradient(0, GROUND, 0, y0 + h);
  f.addColorStop(0, c.grass[0]);
  f.addColorStop(1, c.grass[1]);
  ctx.fillStyle = f;
  ctx.fillRect(x0, GROUND, w, y0 + h - GROUND);
  ctx.fillStyle = c.edge;
  for (let x = x0; x < x0 + w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 503); ctx.lineTo(x + 7, 488); ctx.lineTo(x + 14, 503); ctx.fill(); }
  ground?.(c);
  // Tufts and daisies, always in the same places
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = x0 + rnd() * w;
    const y = 545 + rnd() * (y0 + h - 560);
    if (bare(x, y)) continue;
    if (i % 3) {
      ctx.strokeStyle = c.tuft; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (const d of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x + d * 0.5, y); ctx.lineTo(x + d, y - 13 + abs(d) * 0.4); ctx.stroke(); }
    } else if (c.flowers) {
      ctx.fillStyle = ['#ffffff', '#ffd9e6', '#fff0a8'][i % 9 / 3 | 0];
      for (let n = 0; n < 5; n++) { ell(ctx, x + cos(n * 1.257) * 6, y + sin(n * 1.257) * 4, 4.5, 3.6); ctx.fill(); }
      ell(ctx, x, y, 3.4, 2.8); ctx.fillStyle = '#ffc94d'; ctx.fill();
    } else if (v.season === 'autumn') { fallenLeaf(ctx, x, y, i, 0.8, i); } else { ell(ctx, x, y, 26, 7); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill(); }
  }
}

// A round tree for the background.
export function roundTree(ctx, x, y, s, c) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#b07a52'; ctx.fillRect(-8, -60, 16, 62);
  for (const [px, py, r] of [[-26, -84, 34], [26, -84, 34], [0, -114, 38]]) { ell(ctx, px, py, r); ctx.fillStyle = c.tree[0]; ctx.fill(); }
  ctx.restore();
}

const LEAVES = ['#f08a4a', '#f5b94e', '#d9603f', '#e8a13c'];
function fallenLeaf(ctx, x, y, n, s = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-13, 0); ctx.quadraticCurveTo(0, -12, 13, 0); ctx.quadraticCurveTo(0, 12, -13, 0);
  ctx.fillStyle = LEAVES[n % 4]; ctx.fill();
  ctx.strokeStyle = 'rgba(120,60,30,0.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(9, 0); ctx.stroke();
  ctx.restore();
}

// Snow, leaves, blossom or dandelion fluff in the air. Worked out from the time alone, so there is nothing to keep.
const FALL = { winter: [46, 46], autumn: [13, 62], spring: [13, 44], summer: [8, 16] };
export function drawFalling(ctx, v, t, season) {
  const [n, speed] = FALL[season];
  const H = v.h + 80;
  for (let i = 0; i < n; i++) {
    const deep = 0.6 + ((i * 0.37) % 1) * 0.6;
    const fall = ((i * 0.618) % 1) * H + t * speed * deep;
    const y = v.y0 - 40 + (fall % H);
    const x = v.x0 + (((i * 0.754 + Math.floor(fall / H) * 0.31) % 1) * (v.w + 100) - 50) + sin(t * 0.9 + i * 2.1) * 34;
    if (season === 'winter') { ell(ctx, x, y, 5.5 * deep); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill(); } else if (season === 'autumn') fallenLeaf(ctx, x, y, i, deep, t * 1.4 + i);
    else if (season === 'spring') { ell(ctx, x, y, 8 * deep, 5 * deep, t + i); ctx.fillStyle = i % 2 ? '#ffc6da' : '#ffe1ec'; ctx.fill(); } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
      for (let a = 0; a < 5; a++) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + cos(a * 1.257 + i) * 9 * deep, y + sin(a * 1.257 + i) * 9 * deep); ctx.stroke(); }
    }
  }
}

// ---------- what each season brings to the garden ----------

const at = { x: 26, y: 742 };
export const SEASON_ART = {
  snowman: {
    ...at, hit: [-72, -196, 72, 12],
    back(ctx, s, t) {
      ctx.rotate(sin(t * 20) * 0.05 * s.wig);
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 36, -92); ctx.lineTo(k * 78, -118 - s.wig * 16); ctx.moveTo(k * 62, -108 - s.wig * 10); ctx.lineTo(k * 70, -132 - s.wig * 14); ctx.strokeStyle = '#9a6a48'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); }
      ell(ctx, 0, -40, 58, 48); ink(ctx, '#ffffff', '#8fa9c4', 3.5);
      ell(ctx, 0, -112, 42, 38); ink(ctx, '#ffffff', '#8fa9c4', 3.5);
      ctx.fillStyle = '#4b4463'; for (const y of [-28, -50]) { ell(ctx, 0, y, 5); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(0, -82, 38, 12, 0, 0, PI); ctx.strokeStyle = '#a83d52'; ctx.lineWidth = 19; ctx.stroke(); ctx.strokeStyle = '#ef6d7f'; ctx.lineWidth = 13; ctx.stroke();
      rr(ctx, 16, -80, 18, 40, 6); ink(ctx, '#ef6d7f', '#a83d52', 3);
      ctx.fillStyle = '#4b4463'; ell(ctx, -14, -120, 5, 6); ctx.fill(); ell(ctx, 14, -120, 5, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -108, 15, 0.35, PI - 0.35); ctx.strokeStyle = '#4b4463'; ctx.lineWidth = 3.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-3, -114); ctx.lineTo(28, -108); ctx.lineTo(-3, -104); ctx.closePath(); ink(ctx, '#ff9a45', '#b35f1f', 2.5);
      // The hat pops up when he is tapped
      ctx.translate(0, -sin(clamp(s.wig, 0, 1) * PI) * 34);
      rr(ctx, -27, -190, 54, 44, 8); ink(ctx, '#5d5579', '#3a3352', 3.5);
      rr(ctx, -44, -152, 88, 12, 6); ink(ctx, '#5d5579', '#3a3352', 3.5);
      ctx.fillStyle = '#ffd65c'; ctx.fillRect(-27, -162, 54, 9);
    },
  },

  leaves: {
    ...at, hit: [-135, -86, 135, 14],
    back(ctx) { ell(ctx, 0, -30, 118, 44); ink(ctx, '#d9824a', '#a65f2b', 3.5); },
    front(ctx, s, t) {
      const k = 1 + sin(t * 26) * 0.04 * s.wig;
      ctx.scale(1, k);
      ctx.beginPath(); ctx.moveTo(-134, 6); ctx.bezierCurveTo(-120, -40, -70, -40, -40, -56); ctx.bezierCurveTo(0, -78, 40, -48, 70, -44); ctx.bezierCurveTo(112, -36, 126, -20, 134, 6); ctx.quadraticCurveTo(0, 24, -134, 6); ctx.closePath();
      ink(ctx, '#eba04f', '#a65f2b', 3.5);
      for (let i = 0; i < 26; i++) { const u = (i * 0.618) % 1; const q = ((i * 0.41) % 1); fallenLeaf(ctx, (u - 0.5) * 226, 4 - q * 56 * (1 - abs(u - 0.5) * 1.5), i, 1.25, i * 1.9); }
    },
  },

  puddle: {
    ...at, y: 726, flat: true, hit: [-140, -44, 140, 34],
    back(ctx, s, t) {
      ell(ctx, 0, -4, 134, 34); ink(ctx, '#7fc4ea', '#5d9fc6', 3);
      ell(ctx, -78, 14, 48, 16); ink(ctx, '#7fc4ea');
      ell(ctx, -14, -10, 92, 16); ink(ctx, '#a9ddf6');
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3;
      for (const [x, o] of [[-50, 0], [48, 1.4], [4, 2.7]]) { const r = (t * 16 + o * 14) % 40; ctx.globalAlpha = clamp(1 - r / 40, 0, 1); ell(ctx, x, -4, r, r * 0.26); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
  },

  sprinkler: {
    ...at, hit: [-95, -150, 95, 12],
    back(ctx, s, t) {
      const a = sin(t * 2) * 0.5;
      ctx.strokeStyle = 'rgba(150,215,250,0.9)'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.setLineDash([13, 15]); ctx.lineDashOffset = -t * 130;
      const high = 1 + s.wig * 0.5;
      for (const d of [-0.75, -0.35, 0, 0.35, 0.75]) { const x = (d + a * 0.6) * 170; ctx.beginPath(); ctx.moveTo(0, -46); ctx.quadraticCurveTo(x * 0.6, -190 * high, x, -20); ctx.stroke(); }
      ctx.setLineDash([]);
      rr(ctx, -34, -14, 68, 18, 8); ink(ctx, '#ffb547', L, 3.5);
      rr(ctx, -9, -48, 18, 40, 6); ink(ctx, '#8ddb86', L, 3.5);
      ctx.save(); ctx.translate(0, -48); ctx.rotate(a * 0.5); rr(ctx, -24, -9, 48, 15, 7); ink(ctx, '#ff8fb0', L, 3.5); ctx.restore();
    },
  },
};

// Snow in the room's window.
export function drawWindowSnow(ctx, W, H, t) {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < 18; i++) { const y = ((i * 0.618) % 1) * H + t * (22 + (i % 4) * 5); ell(ctx, ((i * 0.377) % 1 - 0.5) * W + sin(t + i) * 9, (y % H) - H / 2, 3 + (i % 3)); ctx.fill(); }
}
