// Small drawing helpers shared by every picture in the game. Everything is drawn in code, so there
// are no image files to load and anything can be recolored or animated.
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (list) => list[Math.floor(Math.random() * list.length)];

const shades = new Map();
const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// Lighten (amount > 0) or darken (amount < 0) a #rrggbb color.
export function shade(hex, amount) {
  const key = hex + amount;
  let out = shades.get(key);
  if (!out) {
    const to = amount > 0 ? 255 : 30;
    const k = Math.abs(amount);
    out = '#' + parts(hex).map((v) => Math.round(v + (to - v) * k).toString(16).padStart(2, '0')).join('');
    shades.set(key, out);
  }
  return out;
}

export function rgba(hex, a) {
  const [r, g, b] = parts(hex);
  return `rgba(${r},${g},${b},${a})`;
}

export function ell(ctx, x, y, rx, ry = rx, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, TAU);
}

// Rounded rectangle path (written out because older tablets lack ctx.roundRect).
export function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Paint the current path with a soft outline around the outside.
export function ink(ctx, fill, line, lw = 4) {
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = lw * 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

export function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  ctx.closePath();
}

export function star(ctx, x, y, r, rot = 0, inner = 0.5, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / points;
    const d = i % 2 ? r * inner : r;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
}
