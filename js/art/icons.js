// Pictures for buttons and thought bubbles. Each fits a 100 x 100 square centered on 0,0.
import { ell, rr, ink, heart, star, TAU } from './draw.js';
import { drawFood, drawBall, drawSponge, drawThingPicture, paw, THINGS, FOOD_ART } from './things.js';

const L = '#7a5568';
const { sin, cos, PI } = Math;

function iconBubble(c, x, y, r) {
  ell(c, x, y, r); c.fillStyle = '#d4efff'; c.fill(); c.strokeStyle = '#7dbde3'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.65, PI * 1.1, PI * 1.5); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke();
}

const ICONS = {
  food(c) {
    c.save(); c.translate(-13, -17); drawFood(c, 'biscuit', 50); c.restore();
    c.save(); c.translate(19, -15); drawFood(c, 'berry', 40); c.restore();
    c.beginPath(); c.moveTo(-40, -2); c.lineTo(40, -2); c.quadraticCurveTo(36, 34, 22, 36); c.lineTo(-22, 36); c.quadraticCurveTo(-36, 34, -40, -2); c.closePath(); ink(c, '#ff8fa3', L, 3);
    c.fillStyle = '#fff'; paw(c, 0, 16, 0.3, 0);
  },
  bath(c) {
    c.translate(0, 5);
    c.scale(0.94, 0.94);
    for (const [x, y, r] of [[-20, -14, 13], [0, -22, 16], [21, -13, 12], [8, -42, 7], [-14, -36, 5]]) { ell(c, x, y, r); ink(c, '#f3fbff', '#8ec3e0', 2.5); }
    c.beginPath(); c.moveTo(-43, -7); c.lineTo(43, -7); c.quadraticCurveTo(40, 32, 22, 32); c.lineTo(-22, 32); c.quadraticCurveTo(-40, 32, -43, -7); c.closePath(); ink(c, '#8ed6f7', L, 3);
    for (const x of [-22, 22]) { ell(c, x, 37, 6); ink(c, '#f2b65f', L, 2.5); }
  },
  play(c) { drawBall(c, 33, -0.35); },
  sleep(c) {
    // Crescent: outer circle edge, then back along a smaller, shifted circle.
    c.beginPath();
    c.moveTo(14, -32);
    c.bezierCurveTo(-18, -44, -46, -12, -36, 16);
    c.bezierCurveTo(-26, 44, 14, 46, 32, 18);
    c.bezierCurveTo(2, 26, -18, -4, 14, -32);
    c.closePath(); ink(c, '#ffe07a', '#b98a2c', 3);
    c.fillStyle = '#b7a4ff'; star(c, 27, -21, 12, 0.2, 0.5); c.fill(); star(c, 36, 3, 7, 0, 0.5); c.fill();
  },
  cuddle(c) { heart(c, 0, 0, 33); ink(c, '#ff7d96', '#b53f5c', 3); ell(c, -15, -13, 7, 5, -0.6); ink(c, 'rgba(255,255,255,0.75)'); },
  shop(c) {
    c.beginPath(); c.arc(0, -12, 17, PI, 0); c.strokeStyle = L; c.lineWidth = 7; c.stroke();
    c.beginPath(); c.moveTo(-32, -13); c.lineTo(32, -13); c.lineTo(38, 36); c.lineTo(-38, 36); c.closePath(); ink(c, '#ffc857', L, 3);
    c.fillStyle = '#fff'; heart(c, 0, 12, 14); c.fill();
  },
  pets(c) { c.fillStyle = '#e57f5e'; paw(c, 0, 2, 1.12, 0); },
  coin(c) {
    ell(c, 0, 0, 40); ink(c, '#ffcf4d', '#b9822a', 4);
    ell(c, 0, 0, 30); c.strokeStyle = '#e8a92e'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#c98a22'; paw(c, 0, 2, 0.58, 0);
  },
  back(c) { c.beginPath(); c.moveTo(14, -26); c.lineTo(-16, 0); c.lineTo(14, 26); c.strokeStyle = L; c.lineWidth = 13; c.lineCap = c.lineJoin = 'round'; c.stroke(); },
  close(c) { c.beginPath(); c.moveTo(-20, -20); c.lineTo(20, 20); c.moveTo(20, -20); c.lineTo(-20, 20); c.strokeStyle = L; c.lineWidth = 12; c.lineCap = 'round'; c.stroke(); },
  yes(c) { c.beginPath(); c.moveTo(-25, 2); c.lineTo(-7, 21); c.lineTo(27, -20); c.strokeStyle = '#fff'; c.lineWidth = 14; c.lineCap = c.lineJoin = 'round'; c.stroke(); },
  start(c) { c.beginPath(); c.moveTo(-18, -30); c.lineTo(32, 0); c.lineTo(-18, 30); c.closePath(); c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = 12; c.lineJoin = 'round'; c.stroke(); c.fill(); },
  sun(c) {
    c.strokeStyle = '#f2a52e'; c.lineWidth = 8; c.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; c.beginPath(); c.moveTo(cos(a) * 31, sin(a) * 31); c.lineTo(cos(a) * 41, sin(a) * 41); c.stroke(); }
    ell(c, 0, 0, 23); ink(c, '#ffdb5c', '#f2a52e', 3);
    c.strokeStyle = '#b9822a'; c.lineWidth = 3; c.beginPath(); c.arc(0, 2, 9, 0.3, PI - 0.3); c.stroke();
    c.fillStyle = '#b9822a'; ell(c, -7, -4, 2.6); c.fill(); ell(c, 7, -4, 2.6); c.fill();
  },
  bubbles(c) { iconBubble(c, -12, 10, 25); iconBubble(c, 21, -14, 17); iconBubble(c, -18, -29, 10); },
  treats(c) {
    c.save(); c.translate(-21, -26); drawFood(c, 'berry', 33); c.restore();
    c.save(); c.translate(19, -30); drawFood(c, 'carrot', 33); c.restore();
    c.save(); c.translate(1, -8); drawFood(c, 'biscuit', 37); c.restore();
    c.beginPath(); c.moveTo(-37, 6); c.lineTo(37, 6); c.lineTo(28, 40); c.lineTo(-28, 40); c.closePath(); ink(c, '#e8b06c', L, 3);
    c.strokeStyle = 'rgba(122,85,104,0.45)'; c.lineWidth = 3;
    for (const x of [-18, 0, 18]) { c.beginPath(); c.moveTo(x, 9); c.lineTo(x * 0.8, 38); c.stroke(); }
    c.beginPath(); c.moveTo(-33, 23); c.lineTo(33, 23); c.stroke();
  },
  blanket(c) {
    c.beginPath(); c.moveTo(-38, -20); c.quadraticCurveTo(0, -32, 38, -20); c.lineTo(35, 27); c.quadraticCurveTo(0, 38, -35, 27); c.closePath(); ink(c, '#8fb8ff', '#4b6da8', 3);
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [x, y] of [[-20, -8], [4, -14], [22, -4], [-8, 10], [14, 14], [-24, 18]]) { star(c, x, y, 6, 0, 0.5); c.fill(); }
  },
  gear(c) {
    c.fillStyle = '#9b8291';
    for (let i = 0; i < 8; i++) { c.save(); c.rotate((i / 8) * TAU); rr(c, -8, -40, 16, 22, 5); c.fill(); c.restore(); }
    ell(c, 0, 0, 28); c.fill(); ell(c, 0, 0, 11); c.fillStyle = '#fff8ec'; c.fill();
  },
  dice(c) {
    c.rotate(0.15); rr(c, -30, -30, 60, 60, 14); ink(c, '#fff', L, 3); c.fillStyle = '#ef6d86';
    for (const [x, y] of [[-14, -14], [14, -14], [0, 0], [-14, 14], [14, 14]]) { ell(c, x, y, 5.5); c.fill(); }
  },
  pencil(c) {
    c.rotate(0.75); rr(c, -11, -38, 22, 12, 4); ink(c, '#ff9fb2', L, 3); c.beginPath(); c.rect(-11, -26, 22, 46); ink(c, '#ffd65c', L, 3);
    c.beginPath(); c.moveTo(-11, 20); c.lineTo(11, 20); c.lineTo(0, 40); c.closePath(); ink(c, '#ffe6c4', L, 3); c.beginPath(); c.moveTo(-4, 33); c.lineTo(4, 33); c.lineTo(0, 40); c.closePath(); ink(c, L);
  },
  heartEmpty(c) { heart(c, 0, 0, 33); ink(c, '#f0e2e4', '#cdb6bd', 3); },
  sponge(c) { drawSponge(c); },
  question(c) {
    c.fillStyle = '#b9a3ae'; c.font = '800 62px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 4);
  },
};

// Draw any picture by name: an icon, a food or a piece of furniture.
export function drawIcon(ctx, name, size, t = 0) {
  ctx.save();
  if (ICONS[name]) { ctx.scale(size / 100, size / 100); ICONS[name](ctx, t); }
  else if (FOOD_ART[name]) drawFood(ctx, name, size * 0.86);
  else if (THINGS[name] || name === 'ball') drawThingPicture(ctx, name, size, t);
  ctx.restore();
}
