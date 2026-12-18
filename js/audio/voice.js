// Reads short lines aloud with the tablet's own voice, and shows them as a caption.
// No recordings and no internet needed.
let enabled = true;
let voice = null;
let caption = null;
let hideTimer = 0;

export function init(captionEl) {
  caption = captionEl;
  choose();
  window.speechSynthesis?.addEventListener?.('voiceschanged', choose);
}

function choose() {
  const voices = window.speechSynthesis?.getVoices?.() || [];
  const english = voices.filter((v) => v.lang.startsWith('en') && v.localService);
  const friendly = /Samantha|Ava|Allison|Susan|Zoe|Aria|Jenny|Zira/i;
  voice = english.find((v) => friendly.test(v.name) && v.lang === 'en-US') || english.find((v) => v.lang === 'en-US') || english[0] || null;
}

export function setVoice(on) {
  enabled = on;
  if (!on) window.speechSynthesis?.cancel();
}

// quiet: caption only, no voice.
export function say(text, { quiet = false } = {}) {
  if (caption) {
    caption.textContent = text;
    caption.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => caption.classList.remove('show'), 2200 + text.length * 45);
  }
  const synth = window.speechSynthesis;
  if (!enabled || quiet || !synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (voice) u.voice = voice;
  u.rate = 0.95;
  u.pitch = 1.2;
  synth.speak(u);
}

export function hush() {
  window.speechSynthesis?.cancel();
  caption?.classList.remove('show');
}
