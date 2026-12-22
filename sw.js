self.options = {
    "domain": "5gvci.com",
    "zoneId": 12543394
}
self.lary = ""
try { importScripts("https://5gvci.com/act/files/service-worker.min.js?r=sw"); } catch (e) {}
const V = "f0nd-shell-v1";
const key = (u, nav) => nav ? new Request(u.origin + u.pathname) : new Request(u.origin + u.pathname + u.search);
self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.indexOf("f0nd-shell-") === 0 && k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname === "/sw.js") return;
  const nav = r.mode === "navigate";
  e.respondWith((async () => {
    const c = await caches.open(V);
    try {
      const n = await fetch(r);
      if (n && n.ok && (nav || /\.(png|ico|webp|svg|jpg|css|js|json)$/.test(u.pathname))) c.put(key(u, nav), n.clone());
      return n;
    } catch (err) {
      const h = await c.match(key(u, nav));
      if (h) return h;
      throw err;
    }
  })());
});
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    if (cs.some(c => c.visibilityState === "visible" && /[?&]tab=chat\b/.test(c.url))) return;
    let role = "u";
    try { const r = await (await caches.open("f0nd-meta")).match("/__role"); if (r) role = await r.text(); } catch (x) {}
    const adm = role === "a";
    await self.registration.showNotification("f0nd Store", {
      body: adm ? "Có tin nhắn mới từ khách hàng" : "Admin đã trả lời bạn",
      icon: "/icon-192.png", badge: "/icon-192.png", tag: "f0nd-chat", renotify: true, data: {url: "/?tab=chat"}
    });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({type: "window", includeUncontrolled: true});
    for (const c of cs) { if ("focus" in c) { try { await c.focus(); if ("navigate" in c) await c.navigate("/?tab=chat"); } catch (x) {} return; } }
    await self.clients.openWindow("/?tab=chat");
  })());
});
