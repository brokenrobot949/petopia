// The room and everything in it. Each thing is drawn with its origin on the floor where it stands.
// `back` is drawn behind a pet using it, `front` in front, so pets can climb inside boxes and beds.
// s.wig is 1 right after a tap and fades to 0; it makes things wobble.
import { shade, ell, rr, ink, star, heart } from './draw.js';
import { GARDEN, apple } from './garden.js';
import { PLACE_THINGS } from './places.js';
import { TABLE } from './vet.js';
import { BOARD } from './board.js';
import { SEASON_ART, drawWindowSnow, lookOf } from './outside.js';

const L = '#7a5568';
const { sin, cos, PI } = Math;
export const HORIZON = 500;
export const LIGHT_SETS = [
  ['#ffd65c', '#fff0b0'], ['#ff8fb0', '#8fd3ff', '#ffd65c', '#9be08a'], ['#c79bff', '#ff9ed2'], ['#8fe3ff', '#b7ffd8'],
];
export const PIANO_KEYS = 8;

// ---------- room ----------

export function paw(ctx, x, y, s, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ell(ctx, 0, 14, 25, 20); ctx.fill();
  for (const [dx, dy, r] of [[-31, -8, -0.4], [-12, -26, -0.12], [12, -26, 0.12], [31, -8, 0.4]]) { ell(ctx, dx, dy, 10, 14, r); ctx.fill(); }
  ctx.restore();
}

function frame(ctx, x, y, w, h, bg, art) {
  ctx.save();
  ctx.translate(x, y);
  rr(ctx, -w / 2 - 9, -h / 2 - 9, w + 18, h + 18, 14); ink(ctx, '#f2b65f', '#b67a3a', 2.5);
  rr(ctx, -w / 2, -h / 2, w, h, 8); ink(ctx, bg);
  art();
  ctx.restore();
}

export function drawRoomBase(ctx, v) {
  const { x0, y0, w, h, k = 1, door } = v;
  const g = ctx.createLinearGradient(0, y0, 0, HORIZON);
  g.addColorStop(0, '#b4ddd6');
  g.addColorStop(1, '#d6efe6');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, HORIZON - y0);
  // Paw print wallpaper
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (let row = 0, y = HORIZON - 70; y > y0 - 60; y -= 92, row++) {
    for (let x = Math.floor(x0 / 130) * 130 + (row % 2 ? 65 : 0); x < x0 + w + 60; x += 130) paw(ctx, x, y, 0.3, row % 2 ? 0.3 : -0.3);
  }
  // Floor
  const f = ctx.createLinearGradient(0, HORIZON, 0, y0 + h);
  f.addColorStop(0, '#e9bd96');
  f.addColorStop(1, '#f6d6b4');
  ctx.fillStyle = f;
  ctx.fillRect(x0, HORIZON, w, y0 + h - HORIZON);
  ctx.strokeStyle = 'rgba(160,100,70,0.22)';
  ctx.lineWidth = 3;
  for (let i = -14; i <= 14; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 92, HORIZON);
    ctx.lineTo(i * 168, HORIZON + 480);
    ctx.stroke();
  }
  for (const [x, y, len] of [[-420, 560, 70], [230, 590, 80], [-120, 800, 120], [420, 830, 130], [-560, 780, 110], [60, 530, 60]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y);
    ctx.stroke();
  }
  // Skirting board
  ctx.fillStyle = '#fffaf1';
  ctx.fillRect(x0, HORIZON - 26, w, 30);
  ctx.fillStyle = 'rgba(122,85,104,0.22)';
  ctx.fillRect(x0, HORIZON + 4, w, 7);
  ctx.fillRect(x0, HORIZON - 28, w, 3);

  // Pictures on the wall. The garden door takes the place of the first one.
  if (!door) frame(ctx, 235 * k, 250, 112, 92, '#ffd9e2', () => { ctx.fillStyle = '#ef7d95'; heart(ctx, 0, -2, 26); ctx.fill(); });
  frame(ctx, 400 * k, 205, 92, 112, '#fff3c9', () => { ctx.fillStyle = '#b58a5a'; paw(ctx, 0, 4, 0.62, 0); });
}

const mix = (a, b, k) => {
  const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
};

