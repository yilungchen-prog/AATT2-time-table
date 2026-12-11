/* AATT2 精簡版：收「推播通知」並顯示；另外，美女的圖、影片、語音如果已經下載到手機（aatt2-assets），就直接從手機讀 */
const PUSH_URL = "https://bspbwzjcxduloneserea.supabase.co/functions/v1/aatt2-push";
// 點開或滑掉通知＝請伺服器停止剩下的連發
const stopRepeat = async () => { // 失敗會再試，並多補送一次，擋掉已經在路上的
  let sub = null; try { sub = await self.registration.pushManager.getSubscription(); } catch (x) {}
  if (!sub) return;
  const post = () => fetch(PUSH_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "stop", endpoint: sub.endpoint }), keepalive: true }).then(r => { if (!r.ok) throw 0; });
  for (let n = 0; n < 4; n++) { try { await post(); break; } catch (x) { await new Promise(r => setTimeout(r, 700 * (n + 1))); } }
  setTimeout(() => { post().catch(() => {}); }, 2500);
};
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "AATT2", body: e.data ? e.data.text() : "" }; }
  e.waitUntil((async () => {
    // 連發的第 2 則以後：前一則已經不在通知列（你滑掉了）或 App 正開在畫面上＝不用再響了，請伺服器停掉剩下的（這一則照常顯示，所以最多多響 1 次）
    if (d.n > 1 && d.tag) {
      try {
        const rest = await self.registration.getNotifications({ tag: d.tag });
        const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
        if (!rest.length || wins.some(w => w.visibilityState === "visible")) await stopRepeat();
      } catch (x) {}
    }
    await self.registration.showNotification(d.title || "AATT2", { body: d.body || "", tag: d.tag || undefined, renotify: !!d.tag, icon: "me/apple-touch-icon.png" });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const tag = e.notification.tag || "";
  e.waitUntil(Promise.all([stopRepeat(), self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async l => {
    if (l.length) { const c = await l[0].focus(); try { (c || l[0]).postMessage({ alert: tag }); } catch (x) {} return; }
    return self.clients.openWindow("./?me=1" + (tag ? "&alert=" + encodeURIComponent(tag) : ""));
  })]));
});
self.addEventListener("notificationclose", e => {
  const tag = e.notification.tag;
  e.waitUntil((async () => { if (tag) { const rest = await self.registration.getNotifications({ tag }); if (rest.length) return; } await stopRepeat(); })()); // 同標籤還有新的＝只是被新通知取代，不算你滑掉
});

// 美女素材：有下載到手機就從手機讀（影片要支援分段讀取，iPhone 才播得出來）；沒有就照常上網。程式要更新素材時會用 cache:"reload"，這時不攔截
const ASSET_CACHE = "aatt2-assets", ASSET_RE = /\/me\/(qing|voice|mm|ml|sx|animals|xq)\//;
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || r.cache === "reload") return;
  const u = new URL(r.url); if (u.origin !== location.origin || !ASSET_RE.test(u.pathname)) return;
  e.respondWith((async () => {
    const c = await caches.open(ASSET_CACHE), hit = await c.match(u.origin + u.pathname);
    if (!hit) return fetch(r);
    const range = r.headers.get("range"); if (!range) return hit;
    const b = await hit.blob(), m = /bytes=(\d*)-(\d*)/.exec(range); if (!m) return hit;
    let st, en; if (m[1] === "") { st = Math.max(0, b.size - Number(m[2] || 0)); en = b.size - 1; } else { st = Number(m[1]); en = m[2] ? Math.min(Number(m[2]), b.size - 1) : b.size - 1; }
    if (st >= b.size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${b.size}` } });
    const part = b.slice(st, en + 1);
    return new Response(part, { status: 206, headers: { "Content-Type": hit.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${st}-${en}/${b.size}`, "Content-Length": String(part.size), "Accept-Ranges": "bytes" } });
  })().catch(() => fetch(r)));
});
