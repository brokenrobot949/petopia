// Says short lines aloud and shows them as a caption. The words are recordings (assets/voice/heart.bin, made by
// tools/record-voice.mjs from data/lines.js). If one is missing, the tablet's own voice reads the line instead.
import * as sound from './sound.js';

const PACK = new URL('../../assets/voice/heart.bin', import.meta.url);
const PATIENCE = 2500; // the longest a line waits for the recordings to arrive, in milliseconds
let enabled = true;
let caption = null;
let hideTimer = 0;
let turn = 0;          // goes up with every new line, so an older one knows to stay quiet

export function init(captionEl) {
  caption = captionEl;
  recordings();
  chooseVoice();
  window.speechSynthesis?.addEventListener?.('voiceschanged', chooseVoice);
}

export function setVoice(on) {
  enabled = on;
  if (!on) stop();
}

// line: text from data/lines.js, or a list of them. name: the pet to call first.
// quiet: caption only, no voice.
export function say(line, { name = '', quiet = false } = {}) {
  const parts = (line ? [].concat(line) : []).map((p) => (p.say ? p : { text: p, say: p }));
  if (name) parts.unshift({ text: `${name}!`, say: `${name}!`, name: true });
  const text = parts.map((p) => p.text).join(' ');
  if (caption) {
    caption.textContent = text;
    caption.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => caption.classList.remove('show'), 2200 + text.length * 45);
  }
  if (!enabled || quiet) return;
  stop();
  speak(parts, text, turn);
}

export function hush() {
  stop();
  caption?.classList.remove('show');
}

function stop() {
  turn++;
  sound.hush();
  window.speechSynthesis?.cancel();
}

async function speak(parts, text, mine) {
  const clips = await Promise.race([recordings(), new Promise((ok) => setTimeout(ok, PATIENCE))]);
  if (mine !== turn) return;
  if (clips) {
    // A name that a child typed has no recording: the caption shows it, and only the line is spoken.
    const bytes = parts.filter((p) => !p.name || clips.has(p.say)).map((p) => clips.get(p.say));
    try {
      const ready = bytes.every(Boolean) && await Promise.all(bytes.map(sound.decode));
      if (mine !== turn || (ready && sound.talk(ready))) return;
    } catch { /* the tablet could not open a recording: read the line instead */ }
    if (mine !== turn) return;
  }
  read(text);
}

// ---------- recordings ----------
// The pack starts with a list of where each line sits (see tools/record-voice.mjs).
let pack = null;
function recordings() {
  pack ??= fetch(PACK).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((buf) => {
    const size = new DataView(buf).getUint32(0, true);
    const list = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
    const at = (line) => list[line.toLowerCase()];
    return { has: (line) => !!at(line), get: (line) => at(line) && buf.slice(4 + size + at(line)[0], 4 + size + at(line)[1]) };
  }).catch(() => { pack = null; }); // try again with the next line
  return pack;
}

// ---------- the tablet's own voice ----------
let voice = null;
function chooseVoice() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const english = voices.filter((v) => v.lang.startsWith('en') && v.localService);
  const american = english.filter((v) => v.lang === 'en-US');
  const best = /premium|enhanced|natural/i;
  const friendly = /Samantha|Ava|Allison|Susan|Zoe|Aria|Jenny|Zira/i;
  voice = american.find((v) => best.test(v.name)) || american.find((v) => friendly.test(v.name)) || american[0] || english[0] || null;
}

function read(text) {
  const synth = window.speechSynthesis;
  if (!synth || !text) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (voice) u.voice = voice;
  u.rate = 0.95;
  synth.speak(u);
}
