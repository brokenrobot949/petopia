// The garden and everything in it. Same rules as things.js: each thing is drawn with its origin on the
// ground where it stands, `back` behind a pet using it and `front` in front.
import { TAU, lerp, clamp, ell, rr, ink, star, heart } from './draw.js';

const L = '#7a5568';
const { sin, cos, PI } = Math;
const GROUND = 500;

// Where a pet is on the slide, u from 0 (top) to 1 (bottom). Used for the drawing and the ride.
export const slidePath = (u) => ({ x: -28 + 172 * u, z: 16 + 172 * Math.pow(1 - u, 1.5) });
export const SWING = { top: 296, rope: 226 };

// ---------- the parts that never move ----------

export function drawGardenBase(ctx, v) {
  const { x0, y0, w, h, k = 1 } = v;
  const g = ctx.createLinearGradient(0, y0, 0, GROUND);
  g.addColorStop(0, '#86cdf5');
  g.addColorStop(1, '#e2f6ff');
  ctx.fillStyle = g;
  ctx.fillRect(x0, y0, w, GROUND - y0);
  for (const [x, y, rx, ry, c] of [[-430, 520, 420, 190, '#bfe6b4'], [330, 530, 520, 220, '#b2dfa6'], [-40, 540, 380, 150, '#a3d698']]) { ell(ctx, x * k, y, rx * k, ry); ctx.fillStyle = c; ctx.fill(); }
  // Round bushes, then the fence
  for (let i = 0, x = x0 - 20; x < x0 + w + 60; x += 92, i++) { ell(ctx, x, 440 + (i % 3) * 8, 66, 52); ctx.fillStyle = i % 2 ? '#86c97f' : '#7ac174'; ctx.fill(); }
  for (let x = Math.floor(x0 / 62) * 62; x < x0 + w; x += 62) {
    ctx.beginPath(); ctx.moveTo(x + 4, 506); ctx.lineTo(x + 4, 428); ctx.lineTo(x + 23, 410); ctx.lineTo(x + 42, 428); ctx.lineTo(x + 42, 506); ctx.closePath();
    ink(ctx, '#fffaf1', '#cdbfae', 2.5);
  }
  for (const y of [440, 478]) { rr(ctx, x0 - 10, y, w + 20, 13, 5); ink(ctx, '#fff4e2', '#cdbfae', 2); }
  // Grass
  const f = ctx.createLinearGradient(0, GROUND, 0, y0 + h);
  f.addColorStop(0, '#8fd07f');
  f.addColorStop(1, '#a9de90');
  ctx.fillStyle = f;
  ctx.fillRect(x0, GROUND, w, y0 + h - GROUND);
  ctx.fillStyle = '#7cc070';
  for (let x = x0; x < x0 + w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 503); ctx.lineTo(x + 7, 488); ctx.lineTo(x + 14, 503); ctx.fill(); }
  // Stepping stones from the door
  for (const [x, y, r] of [[-492, 562, 34], [-470, 606, 40], [-425, 652, 45], [-352, 694, 48]]) { ell(ctx, x * k, y, r, r * 0.36); ink(ctx, '#e9dfcf', '#c3b59e', 2.5); }
  // Tufts and daisies, always in the same places
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) {
    const x = x0 + rnd() * w;
    const y = 545 + rnd() * (y0 + h - 560);
    if (i % 3) {
      ctx.strokeStyle = 'rgba(86,158,82,0.55)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (const d of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(x + d * 0.5, y); ctx.lineTo(x + d, y - 13 + Math.abs(d) * 0.4); ctx.stroke(); }
    } else {
      ctx.fillStyle = ['#ffffff', '#ffd9e6', '#fff0a8'][i % 9 / 3 | 0];
      for (let n = 0; n < 5; n++) { ell(ctx, x + cos(n * 1.257) * 6, y + sin(n * 1.257) * 4, 4.5, 3.6); ctx.fill(); }
      ell(ctx, x, y, 3.4, 2.8); ctx.fillStyle = '#ffc94d'; ctx.fill();
    }
  }
}

