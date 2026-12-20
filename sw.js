const CACHE = 'slizzen-v1.6';
const ASSETS = [
  './', './index.html', './styles.css', './manifest.webmanifest', './icon.svg', './icon.png',
  './js/config.js', './js/core.js', './js/audio.js', './js/hud.js', './js/panels.js',
  './js/physics.js', './js/animations.js', './js/input.js', './js/main.js'
];

self.addEventListener('install', e => {
  // Если какого-то файла нет (например, icon.svg), установка не должна падать целиком
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(ASSETS.map(u => c.add(u).catch(() => {})))).catch(() => {}).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Удаляем все кэши с другими именами (старые версии tsnake-*), затем берём управление вкладками
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).catch(() => r))
  );
});
