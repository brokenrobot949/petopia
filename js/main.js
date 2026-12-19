// Starts the game and keeps it running: loads the save, listens for touches, and moves time forward.
import { World } from './world/world.js';
import { UI } from './ui/ui.js';
import { newState, tick, grow } from './core/rules.js';
import { PLAYERS, players, peek, current, choose, first, load, save, keep } from './core/save.js';
import { BAL } from '../data/balance.js';
import { sleepNow } from './world/activities.js';
import { sparkleGrown } from './world/garden.js';
import * as sound from './audio/sound.js';
import * as voice from './audio/voice.js';

const $ = (id) => document.getElementById(id);

const WISH_LINES = {
  food: (n) => `${n} is hungry!`,
  bath: (n) => `${n} is muddy. Bath time!`,
  play: (n) => `${n} wants to play!`,
  cuddle: (n) => `${n} wants a cuddle.`,
  sleep: (n) => `${n} is sleepy.`,
};

// The garden keeps growing while the game is closed.
const open = (state) => {
  if (state.seen) grow(state, Math.max(0, (Date.now() - state.seen) / 1000));
  return state;
};

const game = {
  state: open(first()),
  world: null,
  ui: null,
  played: 0,       // seconds played since the pets last slept for the night
  bedtime: false,  // the grown-up's timer has run out
  leaving: false,

  say: voice.say,

  changed() {
    this.ui.refresh();
    if (!this.leaving) save(this.state);
  },

  applySettings() {
    const s = this.state.settings;
    sound.setSound(s.sound);
    sound.setMusic(s.music);
    voice.setVoice(s.voice);
  },

  // The room comes alive: called after Play, or after the very first pet is chosen.
  begin() {
    this.world.mode = 'free';
    this.ui.showHud(true);
    this.ui.showTray('main');
    if (this.state.restUntil > Date.now()) this.rest();
  },

  // Let another child play: save, then back to the start screen.
  toStart() {
    if (this.state.pets.length) save(this.state);
    this.ui.onClose = null;
    if (this.ui.sheetOpen) this.ui.closeSheet();
    if (!this.state.pets.length) this.enter(players()[0] || 1);
    else this.world.reset();
    this.played = 0;
    this.bedtime = false;
    sound.setTune('day');
    this.ui.showTray('none');
    this.ui.showHud(false);
    showStart();
  },

  canGoBack: () => players().length > 0,

  // Switch to another child's pets.
  enter(n, fresh = false) {
    choose(n);
    this.state = fresh ? newState() : open(load());
    this.world.reset();
    this.applySettings();
    this.ui.refresh();
  },

  rest() {
    sleepNow(this.world);
    this.ui.showTray('none');
    voice.say('Shh. The pets are sleeping.');
  },

  endRest() {
    this.state.restUntil = 0;
    this.bedtime = false;
    this.played = 0;
    this.world.wakeUp();
    this.changed();
  },

  update(dt) {
    const { world, ui, state } = this;
    const grown = state.pets.length ? grow(state, dt) : [];
    if (grown.length) {
      if (world.place === 'garden') for (const i of grown) sparkleGrown(world, i);
      this.changed();
    }
    if (world.mode === 'free' && !ui.sheetOpen && state.pets.length) {
      this.played += dt;
      const limit = state.settings.sleepyMinutes * 60;
      if (limit && this.played > limit && !this.bedtime && !world.soapParty) {
        this.bedtime = true;
        for (const p of state.pets) p.wish = 'sleep';
        voice.say('The pets are getting sleepy. Time for bed!');
        this.changed();
      }
      if (this.bedtime) {
        if (this.played > limit + 180 && !world.soapParty) world.startSleep();
      } else {
        for (const pet of tick(state, dt)) {
          const a = world.actorOf(pet);
          sound.play(a.voice);
          voice.say(WISH_LINES[pet.wish](pet.name));
          this.changed();
        }
      }
    }
    if (this.bedtime && world.allAsleep() && !state.restUntil) {
      state.restUntil = Date.now() + BAL.restMinutes * 60000;
      ui.showTray('none');
      voice.say('Good night, pets. See you soon!');
      this.changed();
    }
    if (state.restUntil && state.restUntil < Date.now()) this.endRest();
  },
};

