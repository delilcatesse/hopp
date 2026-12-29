// Speichert die App auf dem Gerät, damit sie auch ohne Internet läuft.
// Mit Internet wird immer zuerst die neueste Version geladen.
const CACHE = "schach-abenteuer";
const FILES = [
  "./", "index.html", "css/style.css", "css/home.css", "fonts/inter.woff2", "manifest.webmanifest",
  "js/mirror.js", "js/levels.js", "js/rules.js", "js/pieces.js", "js/theme.js", "js/faces.js", "js/icons.js", "js/scenes.js", "js/settings.js", "js/journal.js", "js/ratings.js", "js/wood.js", "js/sound.js", "js/effects.js",
  "js/stage.js", "js/rook-world.js", "js/lib/chess.js", "js/queen-table.js", "js/recipes.js", "js/judge.js", "js/worth.js",
  "js/motifs.js", "js/engine.js", "js/thinker.js", "js/puzzles.js", "js/easy.js", "js/plans.js", "js/threats.js", "js/wins.js", "js/mission.js", "js/patterns.js", "js/progress.js", "js/planner.js", "js/doubt.js", "js/brain.js", "js/play-game.js", "js/review.js", "js/worlds.js", "js/basics.js", "js/field-game.js", "js/duel.js", "js/install.js", "js/intro.js", "js/placement.js",
  "js/chess-board.js", "js/puzzle-game.js", "js/lesson-game.js", "js/home.js",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request, { cache: "no-cache" }); // nie alte und neue Dateien mischen
      if (fresh.ok) event.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch {
      return (await cache.match(request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
