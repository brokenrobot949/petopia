// The pretend check-up: the table, the tools and the bandage. Tools are drawn with their business end at 0,0.
import { TAU, ell, rr, ink, heart, star } from './draw.js';

const L = '#7a5568';
const { sin, PI } = Math;

export const TABLE = {
  x: 0, y: 716, hit: [-160, -80, 160, 20], seat: 58,
  back(ctx) {
    for (const x of [-98, 98]) { rr(ctx, x - 9, -52, 18, 58, 7); ink(ctx, '#c9d4e6', L, 3.5); }
    rr(ctx, -140, -66, 280, 26, 13); ink(ctx, '#ffffff', L, 4);
    ell(ctx, 0, -62, 126, 17); ink(ctx, '#bfe9e2', '#6fb3a8', 3);
    ctx.fillStyle = '#ef6d86'; heart(ctx, 0, -20, 15); ctx.fill();
  },
};

export function drawPlaster(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.4);
  ctx.scale(s, s);
  rr(ctx, -22, -9, 44, 18, 9); ink(ctx, '#ffcf9e', '#c98850', 2.5);
  rr(ctx, -9, -8, 18, 16, 4); ctx.fillStyle = '#fff1dc'; ctx.fill();
  ctx.fillStyle = '#ef6d86'; heart(ctx, 0, -1, 5.5); ctx.fill();
  ctx.restore();
}

export const TOOLS = {
  heart(ctx) { // stethoscope
    ctx.lineCap = 'round';
    for (const [c, w] of [[L, 13], ['#6cc4ee', 7]]) { ctx.beginPath(); ctx.moveTo(0, -8); ctx.bezierCurveTo(4, -64, 92, -30, 84, -96); ctx.moveTo(84, -96); ctx.lineTo(58, -138); ctx.moveTo(84, -96); ctx.lineTo(116, -134); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); }
    for (const [x, y] of [[56, -142], [118, -138]]) { ell(ctx, x, y, 7); ink(ctx, '#5d5579', L, 2); }
    ell(ctx, 0, 0, 23); ink(ctx, '#dfe7f3', L, 4); ell(ctx, 0, 0, 14); ink(ctx, '#ffffff', '#a9b6cc', 2.5);
  },
  ears(ctx, t) { // a little torch
    ctx.globalAlpha = 0.6 + 0.2 * sin(t * 6); ctx.beginPath(); ctx.moveTo(18, -10); ctx.lineTo(-34, -30); ctx.lineTo(-34, 34); ctx.lineTo(18, 14); ctx.closePath(); ctx.fillStyle = '#fff3a8'; ctx.fill(); ctx.globalAlpha = 1;
    ctx.rotate(0.12);
    rr(ctx, 16, -20, 26, 44, 9); ink(ctx, '#ffd65c', L, 4); rr(ctx, 40, -13, 78, 30, 11); ink(ctx, '#ef7d95', L, 4); ell(ctx, 74, 2, 7); ink(ctx, '#fff', L, 2);
  },
  teeth(ctx) { // toothbrush
    ctx.rotate(0.2);
    rr(ctx, -26, -6, 156, 15, 7); ink(ctx, '#8ddb86', L, 4);
    for (let i = 0; i < 5; i++) { rr(ctx, -24 + i * 11, -24, 10, 20, 3); ink(ctx, i % 2 ? '#bfe8fb' : '#ffffff', L, 2.5); }
    for (const [x, y, r] of [[-18, -30, 8], [0, -34, 10], [18, -29, 7]]) { ell(ctx, x, y, r); ink(ctx, '#ffffff', '#a9d6ee', 2); }
  },
  paw(ctx) { drawPlaster(ctx, 0, 0, 1.9); },
};

// Where the tool goes: a ring that beats, and fills up while it is held there.
export function drawTarget(ctx, x, y, t, progress) {
  const r = 46 + sin(t * 6) * 5;
  ell(ctx, x, y, r); ctx.fillStyle = 'rgba(255,214,92,0.28)'; ctx.fill();
  ctx.setLineDash([13, 11]); ctx.lineDashOffset = -t * 30; ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.stroke(); ctx.setLineDash([]);
  if (progress > 0) { ctx.beginPath(); ctx.arc(x, y, 58, -PI / 2, -PI / 2 + TAU * progress); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 17; ctx.stroke(); ctx.strokeStyle = '#55b86a'; ctx.lineWidth = 10; ctx.stroke(); }
}

// A heart that beats, or shiny teeth: what the child gets to see while helping.
export function drawFinding(ctx, step, x, y, t) {
  if (step === 'heart') { const k = 1 + Math.max(0, sin(t * 9)) * 0.28; ctx.save(); ctx.translate(x, y); ctx.scale(k, k); heart(ctx, 0, 0, 32); ink(ctx, '#ff7d96', '#ffffff', 5); ctx.restore(); }
  if (step === 'ears' || step === 'teeth') for (let i = 0; i < 4; i++) { const a = t * 2 + i * 1.57; star(ctx, x + Math.cos(a) * 62, y + sin(a) * 40, 11 + sin(t * 8 + i) * 4, 0, 0.35, 4); ink(ctx, '#ffffff', '#ffd65c', 2.5); }
}

// The doctor's bag, for the button.
export function drawBag(c) {
  c.beginPath(); c.arc(0, -18, 15, PI, 0); c.strokeStyle = L; c.lineWidth = 8; c.stroke();
  c.beginPath(); c.moveTo(-34, -16); c.lineTo(34, -16); c.quadraticCurveTo(42, -14, 42, -4); c.lineTo(40, 34); c.lineTo(-40, 34); c.lineTo(-42, -4); c.quadraticCurveTo(-42, -14, -34, -16); c.closePath(); ink(c, '#8fe0d0', L, 3);
  ell(c, 0, 10, 20); ink(c, '#ffffff', L, 2.5); c.fillStyle = '#ef5d7a'; c.fillRect(-4.5, -3, 9, 26); c.fillRect(-13, 5.5, 26, 9);
}