voice.init($('caption'));
const world = (game.world = new World($('stage'), game));
game.ui = new UI(game);
world.sayFn = voice.say;
game.applySettings();
game.ui.refresh();

// ---------- touch ----------
// One finger plays at a time. A new finger takes over if the old one is just resting on the glass.
let active = null;
const stage = $('stage');
stage.addEventListener('pointerdown', (e) => {
  if (active && performance.now() - active.moved < 350) return;
  active?.gesture?.up?.();
  const p = world.toWorld(e.clientX, e.clientY);
  active = { id: e.pointerId, moved: performance.now(), x: e.clientX, y: e.clientY, gesture: null };
  try { stage.setPointerCapture(e.pointerId); } catch { /* the finger already lifted */ }
  active.gesture = world.down(p.x, p.y);
});
stage.addEventListener('pointermove', (e) => {
  if (!active || e.pointerId !== active.id) return;
  if (Math.hypot(e.clientX - active.x, e.clientY - active.y) > 3) { active.moved = performance.now(); active.x = e.clientX; active.y = e.clientY; }
  const p = world.toWorld(e.clientX, e.clientY);
  active.gesture?.move?.(p.x, p.y);
});
const lift = (e) => {
  if (!active || e.pointerId !== active.id) return;
  active.gesture?.up?.();
  active = null;
};
stage.addEventListener('pointerup', lift);
stage.addEventListener('pointercancel', lift);
// Pressing and holding a big photo is left alone, so a grown-up can save it.
for (const n of ['contextmenu', 'gesturestart', 'dblclick', 'dragstart']) document.addEventListener(n, (e) => { if (!(n === 'contextmenu' && e.target.closest?.('.bigphoto'))) e.preventDefault(); });

// ---------- start screen ----------
// One card per child, showing their own pets. Before the first pet there is just a big Play button.
const startBtn = $('startbtn');

function showStart() {
  const all = players();
  startBtn.hidden = all.length > 0;
  $('players').hidden = !all.length;
  $('players').replaceChildren(...game.ui.playerCards(all.map((n) => ({ n, pets: peek(n).pets })), begin, all.length < PLAYERS.length ? () => {
    const n = PLAYERS.find((p) => !all.includes(p));
    game.enter(n, true);
    begin();
  } : null));
  $('start').hidden = false;
}

const begin = (n = current()) => {
  if ($('start').hidden) return;
  if (n !== current()) game.enter(n);
  sound.start();
  sound.play('buy');
  keep();
  $('start').hidden = true;
  if (game.state.pets.length) {
    game.begin();
    if (!(game.state.restUntil > Date.now())) voice.say('Welcome back! The pets missed you.');
  } else game.ui.openAdopt(true);
};
startBtn.addEventListener('pointerup', () => begin());
startBtn.addEventListener('click', () => begin());
showStart();

// ---------- clock ----------
let last = performance.now();
const pace = { n: 0, sum: 0 };

// If the tablet can't keep up, draw with slightly fewer pixels instead of moving in jerks.
function watchPace(ms) {
  if (ms > 250) return; // the game was in the background
  pace.n++;
  pace.sum += ms;
  if (pace.n < 120) return;
  if (pace.sum / pace.n > 24 && world.dpr > 1) {
    world.sharpness = Math.max(1, world.dpr - 0.35);
    world.resize();
  }
  pace.n = pace.sum = 0;
}

function frame(now) {
  watchPace(now - last);
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  world.update(dt);
  game.update(dt);
  world.draw();
  game.ui.frame(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

const autosave = () => { if (!game.leaving && game.state.pets.length) save(game.state); };

let resizing = 0;
addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => world.resize(), 80); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    autosave();
    sound.pause();
    voice.hush();
  } else {
    last = performance.now();
    sound.resume();
  }
});
setInterval(() => { if (!document.hidden) autosave(); }, 15000);

// ---------- offline play ----------
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

if (['localhost', '127.0.0.1'].includes(location.hostname)) window.petopia = game; // for testing only
