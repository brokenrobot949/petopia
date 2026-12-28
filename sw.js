// Offline play: keeps a copy of every game file on the tablet. The copy is named after the version in
// version.js, so bumping the version fetches fresh files and the next launch uses them.
// Every shipped file must be listed here (node tools/test-rules.mjs checks it).
importScripts('./version.js');

const CACHE = `petopia-${self.PETOPIA_VERSION}`;
const FILES = [
  './',
  'index.html',
  'version.js',
  'manifest.webmanifest',
  'css/main.css',
  'data/balance.js',
  'data/items.js',
  'data/learn.js',
  'data/lines.js',
  'data/outfits.js',
  'data/pets.js',
  'data/places.js',
  'data/tricks.js',
  'data/tunes.js',
  'js/main.js',
  'js/art/board.js',
  'js/art/draw.js',
  'js/art/garden.js',
  'js/art/icons.js',
  'js/art/outfits.js',
  'js/art/outside.js',
  'js/art/pet.js',
  'js/art/places.js',
  'js/art/things.js',
  'js/art/vet.js',
  'js/art/words.js',
  'js/audio/sound.js',
  'js/audio/voice.js',
  'js/core/learn.js',
  'js/core/photos.js',
  'js/core/rules.js',
  'js/core/save.js',
  'js/games/treats.js',
  'js/ui/ui.js',
  'js/world/activities.js',
  'js/world/actor.js',
  'js/world/behaviors.js',
  'js/world/garden.js',
  'js/world/learn.js',
  'js/world/places.js',
  'js/world/poses.js',
  'js/world/tricks.js',
  'js/world/vet.js',
  'js/world/world.js',
  'assets/icons/icon-192.png',
  'assets/icons/icon-512.png',
  'assets/voice/heart.bin',
];

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's own cache, so a new version never stores stale files.
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  // Only touch PETopia's own copies: the other games share this web address.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('petopia-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (err) {
        if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
        throw err;
      }
    }),
  );
});
