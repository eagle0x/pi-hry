const CACHE_NAME = "sakha-pustika-v3";
const APP_SHELL = [
    "./",
    "./index.html",
    "./puraleikh.html",
    "./article.html",
    "./styles.css",
    "./styles-additions.css",
    "./lang.js",
    "./site-core.js",
    "./script.js",
    "./puraleikh.js",
    "./articles/manifest.json"
];

self.addEventListener("install", (event) => {
    self.skipWaiting();
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);
        await Promise.allSettled(APP_SHELL.map((url) => cache.add(url)));
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)));
        await self.clients.claim();
    })());
});

self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    const isPage = request.mode === "navigate";
    const isData = /\.(json)$/i.test(url.pathname);

    if (isPage || isData) {
        /* Network-first for pages and JSON: users should see updated content when online. */
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);
            try {
                const response = await fetch(request);
                if (response && response.ok) cache.put(request, response.clone());
                return response;
            } catch (error) {
                const cached = await cache.match(request);
                if (cached) return cached;
                if (isPage) {
                    const fallback = await cache.match("./index.html");
                    if (fallback) return fallback;
                }
                throw error;
            }
        })());
        return;
    }

    /* Cache-first for local styles and scripts, with network update on a cache miss. */
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response && response.ok) cache.put(request, response.clone());
        return response;
    })());
});
