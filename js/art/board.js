// The chalkboard for the learning moments. What is written on it changes, so js/world/learn.js hands that over as `show`.
import { ell, rr, ink, star } from './draw.js';

const L = '#7a5568';
export const CHALK = { one: '#ffb9cb', two: '#a9ddff', answer: '#ffe58a', plain: '#fdf9ee' };
export const FONT = 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';

export const BOARD = {
  x: 70, y: 750, hit: [-374, -634, 374, 0],
  back(ctx, s, t) {
    // Easel legs
    for (const x of [-250, 250]) { ctx.save(); ctx.translate(x, -140); ctx.rotate(x > 0 ? -0.1 : 0.1); rr(ctx, -13, 0, 26, 144, 8); ink(ctx, '#c98a52', L, 4); ctx.restore(); }
    rr(ctx, -374, -634, 748, 516, 30); ink(ctx, '#e2a765', L, 5);
    rr(ctx, -350, -610, 700, 462, 18); ink(ctx, '#3f7767', '#2f5a50', 3);
    // Old chalk dust, so it doesn't look brand new
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (const [x, y, w, r] of [[-180, -480, 150, -0.2], [150, -300, 190, 0.12], [40, -540, 120, -0.05], [-120, -240, 130, 0.15]]) { ell(ctx, x, y, w, 30, r); ctx.fill(); }
    // The ledge, with chalk on it
    rr(ctx, -340, -142, 680, 20, 9); ink(ctx, '#c98a52', L, 3.5);
    for (const [x, c, w] of [[-250, CHALK.one, 50], [-184, CHALK.two, 40], [205, CHALK.answer, 46]]) { rr(ctx, x, -154, w, 14, 6); ink(ctx, c, 'rgba(90,58,78,0.45)', 2); }
    rr(ctx, 270, -168, 54, 27, 7); ink(ctx, '#8d7fd6', L, 3); rr(ctx, 270, -150, 54, 10, 4); ink(ctx, '#f3ead9', L, 2);
    s.show?.(ctx, t);
  },
};

export function chalk(ctx, text, x, y, size, color = CHALK.plain) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// A star for every question in the lesson, filled in as they are answered.
export function drawStars(ctx, done, all, pop = 0) {
  for (let i = 0; i < all; i++) {
    const x = (i - (all - 1) / 2) * 64;
    const now = i === done - 1 ? 1 + Math.sin(Math.min(1, pop) * Math.PI) * 0.7 : 1;
    star(ctx, x, -578, 23 * now, 0, 0.52);
    if (i < done) ink(ctx, '#ffd65c', '#ffffff', 2.5); else { ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(253,249,238,0.55)'; ctx.lineWidth = 4; ctx.stroke(); }
  }
}