// Sun and drifting clouds by day.
export function drawSky(ctx, v, t, night) {
  if (night > 0.98) return;
  ctx.save();
  ctx.globalAlpha = 1 - night;
  ell(ctx, 120 * v.k, v.y0 + 112, 50 + sin(t * 1.5) * 1.5); ink(ctx, '#ffe27a', '#fff3c0', 8);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const [o, y, k] of [[0, 150, 1], [420, 240, 0.7], [860, 110, 0.85]]) {
    const x = ((t * 9 + o) % (v.w + 320)) + v.x0 - 160;
    ell(ctx, x, v.y0 + y, 74 * k, 27 * k); ctx.fill();
    ell(ctx, x - 26 * k, v.y0 + y - 22 * k, 34 * k, 30 * k); ctx.fill();
    ell(ctx, x + 24 * k, v.y0 + y - 16 * k, 31 * k, 26 * k); ctx.fill();
  }
  ctx.restore();
}

// Moon, stars and fireflies, drawn over the darkness so they shine.
export function drawStars(ctx, v, t, night) {
  ctx.save();
  ctx.globalAlpha = night;
  const mx = 40 * v.k;
  const my = v.y0 + 122;
  const g = ctx.createRadialGradient(mx, my, 20, mx, my, 170);
  g.addColorStop(0, 'rgba(255,246,210,0.5)');
  g.addColorStop(1, 'rgba(255,246,210,0)');
  ctx.fillStyle = g;
  ctx.fillRect(mx - 170, my - 170, 340, 340);
  ell(ctx, mx, my, 46); ink(ctx, '#fff6d2');
  for (const [x, y, r] of [[-14, -10, 8], [12, 12, 10], [16, -18, 5]]) { ell(ctx, mx + x, my + y, r); ctx.fillStyle = '#f3e3ac'; ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 22; i++) {
    const x = v.x0 + ((i * 0.618) % 1) * v.w * 0.74;
    const y = v.y0 + 22 + ((i * 0.377) % 1) * 190;
    if (Math.hypot(x - mx, y - my) < 75) continue;
    star(ctx, x, y, (4 + (i % 3) * 2) * (1 + 0.3 * sin(t * 2 + i)), 0, 0.35, 4); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const x = (((i * 0.618) % 1) - 0.5) * v.w * 0.9 + sin(t * 0.5 + i * 2) * 60;
    const y = 430 + ((i * 0.377) % 1) * 260 + sin(t * 0.8 + i) * 26;
    ctx.globalAlpha = night * (0.35 + 0.65 * Math.abs(sin(t * 1.1 + i * 1.7)));
    ell(ctx, x, y, 13); ctx.fillStyle = 'rgba(230,255,140,0.3)'; ctx.fill();
    ell(ctx, x, y, 4.5); ctx.fillStyle = '#f2ffa0'; ctx.fill();
  }
  ctx.restore();
}

// ---------- plants ----------

function leaf(ctx, x, y, a, len, c = '#6cbf75') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.36, -len * 0.5, 0, -len); ctx.quadraticCurveTo(-len * 0.36, -len * 0.5, 0, 0);
  ink(ctx, c, '#3b7350', 2.5);
  ctx.restore();
}

