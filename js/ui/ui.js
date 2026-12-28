// Buttons, trays and cards on top of the room. Big pictures first, words second.
import { drawIcon } from '../art/icons.js';
import { drawPet } from '../art/pet.js';
import { drawWord } from '../art/words.js';
import { portrait } from '../world/poses.js';
import { ITEMS, FOODS, SEEDS } from '../../data/items.js';
import { OUTFITS } from '../../data/outfits.js';
import { TRICKS } from '../../data/tricks.js';
import { SPECIES, COLLARS, NAMES } from '../../data/pets.js';
import { PLACES, isPlace, SEASONS } from '../../data/places.js';
import { BAL } from '../../data/balance.js';
import { SUMS } from '../../data/learn.js';
import { LINES, PET_LINES, coins, need as needCoins, caught as treatsCaught, kind as petKind, favorite, needsHearts } from '../../data/lines.js';
import { adoptPrice, adopt, playing, choosePlaying, menu, buy, buyOutfit, wear, knows, heartsOf, finishTreats, LEARN } from '../core/rules.js';
import { backupFile, readBackup, save, wipe, current, players, peek } from '../core/save.js';
import * as photos from '../core/photos.js';
import { Treats } from '../games/treats.js';
import { tuck } from '../world/activities.js';
import { plantSeed } from '../world/garden.js';
import { startTrick } from '../world/tricks.js';
import { answerLearn, repeat } from '../world/learn.js';
import { BASES } from '../world/world.js';
import { THINGS } from '../art/things.js';
import { drawPostcard } from '../art/places.js';
import * as sound from '../audio/sound.js';

const TABS = [...PLACES.map((p) => [p.id, p.icon, p.id === 'forest' ? 'Forest' : p.name]), ['clothes', 'dress', 'Dress up']];
const TRICK_POSE = { sit: 'sit', paw: 'paw', spin: 'joy', roll: 'tumble', flip: 'air', dance: 'dance' };

const $ = (id) => document.getElementById(id);

function el(tag, cls, ...kids) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
}

// A picture drawn at the size it is shown.
function pic(name, size = 100, draw = drawIcon) {
  const c = document.createElement('canvas');
  const d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d;
  c.className = 'pic';
  c.setAttribute('aria-hidden', 'true');
  const x = c.getContext('2d');
  x.scale(d, d);
  x.translate(size / 2, size / 2);
  draw === drawIcon ? drawIcon(x, name, size) : draw(x, name, size);
  return c;
}

// Taps that work for small fingers: the press may slide a little, and other fingers are ignored.
function onTap(node, fn) {
  let id = null;
  // A button inside a card takes the tap for itself.
  node.addEventListener('pointerdown', (e) => { if (e.inButton && e.inButton !== node) return; e.inButton = node; id = e.pointerId; node.classList.add('down'); });
  const clear = () => { id = null; node.classList.remove('down'); };
  node.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    clear();
    const r = node.getBoundingClientRect();
    if (e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20) fn(e);
  });
  node.addEventListener('pointercancel', clear);
  node.addEventListener('click', (e) => { if (e.detail === 0 && !e.inButton) { e.inButton = node; fn(e); } }); // keyboard
  return node;
}

function button(icon, label, fn, cls = '') {
  const b = el('button', `btn ${cls}`, pic(icon), label ? el('span', 'label', label) : null);
  b.type = 'button';
  b.dataset.icon = icon;
  b.setAttribute('aria-label', label || icon);
  return fn ? onTap(b, () => { sound.play('tap'); fn(); }) : b;
}

