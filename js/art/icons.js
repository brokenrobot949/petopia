// Pictures for buttons and thought bubbles. Each fits a 100 x 100 square centered on 0,0.
import { ell, rr, ink, heart, star, TAU } from './draw.js';
import { drawFood, drawBall, drawSponge, drawThingPicture, paw, THINGS, FOOD_ART } from './things.js';
import { drawPlant, drawWaterCan } from './garden.js';
import { drawOutfit, OUTFIT_ART } from './outfits.js';
import { drawDuckling } from './places.js';
import { drawBag, drawPlaster } from './vet.js';

const L = '#7a5568';
const { sin, cos, PI } = Math;

function iconBubble(c, x, y, r) {
  ell(c, x, y, r); c.fillStyle = '#d4efff'; c.fill(); c.strokeStyle = '#7dbde3'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.arc(x, y, r * 0.65, PI * 1.1, PI * 1.5); c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke();
}

export const ICONS = {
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
  swap(c) { // one comes in, one goes out
    c.lineCap = c.lineJoin = 'round';
    for (const [a, color] of [[0, '#55b86a'], [PI, '#6c8fe0']]) { c.save(); c.rotate(a); c.beginPath(); c.arc(0, 0, 27, PI * 1.08, PI * 1.82); c.strokeStyle = color; c.lineWidth = 11; c.stroke(); c.translate(cos(PI * 1.86) * 27, sin(PI * 1.86) * 27); c.rotate(PI * 0.4); c.beginPath(); c.moveTo(-3, -14); c.lineTo(17, 0); c.lineTo(-3, 14); c.closePath(); c.fillStyle = color; c.lineWidth = 5; c.stroke(); c.fill(); c.restore(); }
  },
  heartEmpty(c) { heart(c, 0, 0, 33); ink(c, '#f0e2e4', '#cdb6bd', 3); },
  sponge(c) { drawSponge(c); },
  flower(c) { drawPlant(c, 'flower', 100); },
  carrots(c) { drawPlant(c, 'carrots', 100); },
  berries(c) { drawPlant(c, 'berries', 100); },
  water(c) { c.scale(0.72, 0.72); c.translate(18, 4); drawWaterCan(c); },
  plus(c) { c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.moveTo(0, -26); c.lineTo(0, 26); c.strokeStyle = '#55b86a'; c.lineWidth = 16; c.lineCap = 'round'; c.stroke(); },
  drop(c) {
    c.beginPath(); c.moveTo(0, -40); c.bezierCurveTo(16, -12, 30, 0, 30, 16); c.bezierCurveTo(30, 50, -30, 50, -30, 16); c.bezierCurveTo(-30, 0, -16, -12, 0, -40); c.closePath(); ink(c, '#6cc4ee', '#3b7fa8', 4);
    ell(c, -12, 18, 6, 10, 0.4); ink(c, 'rgba(255,255,255,0.8)');
  },
  pick(c) { star(c, 0, 2, 44, 0, 0.5); ink(c, '#ffc83d', '#b9822a', 4); },
  home(c) {
    rr(c, 14, -38, 13, 24, 3); ink(c, '#d9907a', L, 3);
    c.beginPath(); c.rect(-27, -8, 54, 44); ink(c, '#ffe9c9', L, 3);
    c.beginPath(); c.moveTo(-42, -4); c.lineTo(0, -41); c.lineTo(42, -4); c.closePath(); ink(c, '#ef7d7d', L, 3);
    rr(c, -11, 6, 22, 30, 10); ink(c, '#ffb86b', L, 3);
  },
  garden(c) {
    ell(c, 0, 26, 44, 14); ink(c, '#8fd07f', '#4d8f57', 3);
    c.save(); c.translate(17, 20); c.fillStyle = '#b07a52'; c.fillRect(-5, -26, 10, 28); ell(c, 0, -38, 22, 21); ink(c, '#7ccb78', '#3f8550', 3); for (const [x, y] of [[-8, -42], [7, -34], [6, -48]]) { ell(c, x, y, 4); c.fillStyle = '#f0525f'; c.fill(); } c.restore();
    c.save(); c.translate(-20, 24); c.scale(0.42, 0.42); drawPlant(c, 'flower', 120); c.restore();
  },
  map(c) {
    c.beginPath(); c.moveTo(-42, -26); c.lineTo(-15, -36); c.lineTo(14, -26); c.lineTo(42, -36); c.lineTo(42, 28); c.lineTo(14, 38); c.lineTo(-15, 28); c.lineTo(-42, 38); c.closePath(); ink(c, '#fff3d6', L, 3.5);
    c.beginPath(); c.moveTo(-42, -26); c.lineTo(-15, -36); c.lineTo(-15, 28); c.lineTo(-42, 38); c.closePath(); c.fillStyle = '#b5e3a4'; c.fill();
    c.beginPath(); c.moveTo(14, -26); c.lineTo(42, -36); c.lineTo(42, 28); c.lineTo(14, 38); c.closePath(); c.fillStyle = '#a5dcf8'; c.fill();
    c.strokeStyle = '#ef6d86'; c.lineWidth = 5; c.lineCap = 'round'; c.setLineDash([7, 9]); c.beginPath(); c.moveTo(-30, 18); c.quadraticCurveTo(-8, -10, 4, 10); c.quadraticCurveTo(14, 24, 26, 2); c.stroke(); c.setLineDash([]);
    heart(c, 27, -10, 10); ink(c, '#ef5d7a', '#ffffff', 2);
  },
  pond(c) {
    ell(c, 0, 16, 44, 22); ink(c, '#7fd0f0', L, 3); ell(c, -4, 10, 26, 7); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fill();
    c.save(); c.translate(-2, 14); drawDuckling(c, 0, 1.3); c.restore();
    c.strokeStyle = '#4c8f55'; c.lineWidth = 5; c.lineCap = 'round'; for (const [x, h] of [[32, -34], [40, -20]]) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x, h); c.stroke(); ell(c, x, h, 5, 10); ink(c, '#a9734d'); }
  },
  farm(c) {
    c.beginPath(); c.moveTo(-34, 36); c.lineTo(-34, -8); c.lineTo(-22, -28); c.lineTo(0, -40); c.lineTo(22, -28); c.lineTo(34, -8); c.lineTo(34, 36); c.closePath(); ink(c, '#e2675f', L, 3.5);
    c.strokeStyle = '#fff4e2'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-34, -8); c.lineTo(-22, -28); c.lineTo(0, -40); c.lineTo(22, -28); c.lineTo(34, -8); c.stroke();
    rr(c, -17, 4, 34, 32, 3); ink(c, '#c44f4d', '#fff4e2', 3.5); c.strokeStyle = '#fff4e2'; c.lineWidth = 4; c.beginPath(); c.moveTo(-15, 7); c.lineTo(15, 34); c.moveTo(15, 7); c.lineTo(-15, 34); c.stroke();
    heart(c, 0, -14, 8); c.fillStyle = '#ffd65c'; c.fill();
  },
  forest(c) {
    ell(c, 0, 30, 42, 11); ink(c, '#5fb5a4', L, 3); c.fillStyle = '#a87a68'; c.fillRect(-6, 0, 12, 30);
    for (const [x, y, r] of [[-17, -6, 18], [17, -6, 18], [0, -22, 20]]) { ell(c, x, y, r); ink(c, null, '#4c3f86', 3); } for (const [x, y, r] of [[-17, -6, 18], [17, -6, 18], [0, -22, 20]]) { ell(c, x, y, r); c.fillStyle = '#b48be0'; c.fill(); }
    c.fillStyle = '#fff3a8'; for (const [x, y, r] of [[-16, -8, 6], [14, -4, 5], [2, -26, 7]]) { star(c, x, y, r, 0.2, 0.5); c.fill(); }
    c.beginPath(); c.moveTo(18, 30); c.lineTo(20, 16); c.lineTo(28, 16); c.lineTo(30, 30); c.closePath(); ink(c, '#fff4e2', L, 2.5); c.beginPath(); c.moveTo(11, 18); c.bezierCurveTo(11, 0, 37, 0, 37, 18); c.closePath(); ink(c, '#ff7f9d', L, 2.5);
  },
  vet(c) { drawBag(c); },
  learn(c) { // a bright idea
    c.strokeStyle = '#ffb547'; c.lineWidth = 6; c.lineCap = 'round';
    for (const a of [-2.75, -2.2, -PI / 2, -0.94, -0.39]) { c.beginPath(); c.moveTo(cos(a) * 34, -9 + sin(a) * 34); c.lineTo(cos(a) * 43, -9 + sin(a) * 43); c.stroke(); }
    c.beginPath(); c.moveTo(-11, 21); c.bezierCurveTo(-12, 8, -26, 4, -26, -10); c.bezierCurveTo(-26, -44, 26, -44, 26, -10); c.bezierCurveTo(26, 4, 12, 8, 11, 21); c.closePath(); ink(c, '#ffe27a', L, 3);
    c.strokeStyle = '#d98f2b'; c.lineWidth = 3.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-5, 18); c.lineTo(-9, -4); c.lineTo(0, 3); c.lineTo(9, -4); c.lineTo(5, 18); c.stroke();
    ell(c, -13, -20, 5, 8, 0.6); c.fillStyle = 'rgba(255,255,255,0.85)'; c.fill();
    rr(c, -12, 21, 24, 15, 5); ink(c, '#c9d4e6', L, 3); c.strokeStyle = '#8d9bb5'; c.lineWidth = 3; c.beginPath(); c.moveTo(-9, 28.5); c.lineTo(9, 28.5); c.stroke();
  },
  listen(c) { // say it again
    c.beginPath(); c.moveTo(-38, -13); c.lineTo(-22, -13); c.lineTo(0, -32); c.lineTo(0, 32); c.lineTo(-22, 13); c.lineTo(-38, 13); c.closePath(); ink(c, '#8fb8ff', L, 3.5);
    c.strokeStyle = L; c.lineWidth = 7; c.lineCap = 'round'; for (const r of [15, 30]) { c.beginPath(); c.arc(4, 0, r, -0.85, 0.85); c.stroke(); }
  },
  hunt(c) { // a duckling behind the reeds
    c.save(); c.translate(-4, 24); drawDuckling(c, 0, 1.75); c.restore();
    c.lineCap = 'round'; for (const [x, a] of [[-24, -0.3], [-8, -0.05], [9, 0.1], [25, 0.32]]) { c.save(); c.translate(x, 38); c.rotate(a); c.beginPath(); c.moveTo(-8, 0); c.quadraticCurveTo(-5, -28, 0, -44); c.quadraticCurveTo(6, -28, 8, 0); c.closePath(); ink(c, '#6fbb6e', '#3f7d49', 2.5); c.restore(); }
  },
  note(c) {
    c.strokeStyle = '#8a5fd0'; c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-14, 22); c.lineTo(-14, -26); c.lineTo(26, -34); c.lineTo(26, 14); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(-14, -24); c.lineTo(26, -32); c.stroke();
    ell(c, -23, 24, 12, 9, -0.3); c.fillStyle = '#8a5fd0'; c.fill(); ell(c, 17, 16, 12, 9, -0.3); c.fill();
  },
  'vet-heart'(c) { heart(c, 0, -2, 28); ink(c, '#ff7d96', '#b53f5c', 3); c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-10, 0); c.lineTo(-3, -14); c.lineTo(6, 12); c.lineTo(12, 0); c.lineTo(26, 0); c.stroke(); },
  'vet-ears'(c) { c.beginPath(); c.moveTo(-26, 34); c.bezierCurveTo(-40, -20, -10, -44, 2, -40); c.bezierCurveTo(30, -34, 34, 4, 24, 34); c.closePath(); ink(c, '#f0b36a', '#7a4a2b', 3.5); c.beginPath(); c.moveTo(-10, 30); c.bezierCurveTo(-20, -10, -4, -24, 2, -24); c.bezierCurveTo(16, -20, 18, 6, 12, 30); c.closePath(); ink(c, '#f3a9a0'); },
  'vet-teeth'(c) { c.beginPath(); c.moveTo(-28, -22); c.bezierCurveTo(-18, -40, -6, -26, 0, -28); c.bezierCurveTo(6, -26, 18, -40, 28, -22); c.bezierCurveTo(36, 0, 20, 10, 18, 32); c.bezierCurveTo(14, 42, 6, 38, 4, 14); c.quadraticCurveTo(0, 8, -4, 14); c.bezierCurveTo(-6, 38, -14, 42, -18, 32); c.bezierCurveTo(-20, 10, -36, 0, -28, -22); c.closePath(); ink(c, '#ffffff', '#8ea6c4', 3.5); star(c, 12, -14, 9, 0, 0.35, 4); c.fillStyle = '#9fd8f5'; c.fill(); },
  'vet-paw'(c) { drawPlaster(c, 0, 0, 1.7); },
  camera(c) {
    rr(c, -16, -33, 32, 18, 6); ink(c, '#8a7bb8', L, 3); rr(c, -42, -22, 84, 56, 14); ink(c, '#b7a4ff', L, 3);
    ell(c, 0, 7, 22); ink(c, '#fffaf1', L, 3); ell(c, 0, 7, 14); ink(c, '#4b4463'); ell(c, -5, 2, 5); ink(c, '#fff'); ell(c, 30, -11, 5); ink(c, '#ffd65c', L, 2);
  },
  album(c) {
    c.save(); c.rotate(-0.14); rr(c, -38, -32, 60, 62, 6); ink(c, '#fffaf1', L, 3); c.restore();
    c.rotate(0.1); rr(c, -22, -30, 60, 64, 6); ink(c, '#fff', L, 3); c.beginPath(); c.rect(-15, -23, 46, 40); c.fillStyle = '#a5dcf8'; c.fill();
    c.fillStyle = '#e57f5e'; paw(c, 8, -2, 0.42, 0);
  },
  tricks(c) {
    c.save(); c.rotate(0.6); rr(c, -5, -8, 10, 50, 5); ink(c, '#b79bff', L, 3); c.restore();
    star(c, 9, -15, 27, 0.2, 0.52); ink(c, '#ffd65c', '#b9822a', 3.5);
    c.fillStyle = '#ff8fb0'; star(c, -27, -25, 9, 0, 0.5); c.fill(); c.fillStyle = '#6cc4ee'; star(c, 33, 22, 8, 0, 0.5); c.fill();
  },
  dress(c) { c.save(); c.translate(-12, -6); c.rotate(-0.15); drawOutfit(c, 'party', 84); c.restore(); c.save(); c.translate(20, 26); drawOutfit(c, 'bowtie', 60); c.restore(); },
  players(c) {
    for (const [x, col] of [[-19, '#ffb547'], [19, '#6cc4ee']]) { c.beginPath(); c.moveTo(x - 21, 36); c.quadraticCurveTo(x - 20, 6, x, 6); c.quadraticCurveTo(x + 20, 6, x + 21, 36); c.closePath(); ink(c, col, L, 3); ell(c, x, -12, 16); ink(c, '#ffe0c2', L, 3); }
  },
  bin(c) {
    c.beginPath(); c.moveTo(-26, -18); c.lineTo(26, -18); c.lineTo(20, 38); c.lineTo(-20, 38); c.closePath(); ink(c, '#c9d4e6', L, 3);
    rr(c, -33, -28, 66, 11, 5); ink(c, '#dfe7f3', L, 3); rr(c, -10, -37, 20, 9, 4); ink(c, '#dfe7f3', L, 3);
    c.strokeStyle = 'rgba(122,85,104,0.5)'; c.lineWidth = 5; for (const x of [-10, 0, 10]) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x * 0.85, 29); c.stroke(); }
  },
  lock(c) {
    c.beginPath(); c.arc(0, -10, 17, PI, 0); c.lineTo(17, 4); c.moveTo(-17, -10); c.lineTo(-17, 4); c.strokeStyle = L; c.lineWidth = 9; c.stroke();
    rr(c, -27, -2, 54, 42, 10); ink(c, '#ffc857', L, 3); heart(c, 0, 18, 10); c.fillStyle = '#fff'; c.fill();
  },
  question(c) {
    c.fillStyle = '#b9a3ae'; c.font = '800 62px ui-rounded, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 0, 4);
  },
};

// Draw any picture by name: an icon, a food or a piece of furniture.
export function drawIcon(ctx, name, size, t = 0) {
  ctx.save();
  if (ICONS[name]) { ctx.scale(size / 100, size / 100); ICONS[name](ctx, t); }
  else if (OUTFIT_ART[name]) drawOutfit(ctx, name, size);
  else if (FOOD_ART[name]) drawFood(ctx, name, size * 0.86);
  else if (THINGS[name] || name === 'ball') drawThingPicture(ctx, name, size, t);
  ctx.restore();
}