function drawWindow(ctx, s, t, night, v) {
  const look = lookOf(v);
  const W = 250, H = 246;
  ctx.save();
  ctx.translate(0, -H / 2);
  rr(ctx, -W / 2 - 15, -H / 2 - 15, W + 30, H + 30, 22); ink(ctx, '#fffaf1', L, 3.5);
  rr(ctx, -W / 2, -H / 2, W, H, 12);
  ctx.save();
  ctx.clip();
  const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
  g.addColorStop(0, mix('#7cc8f5', '#232a63', night));
  g.addColorStop(1, mix('#d9f3ff', '#5a5aa5', night));
  ctx.fillStyle = g;
  ctx.fillRect(-W / 2, -H / 2, W, H);
  // Sun slides down, moon slides up
  ell(ctx, 66, -62 + night * 260, 30); ink(ctx, '#ffe27a');
  ctx.globalAlpha = night;
  ell(ctx, 60, -50 + (1 - night) * 120, 28); ink(ctx, '#fff6d2');
  ell(ctx, 48, -56 + (1 - night) * 120, 24); ink(ctx, mix('#7cc8f5', '#2c3270', night));
  ctx.fillStyle = '#fff';
  for (const [x, y, r] of [[-90, -90, 5], [-40, -60, 4], [-5, -96, 5], [-78, -20, 4], [100, -100, 4]]) {
    star(ctx, x, y, r * (1 + 0.3 * sin(t * 2 + x)), 0, 0.4); ctx.fill();
  }
  ctx.globalAlpha = 1 - night * 0.8;
  ctx.fillStyle = '#fff';
  for (const [o, y, k] of [[0, -78, 1], [170, -30, 0.75]]) {
    const x = ((t * 7 + o) % 340) - 170;
    ell(ctx, x, y, 34 * k, 15 * k); ctx.fill();
    ell(ctx, x - 12 * k, y - 11 * k, 17 * k, 15 * k); ctx.fill();
    ell(ctx, x + 12 * k, y - 8 * k, 15 * k, 13 * k); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = mix(look.grass[0], '#39527a', night);
  ell(ctx, -70, 128, 130, 70); ctx.fill();
  ctx.fillStyle = mix(look.edge, '#2d436b', night);
  ell(ctx, 90, 140, 130, 70); ctx.fill();
  ctx.fillStyle = mix('#b07a52', '#3c3558', night);
  ctx.fillRect(-82, 30, 14, 44);
  ctx.fillStyle = mix(look.tree[0], '#2b3f63', night);
  ell(ctx, -75, 14, 36, 34); ctx.fill();
  if (v?.season === 'winter') drawWindowSnow(ctx, W, H, t);
  ctx.restore();
  ctx.strokeStyle = '#fffaf1';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(0, -H / 2); ctx.lineTo(0, H / 2);
  ctx.moveTo(-W / 2, -8); ctx.lineTo(W / 2, -8);
  ctx.stroke();
  // Sill and curtains
  rr(ctx, -W / 2 - 34, H / 2 + 8, W + 68, 22, 10); ink(ctx, '#fffaf1', L, 3.5);
  for (const k of [-1, 1]) {
    ctx.save();
    ctx.scale(k, 1);
    const sway = sin(t * 1.2) * 3 + s.wig * sin(t * 18) * 8;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 44, -H / 2 - 24);
    ctx.bezierCurveTo(W / 2 - 20, -20, W / 2 + 2 + sway, 30, W / 2 + 14 + sway, H / 2 - 12);
    ctx.lineTo(W / 2 + 52 + sway, H / 2 - 12);
    ctx.lineTo(W / 2 + 46, -H / 2 - 24);
    ctx.closePath();
    ink(ctx, '#ff9fb2', L, 3.5);
    ctx.strokeStyle = 'rgba(200,80,110,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W / 2 + 8, -H / 2 - 10);
    ctx.quadraticCurveTo(W / 2 + 16, 10, W / 2 + 32 + sway, H / 2 - 22);
    ctx.stroke();
    ctx.restore();
  }
  rr(ctx, -W / 2 - 60, -H / 2 - 38, W + 120, 15, 8); ink(ctx, '#f2b65f', L, 3);
  ctx.restore();
}

export function drawBird(ctx, x, y, t, hop) {
  ctx.save();
  ctx.translate(x, y - Math.abs(sin(t * 6)) * hop * 9);
  ell(ctx, 0, -20, 23, 20); ink(ctx, '#5fb4ee', L, 3);
  ell(ctx, 5, -13, 14, 12); ink(ctx, '#fff1dc');
  ell(ctx, -12, -20, 11, 8, 0.5 + sin(t * 9) * 0.15 * hop); ink(ctx, '#3f93d2');
  ctx.beginPath(); ctx.moveTo(20, -26); ctx.lineTo(35, -21); ctx.lineTo(20, -17); ctx.closePath(); ink(ctx, '#ffb347', L, 2);
  ell(ctx, 11, -27, 4); ink(ctx, '#33242f');
  ell(ctx, 12.4, -28.4, 1.5); ink(ctx, '#fff');
  ctx.restore();
}

export function drawButterfly(ctx, x, y, t, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sin(t * 2) * 0.25);
  const f = 0.35 + Math.abs(sin(t * 13)) * 0.65;
  for (const k of [-1, 1]) {
    ell(ctx, k * 15 * f, -8, 15 * f, 16, k * 0.4); ink(ctx, color, L, 2.5);
    ell(ctx, k * 11 * f, 11, 10 * f, 11, k * -0.3); ink(ctx, shade(color, 0.35), L, 2.5);
  }
  rr(ctx, -3, -14, 6, 30, 3); ink(ctx, '#5a4150');
  ctx.restore();
}

// ---------- things pets can use ----------
// hit: [left, top, right, bottom] around the origin, used for taps and shop pictures.

