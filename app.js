import { latest, messages } from "./state.js";

const KEY = "BIOMZTOf_Jou4vNWU5rrt6C30QgzkrFhFHuxC7tqvlv-EQAZd6K34tvSiBlWgdOtSbE-cWN8FA-_IcMZ3yvxk6s";  // public half of the key `remote phone` signs its pushes with
const $ = id => document.getElementById(id);
const euro = (value, digits = 2) => `€${value.toFixed(digits)}`;
const clock = (epoch, options = { hour: "2-digit", minute: "2-digit" }) => new Date(epoch * 1000).toLocaleString([], options);
const day = { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" };
const fill = (node, fields) => {
  for (const [name, text] of Object.entries(fields)) node.querySelector(`[data-field="${name}"]`).textContent = text;
};
const stamp = template => $(template).content.firstElementChild.cloneNode(true);

let state, said, ticking;

/** What the phone can work out by itself between two pushes: time and cost so far. */
function tick() {
  const now = Date.now() / 1000;
  state?.jobs.forEach((job, i) => {
    const row = $("running").children[i], elapsed = Math.max(0, now - job.start), overdue = now > job.stop + 120;
    row.toggleAttribute("data-overdue", overdue);
    row.querySelector("progress").value = elapsed / (job.stop - job.start);
    fill(row, {
      cost: euro(job.eurH * elapsed / 3600, 3),
      elapsed: `after ${Math.floor(elapsed / 60)} min` + (job.est ? `, estimated ${euro(job.est, 3)} in total` : ""),
      stop: overdue ? `Hard stop was ${clock(job.stop)}, but no word that it ended` : `Hard stop at ${clock(job.stop)}`,
    });
  });
}

function show() {
  $("updated").textContent = `Last news from the laptop: ${clock(state.at, day)}`;
  $("idle").hidden = state.jobs.length > 0;
  $("running").replaceChildren(...state.jobs.map(job => {
    const row = stamp("job");
    fill(row, { project: job.project, machine: `${job.size}, ${job.kind}, ${job.region}, ${euro(job.eurH, 3)}/h` });
    return row;
  }));
  $("messages").hidden = !said.length;
  $("said").replaceChildren(...said.map(message => {
    const row = stamp("message");
    fill(row, { title: message.title, body: message.body });
    row.querySelector("time").textContent = clock(message.at, day);
    return row;
  }));
  $("month").hidden = $("recent").hidden = false;
  $("spent").textContent = euro(state.spent);
  $("budget").textContent = euro(state.budget);
  $("budget-used").value = state.spent / state.budget;
  $("recent").querySelector("tbody").replaceChildren(...state.recent.map(job => {
    const row = stamp("past");
    row.toggleAttribute("data-failed", job.failed);
    fill(row, { project: job.project + (job.failed ? " (failed)" : ""), minutes: job.minutes.toFixed(0), cost: euro(job.cost, 3) });
    row.querySelector("time").textContent = clock(job.start, day);
    return row;
  }));
  tick();
}

/** Read the latest news; the clock only runs while there is something to count and someone looking. */
async function refresh() {
  clearInterval(ticking);
  if (document.hidden) return;
  state = demo ?? await latest();
  said = demo?.messages ?? await messages();
  if (!state) return;
  show();
  if (state.jobs.length) ticking = setInterval(tick, 10_000);
}

async function pairing(worker) {
  const subscription = await worker.pushManager?.getSubscription();
  const installed = matchMedia("(display-mode: standalone)").matches;
  $("pair").hidden = Boolean(subscription && state);
  $("subscribe").hidden = !worker.pushManager || Boolean(subscription);
  $("copy").hidden = !subscription;
  $("pair-hint").textContent = subscription ? "Copy the pairing code and give it to `remote phone pair` on the laptop."
    : worker.pushManager ? "Notifications bring the news from the laptop."
    : installed ? "This device does not support web notifications (iOS 16.4 or later does)."
    : "In Safari, tap Share, then Add to Home Screen, and open it from there.";
  $("copy").onclick = async () => {
    await navigator.clipboard.writeText(JSON.stringify(subscription));
    $("copy").textContent = "Copied";
  };
  $("subscribe").onclick = async () => {
    try {
      await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY });
      await pairing(worker);
    } catch (error) {
      $("pair-hint").textContent = `Notifications are off: ${error.message}`;
    }
  };
}

const now = Date.now() / 1000;
const demo = new URLSearchParams(location.search).has("demo") ? {
  at: now - 1500, spent: 1.62, budget: 10,
  jobs: [{ project: "demo-cfd", size: "D16as_v6", kind: "on-demand", region: "swedencentral", start: now - 1500, stop: now + 4500, eurH: 0.697, est: 0.62 },
         { project: "demo-late", size: "D2als_v6", kind: "spot", region: "belgiumcentral", start: now - 4000, stop: now - 400, eurH: 0.024, est: null }],
  messages: [{ title: "demo-backup failed", body: "Logs: journalctl --user -u demo-backup", at: now - 3000 },
             { title: "demo-maps finished", body: "9 min, €0.004. This month €1.62 of €10.00", at: now - 90000 }],
  recent: [{ project: "demo-maps", start: now - 90000, minutes: 9.1, cost: 0.004, failed: false },
           { project: "demo-solver", start: now - 180000, minutes: 3.2, cost: 0.002, failed: true }],
} : null;

document.addEventListener("visibilitychange", refresh);
await refresh();
if (!demo) {
  navigator.serviceWorker.addEventListener("message", async () => { await refresh(); pairing(await navigator.serviceWorker.ready); });
  await navigator.serviceWorker.register("worker.js", { type: "module" });
  await pairing(await navigator.serviceWorker.ready);
}
