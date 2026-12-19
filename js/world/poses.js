// Every body position a pet can be in. Each pose returns target numbers; the pet glides toward them,
// so any pose blends smoothly into any other. t = seconds in this pose, a = the pet (for walk phase).
export const BASE = {
  bodyX: 0, bodyY: -80, bodyRot: 0, bodyRy: 50,
  headX: 50, headY: -152, headRot: 0, turn: 1,
  hfx: -26, hfy: -5, ffx: 56, ffy: -5, hnx: -44, hny: 0, fnx: 36, fny: 0,
  haunch: 0, tail: 0, ear: 0,
  blink: 0, open: 0, tongue: 0, happy: 0, sleep: 0, lookX: 0.4, lookY: 0,
  sx: 1, sy: 1, spin: 0, pivot: 95, // pivot: how far above the ground it turns when it spins
};
// These jump straight to their value instead of gliding.
export const SNAP = new Set(['spin', 'pivot', 'blink', 'happy', 'sleep']);

const { sin, cos, abs, max, PI } = Math;
const breathe = (t) => sin(t * 2.3) * 1.6;

const SIT = {
  bodyX: -6, bodyY: -76, bodyRot: -0.55, headX: 34, headY: -168,
  hfx: 14, hfy: -5, hnx: -4, hny: 0, ffx: 50, ffy: -5, fnx: 32, fny: 0, haunch: 1,
};
const LIE = {
  bodyX: -12, bodyY: -46, bodyRot: 0.04, bodyRy: 43, headX: 62, headY: -78,
  hfx: -40, hfy: -2, hnx: -26, hny: 0, ffx: 84, ffy: -2, fnx: 100, fny: 0, haunch: 0.75,
};