export const THINGS = {
  window: { x: -190, y: 392, wall: true, hit: [-165, -290, 165, 15], back: drawWindow },

  rug: {
    x: 0, y: 682, flat: true, hit: [-235, -70, 235, 70],
    back(ctx) {
      ell(ctx, 0, 4, 240, 76); ink(ctx, '#e8798f', '#a84e68', 3);
      ell(ctx, 0, 2, 208, 62); ink(ctx, '#fff3e0');
      ell(ctx, 0, 1, 176, 50); ink(ctx, '#ffb3bf');
      ell(ctx, 0, 0, 120, 32); ink(ctx, '#fff3e0');
    },
  },

  lamp: {
    x: -522, y: 566, hit: [-58, -350, 58, 12],
    back(ctx, s) {
      ctx.rotate(sin(s.wig * 14) * 0.03 * s.wig);
      ell(ctx, 0, 0, 42, 13); ink(ctx, '#d99a55', L, 3.5);
      rr(ctx, -6, -262, 12, 262, 6); ink(ctx, '#e8b06c', L, 3.5);
      ctx.beginPath();
      ctx.moveTo(-32, -340); ctx.lineTo(32, -340);
      ctx.quadraticCurveTo(46, -300, 58, -250);
      ctx.quadraticCurveTo(0, -232, -58, -250);
      ctx.quadraticCurveTo(-46, -300, -32, -340);
      ctx.closePath();
      ink(ctx, s.on ? '#ffe9a3' : '#f6cf86', L, 3.5);
      ctx.strokeStyle = 'rgba(190,120,60,0.35)';
      ctx.lineWidth = 3;
      for (const x of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(x, -336); ctx.lineTo(x * 1.8, -246); ctx.stroke(); }
    },
  },

  plant: {
    x: 528, y: 602, hit: [-85, -235, 85, 12],
    back(ctx, s, t) {
      const sway = sin(t * 1.4) * 0.03 + sin(t * 22) * 0.14 * s.wig;
      for (const [a, len, c] of [[-0.95, 120, '#5aa867'], [0.95, 120, '#5aa867'], [-0.5, 158, '#6cbf75'], [0.5, 158, '#6cbf75'], [0, 172, '#82d08a']]) {
        ctx.save();
        ctx.translate(0, -78);
        ctx.rotate(a + sway * (1 + Math.abs(a)));
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(-42, -len * 0.4, -24, -len * 0.85, 0, -len);
        ctx.bezierCurveTo(24, -len * 0.85, 42, -len * 0.4, 0, 10);
        ink(ctx, c, '#3b7350', 3);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len * 0.8);
        ctx.strokeStyle = 'rgba(40,100,60,0.35)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.moveTo(-54, -82); ctx.lineTo(54, -82); ctx.lineTo(40, 0); ctx.quadraticCurveTo(0, 9, -40, 0); ctx.closePath();
      ink(ctx, '#8fb8ff', L, 3.5);
      rr(ctx, -62, -96, 124, 24, 10); ink(ctx, '#a9caff', L, 3.5);
      ctx.fillStyle = '#4a3a4c';
      ell(ctx, -15, -44, 4.5, 6); ctx.fill(); ell(ctx, 15, -44, 4.5, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -40, 8, 0.2, PI - 0.2); ctx.strokeStyle = '#4a3a4c'; ctx.lineWidth = 3; ctx.stroke();
    },
  },

  water: {
    x: -532, y: 692, hit: [-58, -55, 58, 18],
    back(ctx, s, t) {
      ctx.beginPath(); ctx.moveTo(-46, -36); ctx.lineTo(46, -36); ctx.lineTo(58, 2); ctx.quadraticCurveTo(0, 17, -58, 2); ctx.closePath();
      ink(ctx, '#ff9d7a', L, 3.5);
      ell(ctx, 0, -36, 47, 13); ink(ctx, '#ffc2a6', L, 3.5);
      ell(ctx, 0, -35, 38, 9); ink(ctx, '#7fd0f5');
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.5;
      const r = 8 + ((t * 14) % 24) * (s.busy ? 1 : 0.5);
      ell(ctx, 4, -35, r, r * 0.24); ctx.stroke();
      ctx.fillStyle = '#fff'; paw(ctx, 0, -10, 0.24, 0);
    },
  },

  bed: {
    x: -352, y: 618, hit: [-140, -95, 140, 25], seat: 16,
    back(ctx) {
      ell(ctx, 0, -30, 138, 52); ink(ctx, '#8d7ad6', L, 3.5);
      ell(ctx, 0, -24, 106, 34); ink(ctx, '#f7efff');
    },
    front(ctx) {
      ctx.beginPath();
      ctx.moveTo(-138, -30);
      ctx.bezierCurveTo(-134, 44, 134, 44, 138, -30);
      ctx.bezierCurveTo(112, 8, -112, 8, -138, -30);
      ctx.closePath();
      ink(ctx, '#a594ea', L, 3.5);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (const [x, y] of [[-84, 2], [-42, 13], [0, 16], [42, 13], [84, 2]]) { star(ctx, x, y, 8, 0, 0.5); ctx.fill(); }
    },
  },

  box: {
    x: 470, y: 742, hit: [-128, -130, 128, 12],
    back(ctx, s) {
      ctx.rotate(sin(s.wig * 20) * 0.04 * s.wig);
      ctx.beginPath(); ctx.moveTo(-92, -98); ctx.lineTo(-64, -128); ctx.lineTo(64, -128); ctx.lineTo(92, -98); ctx.closePath();
      ink(ctx, '#a97446', L, 3.5);
    },
    front(ctx, s) {
      ctx.rotate(sin(s.wig * 20) * 0.04 * s.wig);
      rr(ctx, -94, -98, 188, 100, 6); ink(ctx, '#dca56c', L, 3.5);
      ctx.beginPath(); ctx.moveTo(-94, -98); ctx.lineTo(-128, -66); ctx.lineTo(-96, -58); ctx.closePath(); ink(ctx, '#e8b983', L, 3.5);
      ctx.beginPath(); ctx.moveTo(94, -98); ctx.lineTo(128, -66); ctx.lineTo(96, -58); ctx.closePath(); ink(ctx, '#e8b983', L, 3.5);
      ctx.fillStyle = 'rgba(255,246,214,0.75)'; ctx.fillRect(-14, -98, 28, 100);
      ctx.fillStyle = '#b67a45'; heart(ctx, 52, -42, 15); ctx.fill();
    },
  },

  fish: {
    x: 56, y: 556, hit: [-76, -258, 76, 10],
    back(ctx, s, t) {
      for (const x of [-46, 46]) { rr(ctx, x - 7, -96, 14, 96, 6); ink(ctx, '#e8b06c', L, 3.5); }
      rr(ctx, -72, -114, 144, 24, 11); ink(ctx, '#f6c98b', L, 3.5);
      const cy = -176;
      ell(ctx, 0, cy, 64, 60); ink(ctx, 'rgba(206,240,255,0.92)', L, 3.5);
      ctx.save();
      ell(ctx, 0, cy, 61, 57); ctx.clip();
      ctx.fillStyle = '#7fd0f5'; ctx.fillRect(-70, cy - 24, 140, 100);
      ctx.fillStyle = '#ffe0a8'; ell(ctx, 0, cy + 62, 66, 22); ctx.fill();
      ctx.strokeStyle = '#5fbd78'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (const x of [-34, -24]) { ctx.beginPath(); ctx.moveTo(x, cy + 46); ctx.quadraticCurveTo(x + sin(t * 2 + x) * 10, cy + 20, x + 4, cy + 4); ctx.stroke(); }
      const p = t * 0.9;
      const dir = cos(p) > 0 ? 1 : -1;
      ctx.save();
      ctx.translate(sin(p) * 28, cy + 12 + sin(t * 1.7) * 9 - s.wig * 16 * Math.abs(sin(s.wig * 9)));
      ctx.scale(dir, 1);
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-30, -11 + sin(t * 12) * 3); ctx.lineTo(-30, 11 - sin(t * 12) * 3); ctx.closePath(); ink(ctx, '#ff8a4c');
      ell(ctx, 0, 0, 19, 13); ink(ctx, '#ff9f5c');
      ell(ctx, -2, 0, 3.5, 12); ink(ctx, '#fff3e0');
      ell(ctx, 9, -3, 3.2); ink(ctx, '#33242f');
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 3; i++) { const b = (t * 0.5 + i / 3) % 1; ell(ctx, 22 + sin(b * 9 + i) * 5, cy + 36 - b * 56, 3 + i); ctx.fill(); }
      ctx.restore();
      ell(ctx, 0, cy - 54, 40, 9); ctx.strokeStyle = L; ctx.lineWidth = 4; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, cy, 48, PI * 1.08, PI * 1.35); ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 6; ctx.stroke();
    },
  },

  piano: {
    x: -394, y: 752, flat: true, hit: [-165, -42, 165, 30],
    back(ctx, s) {
      ctx.beginPath(); ctx.moveTo(-150, -42); ctx.lineTo(150, -42); ctx.lineTo(168, 28); ctx.lineTo(-168, 28); ctx.closePath();
      ink(ctx, '#ff7f9a', L, 3.5);
      const colors = ['#ff9f9f', '#ffc48a', '#ffe58a', '#b9e89a', '#93e0d0', '#9ccfff', '#bdb0ff', '#f2b0e6'];
      for (let i = 0; i < PIANO_KEYS; i++) {
        const a = -142 + i * 35.5;
        const b = -154 + i * 38.5;
        const lit = s.keys && s.keys[i] > 0;
        ctx.beginPath(); ctx.moveTo(a, -33); ctx.lineTo(a + 34, -33); ctx.lineTo(b + 37, 20); ctx.lineTo(b, 20); ctx.closePath();
        ctx.fillStyle = lit ? colors[i] : '#fffdf6'; ctx.fill();
        ctx.strokeStyle = 'rgba(122,85,104,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    },
  },

  trampoline: {
    x: 212, y: 622, hit: [-122, -98, 122, 20], seat: 62,
    back(ctx, s) {
      const dip = s.dip || 0;
      for (const [x, y] of [[-84, 2], [84, 2], [-46, 12], [46, 12]]) { rr(ctx, x - 6, -56, 12, 58 + y, 5); ink(ctx, '#b9c3d6', L, 3); }
      ell(ctx, 0, -60, 120, 34); ink(ctx, '#4fb7d8', L, 3.5);
      ell(ctx, 0, -60, 96, 25); ink(ctx, '#4b4463');
      ell(ctx, 0, -58 + dip * 10, 76, 18 - dip * 3); ink(ctx, '#5d5579');
      ctx.fillStyle = 'rgba(255,214,92,0.9)'; star(ctx, 0, -58 + dip * 12, 17, 0.2, 0.5); ctx.fill();
    },
  },

  tower: {
    x: 396, y: 590, hit: [-105, -245, 105, 12],
    back(ctx) {
      rr(ctx, -96, -16, 192, 24, 10); ink(ctx, '#f6a8c0', L, 3.5);
      rr(ctx, 12, -204, 40, 190, 8); ink(ctx, '#e6c79a', L, 3.5);
      ctx.strokeStyle = 'rgba(160,110,60,0.45)'; ctx.lineWidth = 4;
      for (let y = -192; y < -22; y += 14) { ctx.beginPath(); ctx.moveTo(13, y + 5); ctx.lineTo(51, y); ctx.stroke(); }
      rr(ctx, -74, -96, 30, 82, 8); ink(ctx, '#e6c79a', L, 3.5);
      ctx.strokeStyle = 'rgba(160,110,60,0.45)'; ctx.lineWidth = 4;
      for (let y = -84; y < -22; y += 14) { ctx.beginPath(); ctx.moveTo(-73, y + 5); ctx.lineTo(-45, y); ctx.stroke(); }
      rr(ctx, -102, -112, 92, 22, 11); ink(ctx, '#ffc3d4', L, 3.5);
      rr(ctx, -64, -224, 168, 26, 13); ink(ctx, '#ffc3d4', L, 3.5);
      ctx.beginPath(); ctx.moveTo(-40, -198); ctx.lineTo(-40, -160); ctx.strokeStyle = L; ctx.lineWidth = 3; ctx.stroke();
      ell(ctx, -40, -150, 12); ink(ctx, '#ffd65c', L, 3);
    },
  },

  lights: {
    x: 0, y: 66, wall: true, hit: [-330, -52, 330, 70], picture: [-125, -70, 125, 80],
    back(ctx, s, t, night, view) {
      const half = view ? view.w / 2 + 40 : 105;
      const set = LIGHT_SETS[(s.set || 0) % LIGHT_SETS.length];
      const n = Math.max(4, Math.round((half * 2) / 78));
      const at = (i) => { const u = i / n; return [-half + u * half * 2, -28 + Math.abs(sin(u * PI * (view ? 4 : 1))) * 44]; };
      ctx.beginPath();
      for (let i = 0; i <= n * 3; i++) { const [x, y] = at(i / 3); ctx[i ? 'lineTo' : 'moveTo'](x, y); }
      ctx.strokeStyle = '#6f8f86'; ctx.lineWidth = 4; ctx.stroke();
      for (let i = 0; i <= n; i++) {
        const [x, y] = at(i);
        const c = set[i % set.length];
        const tw = 0.65 + 0.35 * sin(t * 3 + i * 1.7);
        ctx.globalAlpha = (0.25 + night * 0.4) * tw;
        ell(ctx, x, y + 15, 27); ink(ctx, c);
        ctx.globalAlpha = 1;
        ell(ctx, x, y + 15, 10, 13); ink(ctx, shade(c, 0.25), 'rgba(122,85,104,0.6)', 2);
      }
    },
  },

  // Appears only for bath time.
  tub: {
    x: 0, y: 716, hit: [-200, -140, 200, 20], seat: 26,
    back(ctx) {
      ell(ctx, 0, -116, 196, 42); ink(ctx, '#e7f4fb', L, 4);
      ell(ctx, 0, -110, 174, 32); ink(ctx, '#8ed6f7');
    },
    front(ctx, s, t) {
      ctx.beginPath();
      ctx.moveTo(-196, -116);
      ctx.bezierCurveTo(-190, 12, -130, 14, 0, 14);
      ctx.bezierCurveTo(130, 14, 190, 12, 196, -116);
      ctx.bezierCurveTo(150, -66, -150, -66, -196, -116);
      ctx.closePath();
      ink(ctx, '#ffffff', L, 4);
      ctx.fillStyle = '#ffb3c4';
      for (const [x, y] of [[-112, -44], [0, -30], [112, -44]]) { heart(ctx, x, y, 15); ctx.fill(); }
      for (let i = 0; i < 13; i++) {
        const u = (i / 12) * 2 - 1;
        ell(ctx, u * 168, -78 - u * u * 24 + sin(t * 2 + i) * 2, 17 + (i % 3) * 5);
        ink(ctx, 'rgba(255,255,255,0.96)', 'rgba(150,200,230,0.7)', 2);
      }
    },
  },

  table: TABLE, // only for check-ups
  board: BOARD, // only for learning moments

  ...GARDEN,
  ...PLACE_THINGS,
  ...SEASON_ART,
};

// ---------- small objects ----------

export function drawBall(ctx, r, spin = 0) {
  ctx.save();
  ctx.rotate(spin);
  ell(ctx, 0, 0, r); ink(ctx, '#ff6f7d', L, 3.5);
  ctx.save();
  ell(ctx, 0, 0, r); ctx.clip();
  ctx.fillStyle = '#ffe07a'; ctx.fillRect(-r, -r * 0.28, r * 2, r * 0.56);
  ctx.fillStyle = '#fff'; star(ctx, 0, 0, r * 0.5, 0, 0.5); ctx.fill();
  ctx.restore();
  ctx.restore();
  ell(ctx, -r * 0.4, -r * 0.45, r * 0.2, r * 0.13, -0.6); ink(ctx, 'rgba(255,255,255,0.75)');
}

export function drawSponge(ctx) {
  rr(ctx, -44, -28, 88, 56, 18); ink(ctx, '#ffd65c', '#b5842a', 3.5);
  ctx.fillStyle = 'rgba(200,140,40,0.45)';
  for (const [x, y, r] of [[-22, -8, 6], [2, 8, 7], [22, -10, 5], [-6, -15, 4], [26, 10, 5], [-28, 13, 4]]) { ell(ctx, x, y, r); ctx.fill(); }
}

export function drawSoap(ctx, r, t) {
  ell(ctx, 0, 0, r); ctx.fillStyle = 'rgba(190,230,255,0.28)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.74, PI * 1.1 + sin(t) * 0.1, PI * 1.5); ctx.lineWidth = r * 0.14; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0.3, 1); ctx.strokeStyle = 'rgba(255,170,210,0.8)'; ctx.lineWidth = r * 0.09; ctx.stroke();
}

// Foods are about 80 units across, centered.
export const FOOD_ART = {
  apple(ctx) { apple(ctx); },
  biscuit(ctx) {
    ctx.rotate(-0.4);
    const bone = (grow) => {
      rr(ctx, -28, -10 - grow, 56, 20 + grow * 2, 4); ctx.fill();
      for (const x of [-28, 28]) for (const y of [-10, 10]) { ell(ctx, x, y, 14 + grow); ctx.fill(); }
    };
    ctx.fillStyle = '#93602f'; bone(3.5);
    ctx.fillStyle = '#f0c078'; bone(0);
    ctx.fillStyle = 'rgba(147,96,47,0.5)';
    for (const x of [-14, 0, 14]) { ell(ctx, x, 0, 3.2); ctx.fill(); }
  },
  fishy(ctx) {
    ctx.rotate(-0.25);
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-42, -19); ctx.lineTo(-37, 0); ctx.lineTo(-42, 19); ctx.closePath(); ink(ctx, '#5fa9dd', '#3a6284', 3.5);
    ell(ctx, 6, 0, 32, 20); ink(ctx, '#86c8f0', '#3a6284', 3.5);
    ell(ctx, 10, 9, 22, 9); ink(ctx, '#d7effc');
    ell(ctx, 23, -5, 4); ink(ctx, '#33242f');
    ctx.strokeStyle = '#3a6284'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 12, -0.9, 0.9); ctx.stroke();
  },
  carrot(ctx) {
    ctx.rotate(0.6);
    for (const a of [-0.45, 0, 0.45]) { ctx.save(); ctx.translate(0, -24); ctx.rotate(a); ell(ctx, 0, -13, 6, 16); ink(ctx, '#72c069', '#3e7a44', 3); ctx.restore(); }
    ctx.beginPath(); ctx.moveTo(-17, -22); ctx.quadraticCurveTo(0, -32, 17, -22); ctx.quadraticCurveTo(14, 12, 0, 42); ctx.quadraticCurveTo(-14, 12, -17, -22); ctx.closePath();
    ink(ctx, '#ff9a45', '#a9561c', 3.5);
    ctx.strokeStyle = 'rgba(169,86,28,0.6)'; ctx.lineWidth = 3;
    for (const [x, y] of [[-12, -8], [2, 4], [-7, 16]]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 9, y); ctx.stroke(); }
  },
  berry(ctx) {
    ctx.beginPath(); ctx.moveTo(0, 36); ctx.bezierCurveTo(-44, 8, -38, -26, 0, -20); ctx.bezierCurveTo(38, -26, 44, 8, 0, 36); ctx.closePath(); ink(ctx, '#f4546a', '#97283f', 3.5);
    ctx.fillStyle = '#ffe28a';
    for (const [x, y] of [[-16, -4], [0, 4], [16, -4], [-8, 16], [9, 17]]) { ell(ctx, x, y, 2.4, 3.6); ctx.fill(); }
    for (const a of [-1.1, -0.4, 0.4, 1.1]) { ctx.save(); ctx.translate(0, -21); ctx.rotate(a); ell(ctx, 0, -9, 6, 12); ink(ctx, '#72c069', '#3e7a44', 2.5); ctx.restore(); }
  },
  cheese(ctx) {
    ctx.beginPath(); ctx.moveTo(-38, 4); ctx.lineTo(22, -27); ctx.quadraticCurveTo(38, -16, 38, 4); ctx.closePath(); ink(ctx, '#ffe9a0', '#a87a24', 3.5);
    rr(ctx, -38, 4, 76, 25, 4); ink(ctx, '#ffd04f', '#a87a24', 3.5);
    ctx.fillStyle = '#eeb02e';
    for (const [x, y, r] of [[-20, 17, 6], [6, 14, 4.5], [24, 19, 5.5]]) { ell(ctx, x, y, r); ctx.fill(); }
  },
  sausage(ctx) {
    ctx.rotate(-0.45);
    const link = () => { ctx.beginPath(); ctx.moveTo(-27, 5); ctx.quadraticCurveTo(0, 17, 27, 5); };
    ctx.strokeStyle = '#7d3322'; ctx.lineWidth = 33; link(); ctx.stroke();
    ctx.lineWidth = 6; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 40, 1); ctx.lineTo(s * 48, -4); ctx.stroke(); }
    ctx.strokeStyle = '#d9694a'; ctx.lineWidth = 26; link(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-24, -2); ctx.quadraticCurveTo(-6, 6, 8, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(125,51,34,0.7)'; ctx.lineWidth = 4; for (const x of [-15, 2, 19]) { ctx.beginPath(); ctx.moveTo(x - 4, 16); ctx.lineTo(x + 5, 5); ctx.stroke(); }
  },
  egg(ctx) { // boiled, cut in half
    ctx.rotate(0.35);
    const half = (k) => { ctx.beginPath(); ctx.moveTo(0, -38 * k); ctx.bezierCurveTo(24 * k, -36 * k, 34 * k, -2, 30 * k, 14 * k); ctx.bezierCurveTo(26 * k, 40 * k, -26 * k, 40 * k, -30 * k, 14 * k); ctx.bezierCurveTo(-34 * k, -2, -24 * k, -36 * k, 0, -38 * k); ctx.closePath(); };
    half(1); ink(ctx, '#f0e0cb', '#8d6d52', 3.5);
    half(0.87); ink(ctx, '#ffffff');
    ell(ctx, 0, 9, 16, 16); ink(ctx, '#ffc23d', '#efa52b', 1.5);
    ell(ctx, -6, 3, 5, 4, -0.6); ink(ctx, 'rgba(255,255,255,0.8)');
  },
  milk(ctx) {
    ctx.beginPath(); ctx.moveTo(4, -22); ctx.lineTo(17, -44); ctx.lineTo(28, -40); ctx.strokeStyle = '#b8455c'; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.stroke(); ctx.strokeStyle = '#ff8fa3'; ctx.lineWidth = 5; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, -26); ctx.lineTo(20, 38); ctx.lineTo(-20, 38); ctx.closePath(); ink(ctx, '#e4f3fc', '#54779a', 3.5);
    ctx.beginPath(); ctx.moveTo(-23, -12); ctx.quadraticCurveTo(-11, -18, 0, -12); ctx.quadraticCurveTo(11, -6, 23, -12); ctx.lineTo(19, 35); ctx.lineTo(-19, 35); ctx.closePath(); ink(ctx, '#ffffff');
    ctx.fillStyle = '#8ec9ef'; heart(ctx, 0, 13, 9); ctx.fill();
  },
  shrimp(ctx) {
    ctx.rotate(-0.2);
    ctx.strokeStyle = '#a8432f'; ctx.lineWidth = 3; for (const y of [-32, -20]) { ctx.beginPath(); ctx.moveTo(-14, -20); ctx.quadraticCurveTo(-30, y - 10, -42, y); ctx.stroke(); }
    for (const a of [-0.55, 0, 0.55]) { ctx.save(); ctx.translate(-8, 28); ctx.rotate(1.75 + a); ell(ctx, 0, 14, 6, 13); ink(ctx, '#ff7f5f', '#a8432f', 3); ctx.restore(); }
    const back = () => { ctx.beginPath(); ctx.arc(0, 2, 23, -2.35, 1.75); };
    back(); ctx.strokeStyle = '#a8432f'; ctx.lineWidth = 30; ctx.stroke();
    back(); ctx.strokeStyle = '#ffa98d'; ctx.lineWidth = 23; ctx.stroke();
    ctx.strokeStyle = '#f27a5c'; ctx.lineWidth = 4; for (const a of [-1.5, -0.8, -0.1, 0.6, 1.25]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 14, 2 + Math.sin(a) * 14); ctx.lineTo(Math.cos(a) * 32, 2 + Math.sin(a) * 32); ctx.stroke(); }
    ell(ctx, -15, -19, 3.6); ink(ctx, '#33242f');
  },
  meatball(ctx) {
    const balls = [[-19, 10, 21], [20, 11, 20], [1, -17, 21]];
    for (const [x, y, r] of balls) {
      ell(ctx, x, y, r); ink(ctx, '#b06a45', '#63301f', 3.5);
      ctx.fillStyle = 'rgba(99,48,31,0.45)'; for (const [dx, dy] of [[-7, 6], [7, 2], [1, 12], [6, -9]]) { ell(ctx, x + dx, y + dy, 2.6); ctx.fill(); }
      ell(ctx, x - r * 0.35, y - r * 0.4, 6, 4, -0.6); ink(ctx, 'rgba(255,255,255,0.45)');
    }
  },
  lettuce(ctx) {
    const leaf = (r, bumps, fill, line, y) => { ctx.beginPath(); for (let i = 0; i <= bumps * 8; i++) { const a = (i / (bumps * 8)) * Math.PI * 2; const d = r + Math.sin(a * bumps) * r * 0.09; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, y + Math.sin(a) * d * 0.92); } ctx.closePath(); ink(ctx, fill, line, 3.5); };
    leaf(37, 9, '#79c463', '#3e7a44', 0);
    leaf(27, 8, '#a5de83', '#62a856', 4);
    leaf(16, 7, '#d3f2ae', '#8cc873', 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3.5; for (const a of [-2.6, -2, -1.2, -0.5]) { ctx.beginPath(); ctx.moveTo(Math.cos(a) * 22, 4 + Math.sin(a) * 20); ctx.lineTo(Math.cos(a) * 32, Math.sin(a) * 29); ctx.stroke(); }
  },
  blueberry(ctx) {
    for (const [a, x] of [[-0.9, -8], [0.7, 12]]) { ctx.save(); ctx.translate(x, -16); ctx.rotate(a); ell(ctx, 0, -15, 8, 17); ink(ctx, '#72c069', '#3e7a44', 3); ctx.restore(); }
    for (const [x, y, r] of [[-18, 13, 20], [20, 14, 19], [1, -9, 20]]) {
      ell(ctx, x, y, r); ink(ctx, '#5b78d6', '#2c3f86', 3.5);
      ctx.fillStyle = '#2f4391'; star(ctx, x + 2, y - 2, 8, 0.3, 0.5); ctx.fill();
      ell(ctx, x - r * 0.45, y - r * 0.4, 5, 3.6, -0.6); ink(ctx, 'rgba(255,255,255,0.65)');
    }
  },
  bamboo(ctx) {
    ctx.rotate(0.3);
    for (const [x, y, a] of [[9, -22, 0.9], [-9, 2, -0.95], [9, 20, 1.15]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-11, -16, 0, -36); ctx.quadraticCurveTo(11, -16, 0, 4); ctx.closePath(); ink(ctx, '#66bd5c', '#357040', 3); ctx.restore(); }
    for (const y of [-41, -14, 13]) { rr(ctx, -10, y, 20, 27, 6); ink(ctx, '#a9db74', '#4d8a45', 3.5); }
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4; for (const y of [-33, -6, 21]) { ctx.beginPath(); ctx.moveTo(-4, y); ctx.lineTo(-4, y + 10); ctx.stroke(); }
  },
  bun(ctx) { // a steamed bun, with a twist on top
    ctx.beginPath(); ctx.moveTo(-40, 14); ctx.bezierCurveTo(-42, -22, -14, -34, 0, -38); ctx.bezierCurveTo(14, -34, 42, -22, 40, 14); ctx.bezierCurveTo(38, 34, -38, 34, -40, 14); ctx.closePath(); ink(ctx, '#fff6e6', '#a07a5c', 3.5);
    ctx.strokeStyle = '#d9b999'; ctx.lineWidth = 4; for (const [x, bend] of [[-24, -15], [-10, -7], [10, 7], [24, 15]]) { ctx.beginPath(); ctx.moveTo(0, -30); ctx.quadraticCurveTo(bend, -20, x, -4); ctx.stroke(); }
    ell(ctx, 0, -33, 6, 5); ink(ctx, '#f0d3b3', '#a07a5c', 2);
    for (const x of [-20, 20]) { ell(ctx, x, 14, 7, 4.5); ink(ctx, 'rgba(255,150,150,0.45)'); }
  },
  melon(ctx) {
    ctx.rotate(-0.22);
    const slice = (r, fill, line) => { ctx.beginPath(); ctx.moveTo(-r, -14); ctx.arc(0, -14, r, Math.PI, 0, true); ctx.closePath(); ink(ctx, fill, line, 3.5); };
    slice(42, '#4fae5b', '#2c6b3a'); slice(36, '#e9f7cf'); slice(31, '#f9606e');
    ctx.fillStyle = '#4a2b33'; for (const [x, y] of [[-17, -5], [0, -4], [17, -5], [-9, 5], [9, 5]]) { ell(ctx, x, y, 2.6, 4); ctx.fill(); }
  },
  steak(ctx) {
    const cut = (k) => { ctx.beginPath(); ctx.moveTo(-36 * k, -4 * k); ctx.bezierCurveTo(-38 * k, -34 * k, 2 * k, -40 * k, 22 * k, -27 * k); ctx.bezierCurveTo(46 * k, -13 * k, 40 * k, 22 * k, 16 * k, 27 * k); ctx.bezierCurveTo(-4 * k, 31 * k, -6 * k, 16 * k, -18 * k, 18 * k); ctx.bezierCurveTo(-32 * k, 20 * k, -36 * k, 10 * k, -36 * k, -4 * k); ctx.closePath(); };
    cut(1.05); ink(ctx, '#ffe3cf', '#7d3b34', 3.5);
    cut(0.84); ink(ctx, '#c9574f');
    ctx.strokeStyle = '#8e3634'; ctx.lineWidth = 5; for (const x of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(x - 5, 8); ctx.lineTo(x + 7, -17); ctx.stroke(); }
    ell(ctx, 17, 12, 7, 6); ink(ctx, '#fff6ea', '#e9b9a4', 2);
  },
};

export function drawFood(ctx, id, size = 80) {
  ctx.save();
  ctx.scale(size / 80, size / 80);
  ctx.lineCap = 'round';
  FOOD_ART[id](ctx);
  ctx.restore();
}

// Fit a thing into a square picture of the given size, centered on 0,0.
export function drawThingPicture(ctx, id, size, t = 0) {
  ctx.save();
  if (id === 'ball') { drawBall(ctx, size * 0.34, sin(t) * 0.3); ctx.restore(); return; }
  const th = THINGS[id];
  const [x0, y0, x1, y1] = th.picture || th.hit;
  const k = (size * 0.9) / Math.max(x1 - x0, y1 - y0);
  ctx.scale(k, k);
  ctx.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  const s = { wig: 0, on: true };
  ctx.save(); th.back(ctx, s, t, 0, null); ctx.restore();
  if (th.front) { ctx.save(); th.front(ctx, s, t); ctx.restore(); }
  ctx.restore();
}
