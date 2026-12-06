/* AATT2 精簡版：只負責收「推播通知」並顯示；不快取、不攔截網路請求 */
const PUSH_URL = "https://bspbwzjcxduloneserea.supabase.co/functions/v1/aatt2-push";
// 點開或滑掉通知＝請伺服器停止剩下的連發
const stopRepeat = async () => { try { const sub = await self.registration.pushManager.getSubscription(); if (sub) await fetch(PUSH_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "stop", endpoint: sub.endpoint }) }); } catch (x) {} };
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "AATT2", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "AATT2", { body: d.body || "", tag: d.tag || undefined, renotify: !!d.tag, icon: "me/apple-touch-icon.png" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil(Promise.all([stopRepeat(), self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow("./?me=1"))]));
});
self.addEventListener("notificationclose", e => {
  const tag = e.notification.tag;
  e.waitUntil((async () => { if (tag) { const rest = await self.registration.getNotifications({ tag }); if (rest.length) return; } await stopRepeat(); })()); // 同標籤還有新的＝只是被新通知取代，不算你滑掉
});
