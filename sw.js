/* AATT2 精簡版：只負責收「推播通知」並顯示；不快取、不攔截網路請求 */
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