const FLOWERS = [['#ff8fb0', '#b84a70'], ['#ffd65c', '#b98a2c'], ['#b79bff', '#6b54b0']];
const PLANTS = {
  flower(ctx, t, i) {
    for (const [x, h, n] of [[-30, 84, 0], [28, 92, 2], [0, 122, 1]]) {
      const sway = sin(t * 1.6 + x) * 4;
      const [c, line] = FLOWERS[(n + i) % 3];
      ctx.beginPath(); ctx.moveTo(x * 0.6, 0); ctx.quadraticCurveTo(x * 0.7, -h * 0.5, x + sway, -h); ctx.strokeStyle = '#4f9c5d'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke();
      leaf(ctx, x * 0.7, -h * 0.35, x < 0 ? -1 : 1, 28);
      for (let p = 0; p < 6; p++) { ell(ctx, x + sway + cos(p * 1.047) * 16, -h + sin(p * 1.047) * 16, 12.5); ink(ctx, c, line, 2); }
      for (let p = 0; p < 6; p++) { ell(ctx, x + sway + cos(p * 1.047) * 16, -h + sin(p * 1.047) * 16, 12.5); ink(ctx, c); }
      ell(ctx, x + sway, -h, 12); ink(ctx, '#fff3c0', line, 2);
    }
  },
  carrots(ctx, t) {
    for (const x of [-38, 0, 38]) {
      for (const a of [-0.5, -0.18, 0.18, 0.5]) leaf(ctx, x, -12, a + sin(t * 1.5 + x) * 0.05, 56 - Math.abs(a) * 16, '#72c069');
      ell(ctx, x, -6, 17, 15); ink(ctx, '#ff9a45', '#a9561c', 3);
      ctx.strokeStyle = 'rgba(169,86,28,0.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 8, -4); ctx.lineTo(x + 4, -4); ctx.stroke();
    }
  },
  berries(ctx, t) {
    for (const [x, y, a] of [[-34, -8, -0.9], [34, -8, 0.9], [-20, -14, -0.45], [20, -14, 0.45], [0, -16, 0]]) leaf(ctx, x * 0.6, y, a + sin(t * 1.4 + x) * 0.04, 66, '#7cc97f');
    for (const [x, y] of [[-36, -30], [-8, -42], [28, -34], [10, -14], [-24, -8]]) {
      ctx.beginPath(); ctx.moveTo(x, y + 17); ctx.bezierCurveTo(x - 21, y + 3, x - 17, y - 13, x, y - 10); ctx.bezierCurveTo(x + 17, y - 13, x + 21, y + 3, x, y + 17); ctx.closePath(); ink(ctx, '#f4546a', '#97283f', 2.5);
      ctx.fillStyle = '#ffe28a'; for (const [p, q] of [[-6, -2], [5, -2], [0, 6]]) { ell(ctx, x + p, y + q, 1.6, 2.4); ctx.fill(); }
      ell(ctx, x, y - 11, 8, 4); ink(ctx, '#72c069');
    }
  },
};

export function drawWaterCan(ctx) {
  ctx.beginPath(); ctx.moveTo(-40, 6); ctx.lineTo(-74, -28); ctx.strokeStyle = L; ctx.lineWidth = 19; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#7cc4f2'; ctx.lineWidth = 12; ctx.stroke();
  ctx.save(); ctx.translate(-78, -33); ctx.rotate(-0.78); rr(ctx, -19, -8, 38, 16, 6); ink(ctx, '#ffd65c', L, 3); ctx.restore();
  ctx.beginPath(); ctx.ellipse(34, -8, 30, 30, 0, -PI * 0.6, PI * 0.55); ctx.strokeStyle = L; ctx.lineWidth = 16; ctx.stroke(); ctx.strokeStyle = '#5fb0e6'; ctx.lineWidth = 9; ctx.stroke();
  rr(ctx, -44, -36, 80, 68, 14); ink(ctx, '#8fd0f7', L, 3.5);
  ctx.fillStyle = '#fff'; heart(ctx, -4, -2, 15); ctx.fill();
}

