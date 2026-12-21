// Everything a pet can wear. Each drawing has its origin where it sits on the pet:
// head = top of the head between the ears, face = between the eyes, neck = under the chin,
// back = middle of the body. t = time, for things that sway.
import { TAU, ell, rr, ink, star, heart, shade } from './draw.js';

const { sin, cos, PI } = Math;

// The band around the neck that other neck wear hangs from.
function band(ctx, color, line, w) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.ellipse(0, 0, 42, 22, 0, 0.1, PI - 0.1);
  ctx.strokeStyle = line; ctx.lineWidth = w + 7; ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
}

function ribbon(ctx, s, color, line) {
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(k * 16 * s, -24 * s, k * 40 * s, -24 * s, k * 38 * s, 0);
    ctx.bezierCurveTo(k * 40 * s, 24 * s, k * 16 * s, 22 * s, 0, 0);
    ctx.closePath();
    ink(ctx, color, line, 3);
    ctx.beginPath(); ctx.moveTo(k * 10 * s, -2 * s); ctx.lineTo(k * 24 * s, -6 * s);
    ctx.strokeStyle = shade(color, -0.25); ctx.lineWidth = 3; ctx.stroke();
  }
  ell(ctx, 0, 0, 10 * s, 11 * s); ink(ctx, shade(color, -0.12), line, 3);
}

export function wings(ctx, t, far) {
  const flap = 0.82 + sin(t * 5 + (far ? 0.5 : 0)) * 0.18;
  ctx.save();
  ctx.translate(far ? 12 : -8, -38);
  ctx.rotate(far ? 0.28 : -0.12);
  ctx.scale(flap, 1);
  const line = '#b079c9';
  ctx.globalAlpha *= far ? 0.8 : 0.94;
  for (const [x, y, a, b, r, c] of [[-40, -44, 30, 58, -0.62, '#f3c9ff'], [-46, 8, 22, 36, -1.15, '#c9e4ff']]) {
    ell(ctx, x, y, a, b, r); ink(ctx, c, line, 3);
    ell(ctx, x - 4, y - 3, a * 0.5, b * 0.55, r); ink(ctx, 'rgba(255,255,255,0.7)');
  }
  ctx.fillStyle = '#fff3a8';
  for (const [x, y] of [[-52, -68], [-30, -30], [-56, 16]]) { star(ctx, x, y, 7 + sin(t * 4 + x) * 2, 0, 0.35, 4); ctx.fill(); }
  ctx.restore();
}