export class UI {
  constructor(game) {
    this.game = game;
    this.shown = 0;
    this.trayName = 'none';
    this.anims = new Map(); // live pet pictures inside cards
    this.t = 0;

    this.coins = $('coins');
    this.coins.append(pic('coin', 60), (this.count = el('b', '', '0')));
    onTap(this.coins, () => this.say(coins(this.game.state.coins)));
    $('corner').append(button('shop', 'Shop', () => this.openShop()), button('pets', 'Pets', () => this.openPets()),
      (this.placeBtn = el('div')), button('camera', 'Photo', () => this.world.startPhoto()));
    this.setupGear();
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.canClose) this.closeSheet(); });
  }

  get world() { return this.game.world; }
  get state() { return this.game.state; }
  say(text, o) { this.game.say(text, o); }

  // ---------- coins ----------

  refresh() {
    const flying = this.world.particles.filter((p) => p.type === 'coin').length;
    this.shown = Math.max(0, this.state.coins - flying);
    this.showCoins();
    this.showPlace();
    const wanted = new Set(playing(this.state).map((p) => p.wish || (p.idea > 0 ? 'learn' : null)));
    for (const b of $('tray').querySelectorAll('[data-kind]')) b.classList.toggle('wanted', wanted.has(b.dataset.kind));
    const cheapest = Math.min(adoptPrice(this.state) ?? Infinity, ...ITEMS.filter((i) => !this.state.owned.includes(i.id) && this.unlocked(i)).map((i) => i.price));
    $('corner').firstChild.classList.toggle('wanted', this.state.pets.length > 0 && this.state.coins >= cheapest);
  }

  unlocked(item) { return !item.needs || this.state.owned.includes(item.needs); }

  // The button that goes somewhere else. It appears once there is a garden, and becomes a map once there is more.
  get placesOwned() { return this.state.owned.filter(isPlace); }

  showPlace() {
    const n = this.placesOwned.length;
    const to = !n ? null : n > 1 ? 'map' : this.world.place === 'room' ? 'garden' : 'home';
    if (this.placeTo === to) return;
    this.placeTo = to;
    this.placeBtn.replaceChildren(...(to ? [button(to, { map: 'Map', home: 'Inside', garden: 'Garden' }[to], () => this.wayOut())] : []));
  }

  // Leave this place: straight through the door when there is only one way to go, else choose on the map.
  wayOut() {
    if (this.placesOwned.length > 1) { if (this.world.calm) this.openMap(); } else this.world.goTo(this.world.place === 'room' ? 'garden' : 'room');
  }

  // A postcard of every place. One that isn't bought yet shows its price and leads to the shop.
  openMap() {
    const { state, world } = this;
    sound.play('tap');
    const grid = el('div', 'map', ...PLACES.map((p) => {
      const mine = p.id === 'room' || state.owned.includes(p.id);
      const here = p.id === world.place;
      const c = el('canvas', 'postcard');
      const d = Math.min(2, devicePixelRatio || 1);
      c.width = 300 * d;
      c.height = 176 * d;
      const x = c.getContext('2d');
      x.scale(d, d);
      drawPostcard(x, p.id, BASES[p.id], THINGS, 300, 176, world.season);
      const card = el('button', `spot ${mine ? '' : 'locked'} ${here ? 'here' : ''}`, c, el('b', '', p.name), here ? el('span', 'youare', pic('pets', 44)) : mine ? null : el('span', 'lockup', pic('lock', 34), this.price(ITEMS.find((i) => i.id === p.id).price)));
      card.dataset.place = p.id;
      return onTap(card, () => {
        sound.play('tap');
        if (!mine) { this.openShop(null, p.id); return; }
        this.closeSheet();
        if (!here) world.goTo(p.id);
      });
    }));
    this.openSheet(grid, { title: 'Where shall we go?', cls: 'wide' });
    this.say(LINES.whereTo);
  }

  showCoins() { this.count.textContent = this.shown; }

  coinLanded() {
    this.shown = Math.min(this.state.coins, this.shown + 1);
    this.showCoins();
    this.coins.classList.remove('bump');
    void this.coins.offsetWidth;
    this.coins.classList.add('bump');
  }

  coinSpot() {
    const r = this.coins.firstChild.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  // ---------- trays ----------

  showHud(on) { document.body.classList.toggle('playing', on); }

  showTray(name) {
    this.trayName = name;
    if (name !== 'tricks' && this.world.lesson) { const { a } = this.world.lesson; this.world.lesson = null; a.run(null); }
    const tray = $('tray');
    tray.replaceChildren();
    this.tidyPics();
    tray.hidden = name === 'none';
    tray.classList.remove('answered');
    // No shopping in the middle of a bath, a game or a nap.
    document.body.classList.toggle('hushed', ['none', 'sleep', 'learn'].includes(name));
    const add = (b, kind) => { if (kind) b.dataset.kind = kind; tray.append(b); return b; };
    const back = () => add(button('back', '', () => this.showTray('main'), 'small'));
    const w = this.world;
    if (name === 'main') {
      add(button('food', 'Food', () => this.openFood()), 'food');
      add(button('bath', 'Bath', () => w.startBath()), 'bath');
      add(button('play', 'Play', () => this.showTray('play')), 'play');
      add(button('sleep', 'Sleep', () => w.startSleep()), 'sleep');
      add(button('vet', 'Vet', () => w.startVet()), 'vet');
      if (this.state.settings.learn !== 'off') add(button('learn', 'Learn', () => w.startLearn()), 'learn');
    } else if (name === 'learn') {
      add(button('back', '', () => w.stopLearn(), 'small'));
      const q = w.learn?.q;
      for (const c of q ? q.choices : [0, 0, 0]) add(this.answerButton(q, c));
      add(button('listen', '', () => repeat(w), 'small')).setAttribute('aria-label', 'Say it again');
    } else if (name === 'food') {
      back();
      if (!w.actors.includes(this.diner)) this.diner = w.helper('food');
      add(this.dinerButton(this.diner));
      for (const id of menu(this.diner.pet)) this.draggable(add(button(id, FOODS.find((f) => f.id === id).name, null)), id, this.foodDrag(id));
    } else if (name === 'play') {
      back();
      add(button('bubbles', 'Bubbles', () => { if (!w.soapParty) w.startBubbles(); this.showTray('main'); }));
      add(button('treats', 'Treats', () => this.startTreats()));
      if (w.ball) add(button('ball', 'Ball', () => { this.showTray('main'); this.tossBall(); }));
      add(button('tricks', 'Tricks', () => { this.student = w.helper('play'); this.showTray('tricks'); this.say(PET_LINES.trick, { name: this.student.pet.name }); }));
    } else if (name === 'tricks') {
      back();
      if (!w.actors.includes(this.student)) this.student = w.helper('play');
      for (const t of TRICKS) add(this.trickButton(this.student, t));
    } else if (name === 'seeds') {
      back();
      for (const s of SEEDS) add(button(s.id, s.name, () => { plantSeed(w, this.plot, s.id); this.showTray('main'); }));
    } else if (name === 'sleep') {
      this.draggable(add(button('blanket', 'Blanket', null)), 'blanket', this.blanketDrag());
      add(button('sun', 'Wake up', () => w.wakeUp()));
    }
    this.refresh();
  }

  // ---------- answers at the chalkboard ----------

  // A big number, or the picture of a word. Before the first question the places are kept empty.
  answerButton(q, c) {
    const b = el('button', `btn answer ${q ? '' : 'empty'}`, !q ? null : q.kind === 'adding' ? el('b', '', String(c)) : pic(c, 130, drawWord));
    b.type = 'button';
    b.dataset.answer = c;
    b.setAttribute('aria-label', String(c));
    return q ? onTap(b, () => answerLearn(this.world, c)) : b;
  }

  // how: tried (not this one), glow (have a look at this one) or right.
  markAnswer(choice, how) {
    const b = $('tray').querySelector(`[data-answer="${choice}"]`);
    if (!b) return;
    b.classList.remove(how);
    void b.offsetWidth; // so that it shakes again
    b.classList.add(how);
    if (how === 'right') $('tray').classList.add('answered');
  }

  hideAnswers() { for (const b of $('tray').querySelectorAll('.answer')) b.classList.add('empty'); }

  // ---------- food ----------

  // Every pet has its own menu. The tray shows whose it is; tapping another pet shows theirs instead.
  openFood(a = this.world.helper('food')) {
    this.diner = this.world.selected = a;
    this.showTray('food');
    this.say(PET_LINES.menu, { name: a.pet.name });
  }

  // The face of the pet about to be fed. Tapping it goes round to the next pet.
  dinerButton(a) {
    const { actors } = this.world;
    const b = el('button', 'btn diner', this.petPic(() => a.pet, 120, () => 'beg', true));
    b.type = 'button';
    b.setAttribute('aria-label', `Food for ${a.pet.name}`);
    return onTap(b, () => {
      const next = actors[(actors.indexOf(a) + 1) % actors.length];
      sound.play(next.voice);
      this.openFood(next);
    });
  }

  openSeeds(i) {
    this.plot = i;
    this.world.things[`plot${i}`].wig = 1;
    this.showTray('seeds');
    this.say(LINES.plant);
  }

  // ---------- tricks ----------

  // The pet itself, doing the trick, with a star for every try so far.
  trickButton(a, t) {
    const { pet } = a;
    const open = heartsOf(pet) >= t.hearts;
    const known = knows(pet, t.id);
    const c = el('canvas', 'pic');
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = 100 * d;
    const x = c.getContext('2d');
    x.scale(d, d);
    x.translate(t.id === 'roll' ? 52 : 48, { roll: 78, flip: 86 }[t.id] || 94);
    if (t.id === 'spin' || t.id === 'flip') { // an arrow going round
      x.beginPath();
      if (t.id === 'spin') x.ellipse(2, -12, 43, 13, 0, -0.3, Math.PI + 0.3); else x.ellipse(0, -44, 43, 44, 0, Math.PI * 1.02, Math.PI * 1.75);
      x.strokeStyle = '#ffb547'; x.lineWidth = 7; x.lineCap = 'round'; x.stroke();
    }
    const k = t.id === 'flip' ? 0.27 : 0.3;
    x.scale(k, k);
    drawPet(x, a.look, { ...portrait(0.35, TRICK_POSE[t.id]), spin: t.id === 'roll' ? 2.6 : t.id === 'flip' ? -0.7 : 0 }, { collar: pet.collar });
    const b = button('tricks', t.name, null, `trick ${open ? '' : 'locked'} ${known ? 'known' : ''}`);
    b.firstChild.replaceWith(c);
    const tries = pet.tricks[t.id] || 0;
    b.append(open ? el('span', 'pips', ...[0, 1, 2].map((i) => el('i', i < tries ? 'on' : ''))) : el('span', 'needs', pic('cuddle', 22), String(t.hearts)));
    return onTap(b, () => {
      if (!open) { sound.play('no'); this.say(needsHearts(t.hearts), { name: pet.name }); return; }
      sound.play('tap');
      startTrick(this.world, a, t.id);
    });
  }

  // Another pet was tapped: feed or teach that one instead.
  picked(a) {
    if (this.trayName === 'food' && a !== this.diner) { this.openFood(a); return; }
    if (this.trayName !== 'tricks' || a === this.student) return;
    this.student = a;
    this.showTray('tricks');
  }

  trickDone() { if (this.trayName === 'tricks') this.showTray('tricks'); }

  // Things picked up from the tray follow the finger as a floating picture.
  draggable(node, icon, hooks) {
    node.addEventListener('pointerdown', (e) => {
      if (this.ghost) return;
      node.setPointerCapture(e.pointerId);
      const ghost = (this.ghost = pic(icon, 110));
      ghost.classList.add('ghost');
      document.body.append(ghost);
      const from = { x: e.clientX, y: e.clientY };
      let far = false;
      const at = (ev) => {
        // Held a little above the finger so it can be seen.
        const p = { x: ev.clientX, y: ev.clientY - 46 };
        ghost.style.transform = `translate(${p.x - 55}px, ${p.y - 55}px)`;
        return this.world.toWorld(p.x, p.y);
      };
      at(e);
      sound.play('tap');
      const move = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        const p = at(ev);
        if (!far && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 14) { far = true; hooks.start(p); }
        if (far) hooks.move(p);
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        node.removeEventListener('pointermove', move);
        node.removeEventListener('pointerup', end);
        node.removeEventListener('pointercancel', end);
        ghost.remove();
        this.ghost = null;
        const r = $('tray').getBoundingClientRect();
        const home = ev.type === 'pointercancel' || (ev.clientY - 46 > r.top && ev.clientX > r.left && ev.clientX < r.right);
        if (far) hooks.end(at(ev), home); else if (ev.type !== 'pointercancel') hooks.tap();
      };
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerup', end);
      node.addEventListener('pointercancel', end);
    });
    node.addEventListener('click', (e) => { if (e.detail === 0) hooks.tap(); });
  }

  foodDrag(id) {
    const w = this.world;
    const done = () => { if (this.trayName === 'food') this.showTray('main'); };
    return {
      start: (p) => w.holdFood(id, p.x, p.y, this.diner),
      move: (p) => w.moveFood(p.x, p.y),
      end: (p, home) => { w.moveFood(p.x, p.y); w.dropFood(home); if (!home) done(); },
      tap: () => { const a = w.actors.includes(this.diner) && w.free(this.diner) ? this.diner : w.helper('food'); w.tossFood(id, a.x + (a.x > 0 ? -1 : 1) * 190, 330, a); done(); },
    };
  }

  blanketDrag() {
    const w = this.world;
    const near = (p) => w.actors.filter((a) => a.wantsTuck && !a.blanket)
      .map((a) => ({ a, d: Math.hypot(a.x - p.x, a.y - 60 - p.y) })).sort((x, y) => x.d - y.d)[0];
    return {
      start() {}, move() {},
      end: (p) => { const n = near(p); if (n && n.d < 230) tuck(w, n.a); },
      tap: () => { const n = near({ x: 0, y: 700 }); if (n) tuck(w, n.a); else this.say('Wait for them to lie down.', { quiet: true }); },
    };
  }

  tossBall() {
    const b = this.world.ball;
    if (b.carrier || b.held) return;
    const v = Math.random() < 0.5 ? -1 : 1;
    const g = this.world.grabBall(b.x, b.y - 30);
    g.up();
    b.vx = v * 520;
    b.vz = 720;
  }

  // Tapping a pet's thought bubble does what it wishes for.
  grant(kind, a) {
    const w = this.world;
    if (kind === 'food') { sound.play('tap'); this.openFood(a); } else if (kind === 'play') { sound.play('tap'); this.showTray(kind); } else if (kind === 'bath') w.startBath(a);
    else if (kind === 'sleep') w.startSleep(a);
    else if (kind === 'vet') w.startVet(a);
    else if (kind === 'learn') { sound.play('tap'); w.startLearn(a); }
    else { sound.play(a.voice); this.say(PET_LINES.rub, { name: a.pet.name }); }
  }

  // ---------- treat game ----------

  startTreats() {
    const w = this.world;
    if (!w.calm) return;
    const a = w.helper('play');
    w.selected = a;
    a.run(null);
    this.showTray('none');
    w.cam = { x: 0, y: w.view.y0 + w.view.h / 2, z: 1 };
    w.treats = new Treats(w, a, (caught) => this.endTreats(a, caught));
    w.mode = 'game';
    this.say(LINES.catchTreats);
  }

  endTreats(a, caught) {
    const w = this.world;
    const r = finishTreats(this.state, caught);
    sound.play('fanfare');
    for (let i = 0; i < r.coins; i++) w.flyCoin(w.treats.x, w.treats.ground - 260, i * 0.12);
    this.game.changed();
    this.say([treatsCaught(caught), ...(r.best && caught > 5 ? [LINES.bestEver] : [])], { name: a.pet.name });
    const card = el('div', 'result', el('div', 'big', String(caught)), pic('treats', 130),
      el('div', 'earned', pic('coin', 46), el('b', '', `+${r.coins}`)),
      button('yes', '', () => {
        this.closeSheet();
        w.mode = 'free';
        w.treats = null;
        this.showTray('main');
        w.reward(a, 'play');
      }, 'go'));
    this.openSheet(card, { close: false, cls: 'narrow' });
  }

  // ---------- cards ----------

  openSheet(content, { close = true, cls = '', title = '', onClose = null, purse = false } = {}) {
    this.onClose = onClose;
    this.canClose = close;
    const panel = el('div', `panel ${cls}`, title ? el('h2', '', title) : null, content);
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', title || 'PETopia');
    if (purse) panel.append(el('div', 'purse', pic('coin', 44), el('b', '', String(this.state.coins))));
    if (close) panel.append(button('close', '', () => this.closeSheet(), 'small close'));
    $('sheet').replaceChildren(panel);
    $('sheet').hidden = false;
    this.tidyPics();
  }

  closeSheet() {
    $('sheet').hidden = true;
    $('sheet').replaceChildren();
    this.tidyPics();
    this.canClose = false;
    const f = this.onClose;
    this.onClose = null;
    f?.();
  }

  get sheetOpen() { return !$('sheet').hidden; }

  // Forget the live pictures that are no longer on the screen.
  tidyPics() { for (const c of this.anims.keys()) if (!c.isConnected) this.anims.delete(c); }

  // A live picture of a pet. `look` is read every frame, so colors can change while it is showing.
  // close: only the head and shoulders.
  petPic(look, size = 190, act = () => 'sit', close = false) {
    const c = document.createElement('canvas');
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = c.height = size * d;
    c.className = 'petpic';
    const x = c.getContext('2d');
    const o = Math.random() * 9;
    let drawn = 0;
    this.anims.set(c, (t) => {
      const l = look();
      const asleep = act() === 'sleep';
      if (asleep && drawn > 0 && t - drawn < 0.12) return; // a sleeping pet hardly moves, so there can be many of them
      drawn = asleep ? t : 0;
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, size, size);
      const tall = l.wear?.head ? 385 : l.species === 'bunny' ? 375 : 320; // leave room for long ears and hats
      const s = close ? size / (tall * 0.72) : size / (asleep ? 350 : tall);
      if (close) x.translate(size / 2 - 28 * s, size + 78 * s); else x.translate(size / 2 - (asleep ? 26 : 12) * s, size * 0.94);
      x.scale(s, s);
      drawPet(x, { species: l.species, coat: SPECIES[l.species].coats[l.coat] }, portrait(t + o, act()), { collar: l.collar, wear: asleep ? { ...l.wear, face: null } : l.wear, blanket: asleep ? '#8fb8ff' : null, t: t + o });
    });
    return c;
  }

  frame(dt) {
    this.t += dt;
    for (const fn of this.anims.values()) fn(this.t);
  }

  hearts(n) {
    const row = el('div', 'hearts');
    for (let i = 0; i < 5; i++) row.append(pic(i < n ? 'cuddle' : 'heartEmpty', 30));
    row.setAttribute('aria-label', `${n} of 5 hearts`);
    return row;
  }

  price(n) { return el('span', 'price', pic('coin', 30), String(n)); }

  // ---------- shop ----------

  // Too expensive for now: say how many more coins.
  need(price) {
    this.say(needCoins(price - this.state.coins));
    sound.play('no');
  }

  tabs(now) {
    return el('div', 'tabs', ...TABS.map(([id, icon, name]) => {
      const b = el('button', `tab ${id === now ? 'on' : ''}`, pic(icon, 64), el('b', '', name));
      return onTap(b, () => { sound.play('tap'); if (id === 'clothes') this.openWardrobe(); else this.openShop(null, id); });
    }));
  }

  openShop(picked = null, tab = this.world.place) {
    const { state } = this;
    const grid = el('div', 'grid');
    const need = (n) => this.need(n);
    const petCost = adoptPrice(state);
    if (petCost !== null && tab === 'room') {
      const ok = state.coins >= petCost;
      const card = el('button', `card newpet ${ok ? 'ok' : ''}`, pic('pets', 100), el('b', '', 'New Pet'), this.price(petCost));
      onTap(card, () => (ok ? this.openAdopt() : need(petCost)));
      grid.append(card);
    }
    for (const item of ITEMS.filter((i) => i.tab === tab)) {
      const mine = state.owned.includes(item.id);
      const open = this.unlocked(item);
      const ok = !mine && open && state.coins >= item.price;
      const on = picked === item.id;
      const card = el('button', `card ${mine ? 'mine' : ok ? 'ok' : ''} ${on ? 'picked' : ''}`, pic(item.id, 120), el('b', '', item.name),
        mine ? el('span', 'price got', pic('yes', 26)) : !open ? el('span', 'price', pic('lock', 30)) : on ? el('span', 'price take', pic('yes', 30), String(item.price)) : this.price(item.price));
      card.dataset.item = item.id;
      onTap(card, () => {
        if (mine) { sound.play('tap'); this.say(item.say); return; }
        if (!open) { sound.play('no'); this.say(LINES[`${item.needs}First`]); return; }
        if (!ok) { need(item.price); return; }
        if (!on) { sound.play('tap'); this.say(item.say); this.openShop(item.id, tab); return; }
        buy(state, item.id);
        sound.play('buy');
        this.closeSheet();
        this.world.addThing(item.id);
        this.game.changed();
      });
      grid.append(card);
    }
    this.openSheet(el('div', 'stack', this.tabs(tab), grid), { title: 'Shop', cls: 'wide', purse: true });
  }

  // ---------- dressing up ----------

  openWardrobe(pet = this.world.selected.pet, picked = null) {
    const { state } = this;
    const grid = el('div', 'grid clothes');
    let joy = 0;
    for (const o of OUTFITS) {
      const mine = state.clothes.includes(o.id);
      const ok = mine || state.coins >= o.price;
      const on = picked === o.id;
      const worn = pet.wear[o.slot] === o.id;
      const card = el('button', `card ${mine ? 'mine' : ok ? 'ok' : ''} ${on ? 'picked' : ''} ${worn ? 'worn' : ''}`, pic(o.id, 96),
        mine ? el('span', `price ${worn ? 'got' : 'off'}`, worn ? pic('yes', 26) : null) : on ? el('span', 'price take', pic('yes', 30), String(o.price)) : this.price(o.price));
      card.dataset.outfit = o.id;
      card.setAttribute('aria-label', o.name);
      onTap(card, () => {
        if (!mine && !ok) { this.need(o.price); return; }
        if (!mine && !on) { sound.play('tap'); this.say(o.say); this.openWardrobe(pet, o.id); return; }
        if (!mine) { buyOutfit(state, o.id); sound.play('buy'); } else sound.play('pop');
        if (wear(state, pet, o.id)) { this.say(PET_LINES.lovely, { name: pet.name }); this.glad = this.t + 1.4; }
        this.game.changed();
        this.openWardrobe(pet);
      });
      grid.append(card);
    }
    // Trying on: a picked outfit shows on the pet before it is bought.
    const trying = OUTFITS.find((o) => o.id === picked);
    const look = () => (trying ? { ...pet, wear: { ...pet.wear, [trying.slot]: trying.id } } : pet);
    const others = playing(state).length < 2 ? null : el('div', 'heads', ...playing(state).map((p) => onTap(
      el('button', `head ${p === pet ? 'on' : ''}`, this.petPic(() => p, 90)), () => { sound.play(SPECIES[p.species].sound); this.world.selected = this.world.actorOf(p); this.openWardrobe(p); })));
    this.openSheet(el('div', 'stack', this.tabs('clothes'), el('div', 'wardrobe',
      el('div', 'model', this.petPic(look, 270, () => (this.t < (this.glad || 0) ? 'joy' : 'sit')), el('b', 'name', pet.name), others), grid)), { title: 'Dress up', cls: 'wide', purse: true });
  }

  // ---------- pets ----------

  openPets() {
    const { state } = this;
    const row = el('div', 'petrow');
    const napping = state.pets.filter((p) => !playing(state).includes(p));
    for (const p of playing(state)) {
      let joy = 0;
      const card = el('div', 'petcard', this.petPic(() => p, 190, () => (this.t < joy ? 'joy' : 'sit')),
        el('b', 'name', p.name), this.hearts(heartsOf(p)),
        el('div', 'fav', pic('cuddle', 24), pic(p.foundFavorite ? p.favorite : 'question', 44)),
        button('dress', '', () => this.openWardrobe(p), 'small'));
      onTap(card, () => {
        joy = this.t + 1.4;
        sound.play(SPECIES[p.species].sound);
        this.world.selected = this.world.actorOf(p);
        const food = FOODS.find((f) => f.id === p.favorite);
        this.say(p.foundFavorite ? favorite(food) : PET_LINES.secretFood, { name: p.name });
      });
      row.append(card);
    }
    // Once the room is full, a second row shows who is napping, and the way to swap them.
    const second = state.pets.length < BAL.roomMax ? null : el('div', 'petrow second');
    if (napping.length) {
      const nap = el('button', 'naps', pic('swap', 80), ...napping.slice(0, 5).map((p) => this.petPic(() => p, 120, () => 'sleep')), napping.length > 5 ? el('b', '', `+${napping.length - 5}`) : null);
      nap.setAttribute('aria-label', 'Choose who is playing');
      second.append(onTap(nap, () => { sound.play('tap'); this.openTeam(); }));
    }
    const cost = adoptPrice(state);
    if (cost !== null) {
      const ok = state.coins >= cost;
      const card = el('button', `petcard add ${ok ? 'ok' : ''}`, pic('pets', 110), el('b', 'name', 'New Pet'), this.price(cost));
      onTap(card, () => {
        if (ok) this.openAdopt();
        else { sound.play('no'); this.say(needCoins(cost - state.coins)); }
      });
      (second || row).append(card);
    }
    this.openSheet(el('div', 'stack', row, second?.childNodes.length ? second : null, el('div', 'bottom low', button('album', 'Photos', () => this.openAlbum(), 'small'), button('players', 'Players', () => this.game.toStart(), 'small'))), { title: 'My Pets', cls: 'wide' });
  }

  // Who is out playing, and who naps in the pet house. Tapping a pet swaps it over.
  // fresh: a pet that was adopted just now, while the room was already full.
  openTeam(fresh = null) {
    const { state } = this;
    const chosen = new Set([...playing(state).map((p) => p.id), ...(fresh ? [fresh.id] : [])]);
    const seats = el('div', 'seats');
    const go = button('yes', '', () => {
      choosePlaying(state, [...chosen]);
      this.closeSheet();
      this.world.changeTeam();
      if (fresh && this.world.actorOf(fresh)) this.world.addPet(fresh);
      sound.play(fresh ? 'fanfare' : 'heart');
      this.game.changed();
    }, 'go');
    const cards = [...(fresh ? [fresh] : []), ...playing(state), ...state.pets.filter((p) => p !== fresh && !playing(state).includes(p))].map((p) => {
      let joy = 0;
      const out = () => chosen.has(p.id);
      const card = el('button', 'mate', this.petPic(() => p, 170, () => (!out() ? 'sleep' : this.t < joy ? 'joy' : 'sit')), el('b', 'name', p.name), el('span', 'badge'));
      card.dataset.pet = p.id;
      onTap(card, () => {
        if (out() && chosen.size === 1) { sound.play('no'); this.say(LINES.oneStays); return; }
        if (!out() && chosen.size >= BAL.roomMax) {
          sound.play('no');
          this.say(LINES.roomFull);
          seats.classList.remove('nudge');
          void seats.offsetWidth;
          seats.classList.add('nudge');
          return;
        }
        if (out()) { chosen.delete(p.id); sound.play('yawn'); } else { chosen.add(p.id); joy = this.t + 1.4; sound.play(SPECIES[p.species].sound); }
        show();
      });
      return { p, card };
    });
    // One seat for each pet that fits in the room, so it is easy to see when it is full.
    const show = () => {
      seats.replaceChildren(...Array.from({ length: Math.max(BAL.roomMax, chosen.size) }, (_, i) => el('i', i >= BAL.roomMax ? 'over' : i < chosen.size ? 'taken' : '', i < chosen.size ? pic('pets', 44) : null)));
      seats.setAttribute('aria-label', `${chosen.size} of ${BAL.roomMax} playing`);
      for (const { p, card } of cards) {
        const out = chosen.has(p.id);
        card.classList.toggle('out', out);
        card.setAttribute('aria-pressed', out);
        card.lastChild.replaceChildren(pic(out ? 'yes' : 'sleep', 34));
      }
      go.disabled = chosen.size > BAL.roomMax;
    };
    show();
    this.openSheet(el('div', 'stack', el('div', 'seatrow', seats, go), el('div', 'team', ...cards.map((c) => c.card))), { title: 'Who is playing?', cls: 'wide', close: !fresh });
    if (fresh) this.say([PET_LINES.home, LINES.roomFull], { name: fresh.name }); else this.say(LINES.whoPlays);
  }

  openAdopt(first = false) {
    const choice = { species: null, coat: 0, collar: COLLARS[(this.state.nextId - 1) % COLLARS.length] };
    const coats = Object.fromEntries(Object.keys(SPECIES).map((s) => [s, 0]));
    // Another child choosing a first pet may change their mind and go back.
    const back = first && this.game.canGoBack() ? () => this.game.toStart() : null;
    const row = el('div', 'petrow');
    const dots = el('div', 'dots');
    const go = button('yes', '', () => this.openNaming(choice, first), 'go');
    go.disabled = true;
    let joy = 0;
    const showDots = () => {
      dots.replaceChildren(...SPECIES[choice.species].coats.map((c, i) => {
        const d = el('button', `dot ${i === choice.coat ? 'on' : ''}`);
        d.style.background = c.fur;
        d.setAttribute('aria-label', `Color ${i + 1}`);
        return onTap(d, () => { choice.coat = coats[choice.species] = i; sound.play('pop'); showDots(); });
      }));
    };
    for (const [species, s] of Object.entries(SPECIES)) {
      if (first && s.later) continue;
      const card = el('button', 'petcard', this.petPic(() => ({ species, coat: coats[species], collar: choice.collar }), 210, () => (choice.species === species && this.t < joy ? 'joy' : 'sit')), el('b', 'name', s.name));
      card.dataset.species = species;
      onTap(card, () => {
        choice.species = species;
        choice.coat = coats[species];
        joy = this.t + 1.5;
        for (const o of row.children) o.classList.toggle('picked', o === card);
        sound.play(s.sound);
        this.say(petKind(s));
        go.disabled = false;
        showDots();
      });
      row.append(card);
    }
    this.openSheet(el('div', 'stack', row, el('div', 'bottom', dots, go)), { title: 'Choose a pet', close: !first || !!back, cls: 'wide', onClose: back });
    this.say(LINES.whichPet);
  }

  openNaming(choice, first, rename = null) {
    let name = '';
    // No two pets share a name, not even a brother's or sister's.
    const used = new Set([...this.state.pets, ...players().flatMap((n) => peek(n).pets)].map((p) => p.name));
    const grid = el('div', 'names');
    const go = button('yes', '', () => {
      if (rename) { rename.name = name; this.game.changed(); this.openPets(); return; }
      const pet = adopt(this.state, choice.species, choice.coat, name);
      if (!pet) return;
      pet.collar = choice.collar;
      this.closeSheet();
      if (!playing(this.state).includes(pet)) { sound.play('fanfare'); this.game.changed(); this.openTeam(pet); return; }
      sound.play('fanfare');
      this.world.addPet(pet);
      this.game.changed();
      this.say(PET_LINES.home, { name });
      if (first) this.game.begin();
    }, 'go');
    go.disabled = true;
    const input = el('input', 'typed');
    input.maxLength = 12;
    input.placeholder = 'Type a name';
    input.setAttribute('aria-label', 'Type a name');
    input.autocomplete = 'off';
    const choose = (n, node) => {
      name = n;
      go.disabled = !n;
      for (const o of grid.children) o.classList.toggle('on', o === node);
    };
    input.addEventListener('input', () => choose(input.value.trim(), null));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
    const deal = () => {
      // In a very big family the unused names run low. Then a brother's or sister's pet may have the same one.
      const mine = new Set(this.state.pets.map((p) => p.name));
      const unused = NAMES.filter((n) => !used.has(n));
      const pool = (unused.length < 6 ? NAMES.filter((n) => !mine.has(n)) : unused).sort(() => Math.random() - 0.5).slice(0, 6);
      grid.replaceChildren(...pool.map((n) => {
        const b = el('button', 'namebtn', n);
        return onTap(b, () => { input.value = ''; choose(n, b); sound.play('pop'); this.say(null, { name: n }); });
      }));
    };
    deal();
    const side = el('div', 'stack', grid, el('div', 'bottom', button('dice', '', () => { deal(); choose(input.value.trim(), null); }, 'small'), input, go));
    this.openSheet(el('div', 'naming', this.petPic(() => choice, 250), side), { title: 'What is their name?', close: !first, cls: 'wide' });
    this.say(LINES.whatName);
  }

  // ---------- who is playing ----------

  playerCards(list, play, add) {
    const cards = list.map(({ n, pets }) => {
      const group = el('div', 'family', ...pets.slice(0, 3).map((p, i) => { const c = this.petPic(() => p, 170, () => (i ? 'sit' : 'joy')); return c; }));
      const b = el('button', 'player', group, el('b', 'name', pets.slice(0, 3).map((p) => p.name).join(', ')), button('start', '', null, 'go'));
      b.setAttribute('aria-label', `Play with ${pets[0].name}`);
      return onTap(b, () => play(n));
    });
    if (add) cards.push(onTap(el('button', 'player new', pic('plus', 90), pic('pets', 80)), add));
    if (add) cards.at(-1).setAttribute('aria-label', 'Someone new');
    return cards;
  }

  // ---------- photos ----------

  photo(p, cls = 'photo') {
    const i = el('img', cls);
    i.src = p.pic;
    i.alt = 'Photo of your pets';
    i.draggable = false;
    return i;
  }

  async showPhoto(shot) {
    const who = current();
    const full = (await photos.list(who)).length >= BAL.photoMax;
    if (!full) await photos.add(who, shot);
    this.say(full ? LINES.albumFull : LINES.photo);
    this.openSheet(el('div', 'stack', el('div', 'polaroid', this.photo({ pic: shot })), el('div', 'bottom low',
      button('album', 'Photos', () => this.openAlbum(), 'small'),
      button('camera', 'Again', () => { this.closeSheet(); this.world.startPhoto(); }, 'small'),
      button('yes', '', () => this.closeSheet(), 'go'))), { cls: 'snap' });
  }

  async openAlbum() {
    const all = await photos.list(current());
    if (!all.length) this.say(LINES.noPhotos);
    const grid = el('div', 'album', ...all.map((p) => onTap(el('button', 'polaroid', this.photo(p)), () => { sound.play('tap'); this.openPhoto(p); })));
    const take = button('camera', 'Photo', () => { this.closeSheet(); this.world.startPhoto(); });
    this.openSheet(all.length ? grid : el('div', 'bottom', take), { title: 'Photos', cls: 'wide' });
  }

  openPhoto(p) {
    const bin = button('bin', '', () => {
      if (!bin.classList.contains('sure')) { bin.classList.add('sure'); this.say(LINES.binPhoto); return; }
      photos.remove(p.id).then(() => this.openAlbum());
    }, 'small');
    bin.setAttribute('aria-label', 'Throw away');
    this.openSheet(el('div', 'stack', el('div', 'polaroid', this.photo(p, 'photo bigphoto')), el('div', 'bottom low', button('back', '', () => this.openAlbum(), 'small'), bin)), { cls: 'snap' });
  }

  // ---------- grown-ups ----------

  setupGear() {
    const b = button('gear', '', null, 'gear');
    b.setAttribute('aria-label', 'Grown-ups: press and hold');
    let timer = 0;
    const stop = () => { clearTimeout(timer); b.classList.remove('holding'); };
    b.addEventListener('pointerdown', () => { stop(); b.classList.add('holding'); timer = setTimeout(() => { stop(); this.openParents(); }, 1500); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { if (b.classList.contains('holding')) this.say('Grown-ups: press and hold.', { quiet: true }); stop(); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.openParents(); });
    $('gearspot').append(b);
  }

  openParents() {
    const { state, game } = this;
    const s = state.settings;
    const save1 = () => { game.applySettings(); game.changed(); };
    const toggle = (key, text) => {
      const b = el('button', `switch ${s[key] ? 'on' : ''}`, el('i'));
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', s[key]);
      b.setAttribute('aria-label', text);
      onTap(b, () => { s[key] = !s[key]; b.classList.toggle('on', s[key]); b.setAttribute('aria-checked', s[key]); save1(); });
      return el('div', 'line', el('span', '', text), b);
    };
    const times = el('div', 'chips', ...[0, 10, 15, 20, 30, 45].map((m) => {
      const b = el('button', `chip ${s.sleepyMinutes === m ? 'on' : ''}`, m ? `${m} min` : 'Off');
      return onTap(b, () => { s.sleepyMinutes = m; game.played = 0; for (const o of times.children) o.classList.toggle('on', o === b); save1(); });
    }));
    const seasons = el('div', 'chips', ...['auto', ...SEASONS].map((id) => {
      const b = el('button', `chip ${s.season === id ? 'on' : ''}`, id === 'auto' ? 'By the date' : id[0].toUpperCase() + id.slice(1));
      return onTap(b, () => { s.season = id; for (const o of seasons.children) o.classList.toggle('on', o === b); this.world.newSeason(); save1(); });
    }));
    const howFar = el('p', 'note');
    const tellFar = () => { howFar.textContent = s.learn === 'off' ? 'The pets will not ask any questions.' : `Now and then a pet has a question, and there is a Learn button. Questions get harder or easier to suit your child.${s.learn === 'words' ? '' : ` Right now: adding up to ${SUMS[state.learn.adding.level].most}.`}`; };
    const learning = el('div', 'chips', ...LEARN.map((id) => {
      const b = el('button', `chip ${s.learn === id ? 'on' : ''}`, { both: 'Both', adding: 'Adding', words: 'Words', off: 'Off' }[id]);
      return onTap(b, () => { s.learn = id; for (const o of learning.children) o.classList.toggle('on', o === b); tellFar(); if (this.trayName === 'main') this.showTray('main'); save1(); });
    }));
    tellFar();
    const note = el('p', 'note');
    const act = (text, fn, cls = '') => onTap(el('button', `chip ${cls}`, text), fn);
    const file = el('input');
    file.type = 'file';
    file.accept = '.json,application/json';
    file.hidden = true;
    file.addEventListener('change', async () => {
      const back = file.files[0] && (await readBackup(file.files[0]));
      if (!back) { note.textContent = 'That file isn’t a PETopia backup.'; return; }
      save(back);
      game.leaving = true;
      location.reload();
    });
    const resting = state.restUntil > Date.now();
    const several = this.game.canGoBack();
    const erase = act('Start over', () => {
      if (!erase.dataset.sure) { erase.dataset.sure = '1'; erase.textContent = several ? 'Erase this child’s pets and photos? Tap again' : 'Erase all pets and photos? Tap again'; erase.classList.add('danger'); return; }
      game.leaving = true;
      wipe();
      photos.clear(current()).then(() => location.reload());
    });
    const names = state.pets.map((p) => act(`Rename ${p.name}`, () => this.openNaming(p, false, p)));
    this.openSheet(el('div', 'parents',
      toggle('sound', 'Sound effects'), toggle('music', 'Music'), toggle('voice', 'Spoken words'),
      el('div', 'line tall', el('span', '', 'Pets get sleepy after'), times),
      el('p', 'note', `When the time is up, the pets ask for bed. Once they are tucked in, they sleep for ${BAL.restMinutes} minutes.`),
      el('div', 'line tall', el('span', '', 'Learning'), learning), howFar,
      el('div', 'line tall', el('span', '', 'Season'), seasons),
      resting ? el('div', 'line', el('span', '', 'Pets are resting'), act('Wake them now', () => { this.closeSheet(); game.endRest(); })) : null,
      names.length ? el('div', 'line tall', el('span', '', 'Names'), el('div', 'chips', ...names)) : null,
      el('div', 'line tall', el('span', '', 'Saved game'), el('div', 'chips',
        act('Save a backup', () => {
          const a = el('a');
          a.href = URL.createObjectURL(backupFile(state));
          a.download = 'petopia-backup.json';
          a.click();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          note.textContent = 'Backup saved to this device’s downloads.';
        }),
        act('Load a backup', () => file.click()), erase)),
      note, file,
      el('p', 'note', 'Each child’s pets and photos are kept apart. A backup holds this child’s pets, but not the photos. To keep a photo outside the game, open it in the album, then press and hold it.'),
      el('p', 'note', `PETopia ${self.PETOPIA_VERSION}`),
    ), { title: 'For grown-ups', cls: 'wide scroll' });
  }
}