const plot = (x) => ({
  x, y: 578, hit: [-74, -150, 74, 14], picture: [-74, -110, 74, 14],
  back(ctx, s, t) {
    const p = s.plot || {};
    rr(ctx, -70, -54, 140, 40, 10); ink(ctx, '#b98358', L, 3.5);
    const wet = p.seed && !p.dry;
    ell(ctx, 0, -44, 60, 12); ink(ctx, wet ? '#6a4636' : '#a87555');
    if (p.seed) {
      ctx.save();
      ctx.translate(0, -42);
      ctx.rotate(sin(t * 20) * 0.09 * s.wig);
      const size = s.size ?? [0.2, 0.55, 1][p.stage];
      if (p.stage === 0) {
        ell(ctx, 0, -2, 26, 9); ink(ctx, wet ? '#573828' : '#94633f');
        if (size > 0.3) leaf(ctx, 0, -4, 0, 46 * size);
      } else if (p.stage === 1) {
        ctx.scale(size / 0.55, size / 0.55);
        for (const x1 of [-30, 0, 30]) { leaf(ctx, x1, 0, -0.45, 36); leaf(ctx, x1, 0, 0.45, 36, '#82d08a'); }
      } else {
        const k = size + (s.bounce ? Math.abs(sin(t * 3)) * 0.04 : 0);
        ctx.scale(1, k); ctx.scale(size, 1);
        PLANTS[p.seed](ctx, t, s.i || 0);
      }
      ctx.restore();
    }
  },
  front(ctx, s) {
    rr(ctx, -74, -42, 148, 46, 9); ink(ctx, '#dca56c', L, 3.5);
    ctx.strokeStyle = 'rgba(150,95,55,0.5)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-70, -19); ctx.lineTo(70, -19); ctx.stroke();
    for (const x of [-50, 50]) { ell(ctx, x, -31, 3.5); ctx.fillStyle = 'rgba(122,85,104,0.5)'; ctx.fill(); }
    if (s.can > 0) {
      ctx.save();
      const u = clamp((1.7 - s.can) * 5, 0, 1);
      ctx.translate(66, lerp(-250, -170, u));
      ctx.rotate(-0.55 * u);
      drawWaterCan(ctx);
      ctx.restore();
    }
  },
});

// ---------- things pets can use ----------

