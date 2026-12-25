// The latest news from the laptop, kept on this device only. Shared by the page and the service worker.
const NEWS = "news.json";
export const store = () => caches.open("remote-phone");

export const latest = async () => (await (await store()).match(NEWS))?.json();

export async function keep(state) {
  if ((await latest())?.at > state.at) return;  // pushes may arrive out of order
  await (await store()).put(NEWS, new Response(JSON.stringify(state)));
}

// What the notifications said, newest first: tapping one away must not lose it.
const MESSAGES = "messages.json";
export const messages = async () => (await (await store()).match(MESSAGES))?.json() ?? [];

export const remember = message => navigator.locks.request(MESSAGES, async () =>
  (await store()).put(MESSAGES, new Response(JSON.stringify([message, ...await messages()].slice(0, 20)))));
