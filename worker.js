import { keep, remember, store } from "./state.js";

const SHELL = ["./", "style.css", "app.js", "state.js", "manifest.webmanifest", "icon.svg", "icon.png"];

self.addEventListener("install", event => event.waitUntil(store().then(cache => cache.addAll(SHELL))));

// Open at once, also without a connection; a newer version is fetched for next time.
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const cached = store().then(cache => cache.match(event.request, { ignoreSearch: true }));
  const fresh = fetch(event.request).then(async response => {
    if (response.ok) await (await store()).put(event.request.url.split("?")[0], response.clone());
    return response;
  });
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(cached.then(response => response ?? fresh));
});

self.addEventListener("push", event => event.waitUntil((async () => {
  const { title, body, state } = event.data.json();
  await self.registration.showNotification(title, { body, icon: "icon.png" });  // first: iOS revokes silent pushes
  await remember({ title, body, at: state?.at ?? Date.now() / 1000 });
  if (state) {  // GitHub's word that the laptop is silent comes without
    await keep(state);
    await self.navigator.setAppBadge?.(state.jobs.length);  // VMs running, on the app's icon
  }
  for (const page of await self.clients.matchAll({ includeUncontrolled: true })) page.postMessage("news");
})()));

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(([page]) => page ? page.focus() : self.clients.openWindow("./")));
});