export const GARDEN = {
  // The way out, on the room's wall
  door: {
    x: 238, y: 504, wall: true, hit: [-74, -286, 74, 4],
    back(ctx, s, t, night = 0) {
      rr(ctx, -70, -276, 140, 280, 16); ink(ctx, '#fffaf1', L, 3.5);
      ctx.save();
      rr(ctx, -56, -262, 112, 262, 10); ctx.clip();
      ctx.fillStyle = night > 0.5 ? '#4a4f94' : '#a5dcf8'; ctx.fillRect(-60, -270, 120, 150);
      ell(ctx, -30, -96, 70, 52); ctx.fillStyle = '#8ed081'; ctx.fill();
      ell(ctx, 40, -90, 60, 62); ctx.fillStyle = '#79c074'; ctx.fill();
      ctx.fillStyle = '#93d486'; ctx.fillRect(-60, -80, 120, 90);
      ell(ctx, 30, -232, 15); ctx.fillStyle = night > 0.5 ? '#fff6d2' : '#ffe27a'; ctx.fill();
      ctx.restore();
      // The door itself swings open (gets narrower) when pets go out
      const open = s.open || 0;
      ctx.save();
      ctx.translate(-56, 0);
      ctx.scale(1 - open * 0.8, 1);
      rr(ctx, 0, -262, 112, 262, 10); ink(ctx, '#ffb86b', L, 3);
      rr(ctx, 18, -242, 76, 112, 12);
      ctx.save(); ctx.clip();
      ctx.fillStyle = night > 0.5 ? '#4a4f94' : '#bfe8fb'; ctx.fillRect(10, -250, 100, 130);
      ell(ctx, 30, -128, 52, 36); ctx.fillStyle = '#8ed081'; ctx.fill();
      ell(ctx, 88, -126, 40, 44); ctx.fillStyle = '#79c074'; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = '#fffaf1'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(56, -242); ctx.lineTo(56, -130); ctx.moveTo(18, -186); ctx.lineTo(94, -186); ctx.stroke();
      rr(ctx, 18, -242, 76, 112, 12); ctx.strokeStyle = L; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#e08a3c'; heart(ctx, 56, -62, 20); ctx.fill();
      ell(ctx, 96, -104, 7); ink(ctx, '#ffe27a', L, 2.5);
      ctx.restore();
    },
  },

  // The way back in: a little cottage front
  home: {
    x: -508, y: 534, hit: [-112, -318, 112, 8],
    back(ctx, s, t, night = 0) {
      rr(ctx, -94, -216, 188, 218, 8); ink(ctx, '#ffe9c9', L, 3.5);
      ctx.fillStyle = 'rgba(200,150,100,0.3)';
      for (const [x, y] of [[-74, -40], [58, -70], [-70, -120], [60, -150]]) { rr(ctx, x, y, 24, 11, 4); ctx.fill(); }
      rr(ctx, 44, -292, 34, 70, 6); ink(ctx, '#d9907a', L, 3.5);
      ctx.beginPath(); ctx.moveTo(-122, -200); ctx.lineTo(-8, -308); ctx.quadraticCurveTo(0, -314, 8, -308); ctx.lineTo(122, -200); ctx.quadraticCurveTo(0, -222, -122, -200); ctx.closePath(); ink(ctx, '#ef7d7d', L, 4);
      ctx.strokeStyle = 'rgba(150,50,70,0.3)'; ctx.lineWidth = 4;
      for (const y of [-238, -266]) { const half = (308 + y) * 1.06 - 6; ctx.beginPath(); ctx.moveTo(-half, y); ctx.quadraticCurveTo(0, y - 12, half, y); ctx.stroke(); }
      ell(ctx, 0, -246, 17); ink(ctx, night > 0.4 ? '#ffe9a3' : '#bfe8fb', L, 3);
      rr(ctx, -50, -158, 100, 160, 46); ink(ctx, '#5a4150', L, 3.5);
      const open = s.open || 0;
      ctx.save();
      ctx.translate(-50, 0); ctx.scale(1 - open * 0.8, 1); ctx.translate(50, 0);
      rr(ctx, -50, -158, 100, 160, 46); ink(ctx, '#ffb86b', L, 3);
      ctx.fillStyle = '#e08a3c'; heart(ctx, 0, -104, 21); ctx.fill();
      ell(ctx, 34, -66, 6.5); ink(ctx, '#ffe27a', L, 2.5);
      ctx.restore();
      for (const k of [-1, 1]) { ell(ctx, k * 80, -8, 24, 18); ink(ctx, '#7cc97f', '#4d8f57', 2.5); for (const [x, y] of [[-8, -12], [8, -9], [0, 0]]) { ell(ctx, k * 80 + x, -8 + y, 5); ctx.fillStyle = k < 0 ? '#ff9fb8' : '#ffd65c'; ctx.fill(); } }
    },
  },

  tree: {
    x: 520, y: 566, hit: [-140, -412, 140, 8], picture: [-150, -412, 150, 8],
    back(ctx, s, t) {
      const sway = sin(t * 0.9) * 3 + sin(t * 24) * 8 * s.wig;
      ctx.beginPath(); ctx.moveTo(-34, 4); ctx.quadraticCurveTo(-18, -80, -24, -200); ctx.lineTo(24, -200); ctx.quadraticCurveTo(18, -80, 38, 4); ctx.quadraticCurveTo(0, 14, -34, 4); ctx.closePath(); ink(ctx, '#b07a52', L, 3.5);
      ctx.beginPath(); ctx.ellipse(2, -82, 9, 13, 0, 0, TAU); ink(ctx, '#8a5c3c');
      const puffs = [[-84, -214, 66], [84, -212, 68], [-62, -300, 74], [66, -302, 74], [0, -342, 70], [0, -236, 84]];
      for (const [x, y, r] of puffs) { ell(ctx, x + sway, y, r); ink(ctx, null, '#3f8550', 4); }
      for (const [x, y, r] of puffs) { ell(ctx, x + sway, y, r); ctx.fillStyle = '#7ccb78'; ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      for (const [x, y, r] of [[-78, -320, 38], [10, -366, 34], [-100, -232, 26]]) { ell(ctx, x + sway, y, r, r * 0.7); ctx.fill(); }
      APPLES.forEach(([x, y], i) => {
        const k = s.fruit ? clamp(s.fruit[i], 0, 1) : 1;
        if (k < 0.15) return;
        ctx.save(); ctx.translate(x + sway * 1.2, y); ctx.scale(k, k); apple(ctx, 0.5); ctx.restore();
      });
    },
  },

  plot0: plot(-128), plot1: plot(22), plot2: plot(172),

  pool: {
    x: -396, y: 744, hit: [-165, -78, 165, 22], seat: 8,
    back(ctx, s, t) {
      ell(ctx, 0, -42, 160, 40); ink(ctx, '#ffb3c4', L, 4);
      ell(ctx, 0, -38, 136, 29); ink(ctx, '#8ed6f7');
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
      for (const [x, o] of [[-60, 0], [44, 1.6]]) { const r = 12 + ((t * 11 + o * 16) % 34); ctx.globalAlpha = clamp(1 - r / 48, 0, 1); ell(ctx, x, -38, r, r * 0.22); ctx.stroke(); }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(86 + sin(t * 0.7) * 8, -44 + sin(t * 2.2) * 2); // rubber duck
      ell(ctx, 0, 0, 18, 11); ink(ctx, '#ffd65c', '#b9822a', 2.5);
      ell(ctx, -11, -15, 10); ink(ctx, '#ffd65c', '#b9822a', 2.5);
      ctx.beginPath(); ctx.moveTo(-19, -16); ctx.lineTo(-30, -12); ctx.lineTo(-19, -10); ctx.closePath(); ink(ctx, '#ff9a45');
      ell(ctx, -14, -18, 2); ink(ctx, '#33242f');
      ctx.restore();
    },
    front(ctx) {
      ctx.beginPath(); ctx.moveTo(-160, -42); ctx.bezierCurveTo(-164, 26, -90, 22, 0, 22); ctx.bezierCurveTo(90, 22, 164, 26, 160, -42); ctx.bezierCurveTo(130, 2, -130, 2, -160, -42); ctx.closePath(); ink(ctx, '#ff8fb0', L, 4);
      ctx.fillStyle = '#fff3c0';
      for (const [x, y] of [[-112, -6], [-58, 8], [0, 11], [58, 8], [112, -6]]) { star(ctx, x, y, 11, 0, 0.5); ctx.fill(); }
    },
  },

  tunnel: {
    x: 398, y: 744, hit: [-165, -150, 165, 14],
    back(ctx) {
      ell(ctx, -124, -68, 34, 74); ink(ctx, '#4b4463', L, 4);
    },
    front(ctx, s, t) {
      const colors = ['#ff8f7a', '#ffd65c', '#8ddb86', '#7cc4f2', '#b79bff'];
      ctx.save();
      ctx.translate(0, sin(t * 26) * 4 * s.wig);
      const tube = () => { ctx.beginPath(); ctx.moveTo(-124, -142); ctx.lineTo(124, -142); ctx.ellipse(124, -68, 34, 74, 0, -PI / 2, PI / 2); ctx.lineTo(-124, 6); ctx.ellipse(-124, -68, 34, 74, 0, PI / 2, -PI / 2, true); ctx.closePath(); };
      tube(); ink(ctx, '#ffffff', L, 4);
      ctx.save(); tube(); ctx.clip();
      colors.forEach((c, i) => {
        const x = -124 + i * 52;
        ctx.beginPath(); ctx.ellipse(x, -68, 34, 76, 0, -PI / 2, PI / 2); ctx.lineTo(x + 52, 8); ctx.ellipse(x + 52, -68, 34, 76, 0, PI / 2, -PI / 2, true); ctx.closePath(); ctx.fillStyle = c; ctx.fill();
      });
      ctx.beginPath(); ctx.ellipse(134, -68, 34, 76, 0, -PI / 2, PI / 2); ctx.lineTo(180, 8); ctx.lineTo(180, -144); ctx.closePath(); ctx.fillStyle = '#b79bff'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(-130, -128, 280, 16);
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(-124, -68, 34, 74, 0, -PI / 2, PI / 2); ctx.strokeStyle = '#fffaf1'; ctx.lineWidth = 9; ctx.stroke();
      ctx.restore();
    },
  },

  slide: {
    x: 352, y: 626, hit: [-130, -250, 160, 12],
    back(ctx) {
      for (const [x, b] of [[-88, -112], [-26, -10]]) { ctx.beginPath(); ctx.moveTo(x, -194); ctx.lineTo(b, 0); ctx.strokeStyle = L; ctx.lineWidth = 17; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#8fb8ff'; ctx.lineWidth = 10; ctx.stroke(); }
      for (let i = 1; i < 6; i++) { const u = i / 6; rr(ctx, lerp(-88, -112, u) - 22, lerp(-194, 0, u) - 5, 44, 10, 5); ink(ctx, '#ffd65c', L, 2.5); }
      rr(ctx, -104, -202, 92, 17, 8); ink(ctx, '#ffd65c', L, 3.5);
      ctx.beginPath(); ctx.moveTo(-94, -200); ctx.quadraticCurveTo(-94, -246, -58, -246); ctx.quadraticCurveTo(-22, -246, -22, -200); ctx.strokeStyle = L; ctx.lineWidth = 13; ctx.stroke(); ctx.strokeStyle = '#8fb8ff'; ctx.lineWidth = 7; ctx.stroke();
      chute(ctx, 0, '#ff8fb0', 30);
    },
    front(ctx) { chute(ctx, 14, '#ff6f95', 10); },
  },

  swing: {
    x: -292, y: 628, hit: [-135, -305, 135, 10],
    back(ctx, s) {
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * 8, -SWING.top); ctx.lineTo(k * 112, 0); ctx.strokeStyle = L; ctx.lineWidth = 19; ctx.lineCap = 'round'; ctx.stroke(); ctx.strokeStyle = '#e8b06c'; ctx.lineWidth = 12; ctx.stroke(); }
      ctx.save();
      ctx.translate(0, -SWING.top);
      ctx.rotate(-(s.ang || 0));
      for (const x of [-40, 40]) { ctx.beginPath(); ctx.moveTo(x * 0.2, 0); ctx.lineTo(x, SWING.rope); ctx.strokeStyle = '#9b8291'; ctx.lineWidth = 5; ctx.stroke(); }
      rr(ctx, -54, SWING.rope, 108, 15, 7); ink(ctx, '#ef7d95', L, 3.5);
      ctx.restore();
      ell(ctx, 0, -SWING.top, 19, 15); ink(ctx, '#ffd65c', L, 3.5);
    },
  },
};

