// Records every line in data/lines.js with Kokoro (voice: Heart) and packs them into assets/voice/heart.bin.
// Dev-only: the game never runs this. Kokoro is free (Apache 2.0) and runs on this PC, with no internet once it is here.
//
//   npm install kokoro-js@1.2.1 --ignore-scripts          in an empty folder OUTSIDE the game: that is <kokoro>
//   download config.json, tokenizer.json, tokenizer_config.json and onnx/model.onnx from
//   huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX     into <models>/onnx-community/Kokoro-82M-v1.0-ONNX
//   node tools/record-voice.mjs <kokoro> <models> <work>   <work> keeps finished clips, so only changed lines are redone
//   add --sounds to only print how each line will be pronounced
//   add --audition <folder> to record every short line in every way below; tools/listen.ps1 then says which is clearest
//   (ONLY="One line.|Another line." in front tries just those)
// Needs ffmpeg.
import { pathToFileURL, fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { spoken } from '../data/lines.js';

const VOICE = 'af_heart';
const RATE = 24000;
// Words that Kokoro says wrongly, and a spelling that comes out right. Check new ones with --sounds.
const SAY_AS = { Mochi: 'Mohchee', Rosie: 'Rosy', Marshmallow: 'Marsh mellow', Hooray: 'Hurray' };
const aloud = (line) => line.replace(/\w+/g, (w) => SAY_AS[w] || w);

// Kokoro mumbles very short lines. These are the ways to get a clearer one: faster, calmer, or said at the start of
// something longer and cut off at the pause. TAKE holds the way that came out clearest for each short line.
const FRIEND = ' You are such a good friend!';
const WAYS = {
  plain: { speed: 0.85 }, // a little slower than normal, for young listeners
  quick: { speed: 1 },
  brisk: { speed: 0.92 },
  calm: { speed: 1, say: (t) => t.replace(/!$/, '.') },
  friend: { speed: 0.85, say: (t) => t + FRIEND, cut: true },
  friendQuick: { speed: 1, say: (t) => t + FRIEND, cut: true },
  friendCalm: { speed: 0.92, say: (t) => t.replace(/!$/, '.') + FRIEND, cut: true },
  come: { speed: 1, say: (t) => t + ' Come over here, it is time to play.', cut: true },
  twice: { speed: 1, say: (t) => `${t} ${t}`, cut: true },
};
const TAKE = {
  "Which one is the egg?": 'friend',
  "That is a hen!": 'friendQuick',
  "That is a lion!": 'friendQuick',
  "That is a bird!": 'quick',
  "That is a carrot!": 'calm',
  "That is a house!": 'twice',
  "That is a tractor!": 'twice',
  "That is a camera!": 'friendCalm',
  "You did it!": 'friend',
  "Hooray for you!": 'brisk',
  "You give me 8 more.": 'friend',
  "That is the sun!": 'quick',
  "That is a tree!": 'friendQuick',
  "That is milk!": 'twice',
  "That is a cloud!": 'calm',
  "That is a melon!": 'friendQuick',
  "That is a snowman!": 'friendQuick',
  "2 plus 8 makes 10!": 'twice',
  "Which one is the moon?": 'friendCalm',
  "That is an egg!": 'friend',
  "That is the moon!": 'friendQuick',
  "That is a ball!": 'friendQuick',
  "That is a panda!": 'come',
  "That is a crown!": 'quick',
  "That is a mushroom!": 'friendQuick',
  "One!": 'friend',
  "Two!": 'come',
  "Three!": 'friend',
  "Four!": 'come',
  "Six!": 'twice',
  "Seven!": 'calm',
  "Eight!": 'twice',
  "Nine!": 'friend',
  "Ten!": 'friend',
  "Eleven!": 'friend',
  "Thirteen!": 'friend',
  "Fourteen!": 'friend',
  "Fifteen!": 'friend',
  "Sixteen!": 'friend',
  "Seventeen!": 'friend',
  "Eighteen!": 'friend',
  "Biscuit!": 'friend',
  "Pickle!": 'come',
  "Milo!": 'friend',
  "It is growing!": 'come',
  "A kitten!": 'come',
  "You learned to roll!": 'come',
  "Teddy!": 'quick',
  "Cookie!": 'friend',
  "Noodle!": 'friend',
  "What a pretty flower!": 'friend',
  "A pretty bow.": 'come',
  "A bunny!": 'friendCalm',
  "You have 1 coin.": 'friendQuick',
  "Coco!": 'friendCalm',
  "Poppy!": 'friend',
  "Willow!": 'friendCalm',
  "Buddy!": 'twice',
  "Bean!": 'friend',
  "Good morning!": 'friendCalm',
  "Welcome home!": 'friend',
  "Clever glasses.": 'friendQuick',
  "A fox!": 'come',
  "You need 1 more coin.": 'friend',
  "Luna!": 'friend',
  "Bella!": 'come',
  "Peanut!": 'quick',
  "Ziggy!": 'twice',
  "Pumpkin!": 'friend',
  "Button!": 'come',
  "Rub the bubbles on!": 'friendCalm',
  "Bath time!": 'friendCalm',
  "A puppy!": 'come',
  "A panda!": 'come',
  "What a fun game!": 'friend',
  "Where shall we go?": 'friend',
};

const sounds = process.argv.includes('--sounds');
const audition = process.argv.includes('--audition');
const [kokoro, models, work, stage] = process.argv.slice(2).filter((a) => !a.startsWith('--')).map((p) => path.resolve(p));
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/voice/heart.bin');
const from = (p) => import(pathToFileURL(path.join(kokoro, 'node_modules', p)));
const { env } = await from('@huggingface/transformers/dist/transformers.node.mjs');
env.allowRemoteModels = false;
env.localModelPath = models + path.sep;
const { KokoroTTS } = await from('kokoro-js/dist/kokoro.js');
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
mkdirSync(work, { recursive: true });

if (sounds) {
  const real = tts.tokenizer;
  tts.tokenizer = (p) => { throw Object.assign(new Error('heard'), { p }); };
  for (const line of spoken()) await tts.generate(aloud(line), { voice: VOICE }).catch((e) => { if (!e.p) throw e; console.log(`${line}  →  ${e.p}`); });
  tts.tokenizer = real;
  process.exit();
}

// Cut the silence off both ends, make every line equally loud, and soften the edges.
function tidy(a, rate) {
  const win = Math.round(rate * 0.01);
  const loud = (i) => { for (let k = Math.max(0, i); k < Math.min(i + win, a.length); k++) if (Math.abs(a[k]) > 0.012) return true; return false; };
  let s = 0;
  let e = a.length;
  while (s < e && !loud(s)) s += win;
  while (e > s && !loud(e - win)) e -= win;
  const b = a.slice(Math.max(0, s - Math.round(rate * 0.03)), Math.min(a.length, e + Math.round(rate * 0.12)));
  let sum = 0;
  let n = 0;
  let peak = 0;
  for (const v of b) { const m = Math.abs(v); peak = Math.max(peak, m); if (m > 0.01) { sum += v * v; n++; } }
  if (!n) throw new Error('silent');
  const gain = Math.min(0.14 / Math.sqrt(sum / n), 0.95 / peak);
  const fade = Math.round(rate * 0.01);
  for (let i = 0; i < b.length; i++) b[i] *= gain * Math.min(1, i / fade, (b.length - 1 - i) / fade);
  return b;
}

// The part before the first real pause. `alone` is how long the line takes by itself, so a pause inside it is skipped.
function firstPart(a, rate, alone) {
  const win = Math.round(rate * 0.01);
  const still = (i) => { for (let k = i * win; k < Math.min(a.length, (i + 1) * win); k++) if (Math.abs(a[k]) > 0.012) return false; return true; };
  let s = 0;
  while (still(s)) s++;
  let best = 0;
  let end = 0;
  for (let i = s + Math.round(alone * 60), run = 0; i < s + alone * 140 + 40 && i * win < a.length; i++) {
    run = still(i) ? run + 1 : 0;
    if (run > best) { best = run; end = i - run + 1; }
  }
  return best < 12 ? null : a.slice(0, (end + Math.min(12, best)) * win);
}

async function record(line, name) {
  const way = WAYS[name];
  const text = aloud(line);
  const say = async (t, speed) => (await tts.generate(t, { voice: VOICE, speed })).audio;
  let a = await say(way.say?.(text) ?? text, way.speed);
  if (way.cut) a = firstPart(a, RATE, (tidy(await say(text, way.speed), RATE).length / RATE) - 0.15);
  return a && tidy(a, RATE);
}
const ffmpeg = (a, ...to) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', '1', '-i', 'pipe:0', ...to], { input: Buffer.from(a.buffer, a.byteOffset, a.byteLength), maxBuffer: 1e8 });

const lines = spoken();

if (audition) {
  mkdirSync(stage, { recursive: true });
  const tries = [];
  for (const line of lines.filter((l) => (process.env.ONLY ? process.env.ONLY.split('|').includes(l) : l.split(' ').length < 3))) for (const way of Object.keys(WAYS)) {
    const a = await record(line, way);
    if (!a) continue;
    const file = `${tries.length}.wav`;
    ffmpeg(a, '-af', 'adelay=800,apad=pad_dur=1', '-ar', '16000', '-y', path.join(stage, file)); // quiet around it, as the listener expects
    tries.push({ line, way, file });
  }
  writeFileSync(path.join(stage, 'list.json'), JSON.stringify({ lines, tries }));
  console.log(`${tries.length} takes to listen to`);
  process.exit();
}

const clips = [];
let made = 0;
for (const line of lines) {
  const way = TAKE[line] || 'plain';
  const file = path.join(work, `${createHash('sha1').update(`${VOICE} ${WAYS[way].speed} ${way === 'plain' ? '' : `${way} `}${aloud(line)}`).digest('hex')}.mp3`);
  if (!existsSync(file)) {
    const a = await record(line, way);
    if (!a) throw new Error(`no pause to cut at: ${line}`);
    writeFileSync(file, ffmpeg(a, '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', 'pipe:1'));
    made++;
  }
  clips.push(readFileSync(file));
}

// The pack: 4 bytes for the length of the list, the list { line: [start, end] }, then every clip in a row.
const list = {};
let at = 0;
lines.forEach((line, i) => { list[line.toLowerCase()] = [at, (at += clips[i].length)]; });
const head = Buffer.from(JSON.stringify(list));
const size = Buffer.alloc(4);
size.writeUInt32LE(head.length);
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, Buffer.concat([size, head, ...clips]));
console.log(`${lines.length} lines, ${made} newly recorded, ${((4 + head.length + at) / 1e6).toFixed(1)} MB`);