export const POSES = {
  stand: (t) => ({ bodyY: -80 + breathe(t), headY: -152 + breathe(t + 0.4) * 1.3, tail: sin(t * 7) * 0.16 }),

  walk: (t, a) => {
    const f = a.phase;
    const step = (o) => [sin(f + o) * 24, -max(0, cos(f + o)) * 16];
    const [x0, y0] = step(0);
    const [x1, y1] = step(PI);
    return {
      bodyY: -82 + abs(sin(f)) * 4, bodyRot: sin(f * 2) * 0.025,
      headX: 54, headY: -154 + abs(sin(f + 0.5)) * 5, headRot: sin(f) * 0.035,
      hnx: -44 + x0, hny: y0, fnx: 36 + x1, fny: y1, hfx: -26 + x1, hfy: -5 + y1, ffx: 56 + x0, ffy: -5 + y0,
      tail: sin(f * 1.4) * 0.28, ear: abs(sin(f)) * 0.09,
    };
  },

  hop: (t, a) => {
    const k = max(0, sin(a.phase));
    return {
      bodyY: -80 + (k < 0.1 ? 7 : 0), bodyRot: -0.2 * k + 0.05, headX: 54, headY: -152 - k * 4,
      hnx: -44 - k * 20, hfx: -26 - k * 20, hny: -k * 6, hfy: -5 - k * 6,
      fnx: 36 + k * 16, ffx: 56 + k * 16, fny: -k * 14, ffy: -5 - k * 14, ear: k * 0.28, haunch: 0.45,
    };
  },

  sit: (t) => ({ ...SIT, headY: SIT.headY + breathe(t), tail: sin(t * 5) * 0.2 + 0.5, headRot: sin(t * 0.8) * 0.05 }),
  sitUp: (t) => ({ ...SIT, headRot: -0.16, headX: 30, headY: -170 + breathe(t), lookY: -1, tail: sin(t * 6) * 0.25 + 0.5 }),
  beg: (t) => ({
    ...SIT, bodyRot: -0.85, bodyY: -82, headX: 24, headY: -186 + abs(sin(t * 5)) * 5, headRot: -0.14, lookY: -1,
    fnx: 64, fny: -70 + sin(t * 9) * 8, ffx: 72, ffy: -74 - sin(t * 9) * 8, tail: sin(t * 12) * 0.4 + 0.5, open: 0.25,
  }),
  lie: (t) => ({ ...LIE, bodyY: LIE.bodyY + breathe(t), headY: -84 + breathe(t), tail: sin(t * 3) * 0.14 + 0.9 }),
  sleep: (t) => ({
    ...LIE, bodyRy: 43 + sin(t * 1.7) * 2, headX: 64, headY: -62 + sin(t * 1.7) * 1.5, headRot: 0.08,
    sleep: 1, tail: 1.1, ear: 0.08,
  }),
  eat: (t) => ({
    bodyRot: 0.17, bodyY: -78, headX: 92, headY: -88 + abs(sin(t * 8)) * 5, headRot: 0.2,
    open: abs(sin(t * 8)) * 0.45, lookY: 1, tail: sin(t * 8) * 0.25,
  }),
  drink: (t) => ({
    bodyRot: 0.17, bodyY: -78, headX: 92, headY: -84 + sin(t * 11) * 2, headRot: 0.22, tongue: sin(t * 11) > 0 ? 1 : 0.4,
    lookY: 1, tail: sin(t * 4) * 0.15,
  }),
  chew: (t) => ({ ...POSES.sit(t), open: abs(sin(t * 10)) * 0.4, happy: 1, tail: sin(t * 12) * 0.4 + 0.5 }),
  sniff: (t) => ({
    bodyRot: 0.06, headX: 78, headY: -122 + sin(t * 9) * 2.5, headRot: 0.08 + sin(t * 4) * 0.03, lookX: 1, tail: sin(t * 7) * 0.25,
  }),
  watch: (t) => ({ ...SIT, headX: 42, headY: -160 + breathe(t), headRot: 0.02, lookX: 1, tail: sin(t * 4) * 0.25 + 0.5, ear: sin(t * 2) * 0.05 }),
  joy: (t) => ({
    bodyRot: -0.16, bodyY: -84, headY: -162 + abs(sin(t * 9)) * 6, happy: 1, open: 0.4, tail: sin(t * 16) * 0.5,
    ear: abs(sin(t * 9)) * 0.2, fny: -max(0, sin(t * 9)) * 22, ffy: -5 - max(0, -sin(t * 9)) * 22,
  }),
  cuddle: (t) => ({ ...SIT, happy: 1, headRot: sin(t * 3) * 0.1, headY: -164 + breathe(t), tail: sin(t * 7) * 0.3 + 0.5, ear: 0.1 }),
  air: (t) => ({
    bodyRot: -0.18, headY: -160, hnx: -64, hny: -16, hfx: -48, hfy: -20, fnx: 66, fny: -26, ffx: 82, ffy: -32,
    ear: 0.35, tail: 0.5, open: 0.35,
  }),
  crouch: () => ({ bodyY: -56, headY: -112, headX: 60, bodyRot: 0.1, haunch: 0.7, tail: 0.5, lookX: 1, hnx: -34, hfx: -16 }),
  roll: (t) => ({
    ...LIE, bodyY: -52, headX: 60, headY: -70, happy: 1, tongue: 1,
    hnx: -60, hny: -18 + sin(t * 9) * 10, hfx: -44, hfy: -18 - sin(t * 9) * 10, fnx: 40, fny: -14 - sin(t * 9) * 12, ffx: 60, ffy: -16 + sin(t * 9) * 12,
  }),
  shake: (t) => ({ bodyRot: sin(t * 42) * 0.07, headRot: sin(t * 42 + 1) * 0.24, ear: 0.3 + sin(t * 42) * 0.4, tail: sin(t * 42) * 0.5, happy: 1 }),
  yawn: (t) => ({ ...SIT, headRot: -0.16, open: sin(Math.min(PI, t * 1.8)), sleep: 1, tail: 0.6, ear: 0.14 }),
  stretch: () => ({ bodyRot: 0.3, bodyY: -74, headX: 78, headY: -112, fnx: 84, ffx: 100, happy: 1, tail: -0.5 }),
  peek: (t) => ({ ...SIT, headY: -158, headRot: sin(t * 3) * 0.12, lookX: sin(t * 2), fnx: 70, fny: -86, ffx: 4, ffy: -88 }),
  dig: (t) => ({
    bodyRot: 0.2, bodyY: -74, headX: 84, headY: -96 + sin(t * 14) * 3, headRot: 0.2, lookY: 1, tail: sin(t * 14) * 0.4,
    fnx: 62 + sin(t * 18) * 20, fny: -10 - max(0, cos(t * 18)) * 18, ffx: 74 - sin(t * 18) * 20, ffy: -12 - max(0, -cos(t * 18)) * 18,
  }),
  paw: (t) => ({ ...SIT, happy: 1, open: 0.3, headX: 30, headRot: -0.1, fnx: 96, fny: -104 + sin(t * 6) * 6, tail: sin(t * 12) * 0.4 + 0.5 }),
  dance: (t) => ({
    ...SIT, bodyRot: -0.95 + sin(t * 8) * 0.1, bodyY: -88 + abs(sin(t * 8)) * -8, headX: 16 + sin(t * 8) * 10, headY: -196 + abs(sin(t * 8)) * -8, headRot: sin(t * 8) * 0.2,
    happy: 1, open: 0.35, fnx: 70, fny: -96 + sin(t * 16) * 22, ffx: 40, ffy: -100 - sin(t * 16) * 22, tail: sin(t * 16) * 0.6 + 0.4, ear: abs(sin(t * 8)) * 0.3,
  }),
  tumble: () => ({ ...LIE, bodyY: -52, headX: 46, headY: -74, headRot: 0.3, happy: 1, pivot: 56, hnx: -40, hny: -16, hfx: -26, hfy: -18, fnx: 44, fny: -14, ffx: 56, ffy: -18, tail: 0.7, ear: 0.2 }),
  tilt: (t) => ({ ...SIT, headRot: 0.3 + sin(t * 2) * 0.03, headX: 30, tail: 0.4, ear: 0.15 }),
  crawl: (t, a) => ({ ...LIE, bodyY: -50, headX: 66, headY: -80, hnx: -40 + sin(a.phase) * 16, fnx: 60 - sin(a.phase) * 16, hfx: -26 - sin(a.phase) * 16, ffx: 74 + sin(a.phase) * 16, tail: sin(a.phase) * 0.3 + 0.4 }),
  ride: (t) => ({ ...SIT, pivot: 0, happy: 1, open: 0.45, fnx: 58, fny: -14, ffx: 68, ffy: -18, ear: 0.25, tail: 0.6 + sin(t * 8) * 0.2 }),
  smile: (t) => ({ ...SIT, turn: 0.4, lookX: 0, headX: 24, headY: -170 + breathe(t), open: 0.22, tail: sin(t * 7) * 0.3 + 0.5 }),
  catching: (t, a) => ({ ...POSES.walk(t, a), headRot: -0.2, headY: -162, lookY: -1 }),
};

export function poseTarget(name, t, a) {
  return Object.assign({ ...BASE }, POSES[name](t, a));
}

// A still pose for cards and pictures.
export function portrait(t, act = 'sit') {
  return Object.assign(poseTarget(act, t, { phase: t * 6 }), { turn: 0.6, lookX: 0, blink: t % 3.7 < 0.13 ? 1 : 0 });
}