export const OUTFIT_ART = {
  // ---- head ----
  bow(ctx) { ctx.translate(34, -2); ctx.rotate(0.35); ribbon(ctx, 0.95, '#ff7fa6', '#a83d62'); },
  daisies(ctx) {
    ctx.beginPath(); ctx.ellipse(0, 12, 58, 20, 0, PI, TAU); ctx.strokeStyle = '#5fa35c'; ctx.lineWidth = 9; ctx.stroke();
    [['#ffffff', -54, 6], ['#ffd1e0', -31, -5], ['#ffffff', 0, -9], ['#d9ccff', 31, -5], ['#ffffff', 54, 6]].forEach(([c, x, y], i) => {
      for (let k = 0; k < 6; k++) { ell(ctx, x + cos(k * 1.047 + i) * 9, y + sin(k * 1.047 + i) * 9, 7); ink(ctx, c, 'rgba(120,90,110,0.45)', 1.2); }
      ell(ctx, x, y, 6.5); ink(ctx, '#ffcf4d');
    });
  },
  party(ctx, t) {
    const hat = () => { ctx.beginPath(); ctx.moveTo(-34, 4); ctx.lineTo(0, -82); ctx.lineTo(34, 4); ctx.quadraticCurveTo(0, 15, -34, 4); ctx.closePath(); };
    hat(); ink(ctx, '#6cc4ee', '#3b6f92', 3.5);
    ctx.save(); hat(); ctx.clip();
    ctx.strokeStyle = '#ffd65c'; ctx.lineWidth = 11;
    for (const y of [-58, -28, 2]) { ctx.beginPath(); ctx.moveTo(-50, y + 12); ctx.lineTo(50, y - 12); ctx.stroke(); }
    ctx.restore();
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + t; ell(ctx, cos(a) * 8, -84 + sin(a) * 8, 7); ink(ctx, '#ff7fa6', '#a83d62', 1.5); }
    ell(ctx, 0, -84, 8); ink(ctx, '#ff9dbb');
  },
  wizard(ctx) {
    ctx.beginPath(); ctx.moveTo(-40, 2); ctx.quadraticCurveTo(-18, -56, -4, -92); ctx.quadraticCurveTo(14, -104, 30, -88); ctx.quadraticCurveTo(12, -82, 14, -70); ctx.quadraticCurveTo(26, -30, 40, 2); ctx.closePath();
    ink(ctx, '#7c68d8', '#43357f', 3.5);
    ctx.fillStyle = '#ffe07a';
    for (const [x, y, r] of [[-12, -22, 9], [12, -36, 7], [2, -66, 6], [24, -10, 5]]) { star(ctx, x, y, r, 0.2, 0.5); ctx.fill(); }
    ell(ctx, 0, 6, 66, 14); ink(ctx, '#6a56c6', '#43357f', 3.5);
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 9, 0, 0, PI); ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 8; ctx.stroke();
  },
  crown(ctx, t) {
    ctx.beginPath(); ctx.moveTo(-42, 4);
    for (const [x, y] of [[-48, -42], [-24, -22], [0, -54], [24, -22], [48, -42], [42, 4]]) ctx.lineTo(x, y);
    ctx.quadraticCurveTo(0, 16, -42, 4); ctx.closePath();
    ink(ctx, '#ffd04f', '#a8741f', 3.5);
    for (const [x, y, c] of [[-48, -44, '#ff7fa6'], [0, -56, '#6cc4ee'], [48, -44, '#8ddb86']]) { ell(ctx, x, y, 7); ink(ctx, c, '#a8741f', 2.5); }
    ctx.fillStyle = '#ef5d7a'; heart(ctx, 0, -8, 10); ctx.fill();
    ctx.fillStyle = '#fff'; star(ctx, -26, -6, 6 + sin(t * 3) * 3, 0, 0.3, 4); ctx.fill();
  },
  woolly(ctx) {
    const line = '#2f6480';
    ctx.beginPath(); ctx.moveTo(-56, 12); ctx.bezierCurveTo(-58, -56, 58, -56, 56, 12); ctx.closePath(); ink(ctx, '#6cc4ee', line, 3.5);
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ffffff'; for (const x of [-36, -12, 12, 36]) { heart(ctx, x, -18, 8); ctx.fill(); } ctx.fillStyle = '#ef6d86'; ctx.fillRect(-60, -40, 120, 7); ctx.restore();
    rr(ctx, -62, 0, 124, 25, 12); ink(ctx, '#ffffff', line, 3.5);
    ctx.strokeStyle = 'rgba(47,100,128,0.3)'; ctx.lineWidth = 3; for (let x = -46; x < 50; x += 13) { ctx.beginPath(); ctx.moveTo(x, 5); ctx.lineTo(x, 20); ctx.stroke(); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ell(ctx, cos(a) * 12, -48 + sin(a) * 12, 9); ink(ctx, null, line, 3); }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; ell(ctx, cos(a) * 12, -48 + sin(a) * 12, 9); ctx.fillStyle = '#ffffff'; ctx.fill(); } ell(ctx, 0, -48, 12); ctx.fill();
  },
  straw(ctx) {
    const line = '#a5752c';
    ell(ctx, 0, 8, 88, 20); ink(ctx, '#f7d984', line, 3.5);
    ctx.beginPath(); ctx.moveTo(-46, 6); ctx.bezierCurveTo(-46, -48, 46, -48, 46, 6); ctx.quadraticCurveTo(0, 18, -46, 6); ctx.closePath(); ink(ctx, '#fbe39b', line, 3.5);
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(165,117,44,0.3)'; ctx.lineWidth = 3; for (let x = -60; x < 70; x += 14) { ctx.beginPath(); ctx.moveTo(x, -50); ctx.lineTo(x - 18, 16); ctx.moveTo(x - 18, -50); ctx.lineTo(x, 16); ctx.stroke(); } ctx.strokeStyle = '#ef6d86'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(-50, -4); ctx.quadraticCurveTo(0, 10, 50, -4); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ell(ctx, 34 + cos(a) * 11, -4 + sin(a) * 11, 6.5); ink(ctx, '#ffffff', 'rgba(120,90,110,0.45)', 1.2); } ell(ctx, 34, -4, 7.5); ink(ctx, '#ffcf4d', '#b98a2c', 1.5);
  },
  unicorn(ctx, t) {
    ctx.save(); ctx.translate(10, 8); ctx.rotate(0.16);
    const horn = () => { ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(0, -92); ctx.lineTo(17, 0); ctx.quadraticCurveTo(0, 8, -17, 0); ctx.closePath(); };
    horn(); ink(ctx, '#fff0b8', '#c08f35', 3.5);
    ctx.save(); horn(); ctx.clip(); ctx.lineWidth = 8; ['#ffb3d1', '#ffd98a', '#b8e6c0', '#a9d6ff', '#d5bcff'].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(-24, -4 - i * 18); ctx.lineTo(24, -18 - i * 18); ctx.stroke(); }); ctx.restore();
    ctx.fillStyle = '#fff'; star(ctx, 14, -80, 9 + sin(t * 4) * 4, 0, 0.3, 4); ctx.fill();
    ctx.restore();
    for (const [x, y, c] of [[-34, 6, '#ffb3d1'], [-16, 12, '#d5bcff'], [32, 9, '#a9d6ff'], [46, 4, '#ffb3d1']]) { for (let i = 0; i < 5; i++) { const a = i * 1.257 + x; ell(ctx, x + cos(a) * 7, y + sin(a) * 7, 6); ink(ctx, c, 'rgba(120,80,130,0.5)', 1.5); } ell(ctx, x, y, 4.5); ink(ctx, '#ffe07a'); }
  },

  // ---- face ----
  glasses(ctx) {
    ctx.lineWidth = 6; ctx.strokeStyle = '#8a4b6b';
    for (const k of [-1, 1]) { ell(ctx, k * 34, 0, 25); ctx.fillStyle = 'rgba(215,240,255,0.28)'; ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, 1, 10, PI * 1.1, PI * 1.9); ctx.stroke();
  },
  shades(ctx) {
    for (const k of [-1, 1]) {
      star(ctx, k * 35, 0, 37, 0, 0.62); ink(ctx, '#4a3f68', '#ffb547', 5);
      ctx.save(); ctx.translate(k * 35 - 9, -8); ctx.rotate(-0.6); ell(ctx, 0, 0, 9, 3.5); ink(ctx, 'rgba(255,255,255,0.65)'); ctx.restore();
    }
    ctx.beginPath(); ctx.moveTo(-9, -5); ctx.lineTo(9, -5); ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 8; ctx.stroke();
  },

  // ---- neck ----
  scarf(ctx, t) {
    const line = '#9c3346';
    ctx.save();
    ctx.translate(-26, 20); ctx.rotate(0.16 + sin(t * 2.4) * 0.08);
    rr(ctx, -13, 0, 27, 56, 6); ink(ctx, '#ef6d7f', line, 3.5);
    ctx.fillStyle = '#fff3e0'; ctx.fillRect(-13, 14, 27, 9); ctx.fillRect(-13, 36, 27, 9);
    ctx.restore();
    band(ctx, '#ef6d7f', line, 22);
    ctx.lineCap = 'butt'; ctx.strokeStyle = '#fff3e0'; ctx.lineWidth = 22;
    for (const a of [0.5, 1.2, 1.9, 2.6]) { ctx.beginPath(); ctx.ellipse(0, 0, 42, 22, 0, a, a + 0.22); ctx.stroke(); }
  },
  bowtie(ctx) { band(ctx, '#ffffff', '#8c7a86', 8); ctx.translate(4, 25); ribbon(ctx, 0.85, '#4fa6e0', '#2b5f88'); },
  bell(ctx, t, collar) {
    band(ctx, collar || '#ef5d7a', '#6d4a52', 12);
    ctx.translate(4, 22); ctx.rotate(sin(t * 5) * 0.12);
    ell(ctx, 0, 18, 21, 20); ink(ctx, '#ffd04f', '#a8741f', 3.5);
    ell(ctx, -7, 11, 6, 4.5, -0.5); ink(ctx, 'rgba(255,255,255,0.8)');
    ctx.beginPath(); ctx.moveTo(-15, 22); ctx.lineTo(15, 22); ctx.strokeStyle = '#a8741f'; ctx.lineWidth = 4; ctx.stroke();
    ell(ctx, 0, 27, 5); ink(ctx, '#a8741f');
  },

  // ---- back ----
  cape(ctx, t) {
    const f = sin(t * 3) * 6;
    ctx.beginPath();
    ctx.moveTo(54, -40);
    ctx.bezierCurveTo(20, -66, -44, -60, -72, -30);
    ctx.bezierCurveTo(-92, -10, -104 - f, 14, -100 - f, 40 + f * 0.5);
    ctx.quadraticCurveTo(-74, 30 + f, -54, 40);
    ctx.quadraticCurveTo(-34, 28 - f * 0.5, -12, 36);
    ctx.quadraticCurveTo(8, 22, 26, 26);
    ctx.quadraticCurveTo(46, 0, 54, -40);
    ctx.closePath();
    ink(ctx, '#e8506a', '#8f2740', 4);
    ctx.beginPath(); ctx.moveTo(30, -34); ctx.quadraticCurveTo(-10, -20, -34, 26); ctx.moveTo(10, -44); ctx.quadraticCurveTo(-46, -26, -74, 20);
    ctx.strokeStyle = 'rgba(143,39,64,0.35)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#ffd65c'; star(ctx, -28, -10, 20, -0.4, 0.5); ctx.fill();
  },
  wings(ctx, t) { wings(ctx, t, false); },
};

// How to fit each one in a button: middle x, middle y, and width.
const FIT = {
  bow: [34, 0, 86], daisies: [0, 0, 140], party: [0, -42, 112], wizard: [0, -42, 136], crown: [0, -22, 116],
  woolly: [0, -18, 138], straw: [0, -8, 184], unicorn: [6, -36, 134],
  glasses: [0, 0, 126], shades: [0, 0, 152], scarf: [-4, 32, 112], bowtie: [2, 18, 108], bell: [2, 26, 108], cape: [-24, -8, 172], wings: [-42, -60, 150],
};

export function drawOutfit(ctx, id, size) {
  const [x, y, w] = FIT[id];
  ctx.save();
  ctx.scale((size * 0.88) / w, (size * 0.88) / w);
  ctx.translate(-x, -y);
  ctx.lineCap = ctx.lineJoin = 'round';
  OUTFIT_ART[id](ctx, 0.6, '#ef5d7a');
  ctx.restore();
}
