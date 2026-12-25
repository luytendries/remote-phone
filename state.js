// The latest news from the laptop, kept on this device only. Shared by the page and the service worker.
const NEWS = "news.json";
export const store = () => caches.open("remote-phone");

export const latest = async () => (await (await store()).match(NEWS))?.json();

export async function keep(state) {
  if ((await latest())?.at > state.at) return;  // pushes may arrive out of order
  await (await store()).put(NEWS, new Response(JSON.stringify(state)));
}