function chute(ctx, dy, color, w) {
  ctx.beginPath();
  for (let i = 0; i <= 14; i++) { const p = slidePath(i / 14); ctx[i ? 'lineTo' : 'moveTo'](p.x, -p.z + dy); }
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = L; ctx.lineWidth = w + 7; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}

export const APPLES = [[-96, -246], [-38, -310], [44, -262], [94, -300], [0, -200]];

export function apple(ctx, k = 1) {
  ctx.save();
  ctx.scale(k, k);
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.bezierCurveTo(-14, -36, -42, -26, -36, 6); ctx.bezierCurveTo(-32, 30, -14, 40, 0, 33); ctx.bezierCurveTo(14, 40, 32, 30, 36, 6); ctx.bezierCurveTo(42, -26, 14, -36, 0, -22); ctx.closePath();
  ink(ctx, '#f0525f', '#97283f', 3.5);
  ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(0, -34, 6, -42); ctx.strokeStyle = '#7a4a34'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.stroke();
  ell(ctx, 16, -36, 12, 6, -0.4); ink(ctx, '#72c069', '#3e7a44', 2.5);
  ell(ctx, -17, -8, 6, 10, 0.4); ink(ctx, 'rgba(255,255,255,0.6)');
  ctx.restore();
}

// A full plant for buttons, centered.
export function drawPlant(ctx, seed, size) {
  const [k, y] = { flower: [0.6, 72], carrots: [0.84, 32], berries: [0.86, 34] }[seed];
  ctx.save();
  ctx.scale((size / 100) * k, (size / 100) * k);
  ctx.translate(0, y);
  PLANTS[seed](ctx, 0, 0);
  ctx.restore();
}
