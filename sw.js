/* WanaGebya marketplace service worker.
 * Needed so browsers offer "Install app". It does NOT cache pages or change any request,
 * so visitors always get the newest site files (the empty fetch handler is on purpose). */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener("fetch", function () { /* pass-through: the browser handles the request normally */ });
