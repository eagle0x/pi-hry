
const CACHE_NAME = "sakha-pustika-v6";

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
    "./articles/manifest.json",
    "./videos/flag.mp4"
];

self.addEventListener("install", (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(CACHE_NAME);

        await Promise.allSettled(
            APP_SHELL.map(async (url) => {
                const response = await fetch(url, { cache: "reload" });

                if (response.ok) {
                    await cache.put(url, response);
                }
            })
        );

        await self.skipWaiting();
    })());
});

self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
        const names = await caches.keys();

        await Promise.all(
            names
                .filter((name) => name !== CACHE_NAME)
                .map((name) => caches.delete(name))
        );

        await self.clients.claim();
    })());
});

self.addEventListener("fetch", (event) => {
    const request = event.request;

    if (request.method !== "GET") return;

    const url = new URL(request.url);

    if (url.origin !== self.location.origin) return;

    const isPage = request.mode === "navigate";

    // Always fetch fresh HTML, JSON, CSS and JavaScript when online.
    const isDynamic = /\.(html|json|js|css)$/i.test(url.pathname);

    if (isPage || isDynamic) {
        event.respondWith((async () => {
            const cache = await caches.open(CACHE_NAME);

            try {
                const response = await fetch(request, {
                    cache: "no-cache"
                });

                if (response.ok) {
                    await cache.put(request, response.clone());
                }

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

    
    // Images and videos: cache-first, network fallback.
    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);

        if (cached) return cached;

        try {
            const response = await fetch(request);

            if (response.ok || response.type === "opaque") {
                await cache.put(request, response.clone());
            }

            return response;
        } catch (error) {
            throw error;
        }
    })());
});
