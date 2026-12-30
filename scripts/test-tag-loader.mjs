// Runs the exact script that layout.tsx writes into <head>, against a pretend browser.
//   npm test
import test from "node:test";
import assert from "node:assert/strict";
import { TAG_LOADER } from "../src/lib/tag-loader.js";

const run = new Function("window", "document", "location", "navigator", "Intl", TAG_LOADER);
const GTM = "https://www.googletagmanager.com/gtm.js?id=GTM-P32VTVGN";

/**
 * A page that has just started: the script has run in <head>, the page has not loaded yet.
 * idle: false is a browser without requestIdleCallback (Safari).
 */
function visit({ zone = "America/New_York", cookie = "", host = "www.meetbrains.ai", gpc, idle = true } = {}) {
  const inserted = [];
  const listeners = new Map();
  const timers = [];
  const idleCallbacks = [];
  let zoneReads = 0;
  const window = {
    addEventListener: (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]),
    removeEventListener: (type, fn) => listeners.set(type, (listeners.get(type) ?? []).filter((f) => f !== fn)),
    setTimeout: (fn, ms) => timers.push({ fn, ms }),
  };
  if (idle) window.requestIdleCallback = (fn, options) => idleCallbacks.push({ fn, options });
  const document = {
    cookie,
    readyState: "loading",
    getElementsByTagName: () => [{ parentNode: { insertBefore: (el) => inserted.push(el.src) } }],
    createElement: () => ({}),
  };
  const intl = {
    DateTimeFormat: () => ({ resolvedOptions: () => { zoneReads++; return { timeZone: zone }; } }),
  };
  run(window, document, { hostname: host }, { globalPrivacyControl: gpc }, intl);

  const fire = (type) => (listeners.get(type) ?? []).forEach((fn) => fn({ type }));
  const v = {
    window, document, inserted, timers, idleCallbacks,
    tags: window.mbTags,
    zoneReads: () => zoneReads,
    consents: () => (window.dataLayer ?? []).filter((e) => e[0] === "consent").map((e) => [...e]),
    fire,
    // The load event, then whatever the browser runs next: idle callbacks, or 0 ms timers.
    loaded() {
      document.readyState = "complete";
      fire("load");
      idleCallbacks.splice(0).forEach((c) => c.fn());
      timers.filter((t) => t.ms === 0).forEach((t) => t.fn());
      return v;
    },
    // Time passes past every timer, with no load event.
    later() { timers.forEach((t) => t.fn()); return v; },
  };
  return v;
}

test("outside Europe a visit is measured, once the page is on screen", () => {
  for (const zone of ["America/New_York", "America/Los_Angeles", "Asia/Karachi", "Australia/Sydney", "UTC", ""]) {
    const v = visit({ zone });
    assert.deepEqual(v.inserted, [], `${zone}: nothing while the page is still loading`);
    v.loaded();
    assert.deepEqual(v.inserted, [GTM], zone);
    assert.equal(v.tags.decision(), "on", zone);
  }
});

test("the container waits for load and an idle moment, at most half a second after load", () => {
  const v = visit();
  v.fire("load");
  assert.deepEqual(v.inserted, [], "not inside the load event itself");
  assert.equal(v.idleCallbacks.length, 1);
  assert.equal(v.idleCallbacks[0].options.timeout, 500);
  v.idleCallbacks[0].fn();
  assert.deepEqual(v.inserted, [GTM]);
});

test("without requestIdleCallback (Safari) it starts right after load", () => {
  const v = visit({ idle: false });
  assert.deepEqual(v.inserted, []);
  v.loaded();
  assert.deepEqual(v.inserted, [GTM]);
});

test("a page that never finishes loading is still measured, 4 seconds in", () => {
  const v = visit();
  assert.ok(v.timers.some((t) => t.ms === 4000));
  v.later();
  assert.deepEqual(v.inserted, [GTM]);
});

test("someone who touches, scrolls or types is measured at once", () => {
  for (const type of ["pointerdown", "touchstart", "keydown", "scroll"]) {
    const v = visit();
    v.fire(type);
    assert.deepEqual(v.inserted, [GTM], type);
    v.fire(type);
    v.loaded().later();
    assert.equal(v.inserted.length, 1, `${type}: once, whatever else happens`);
  }
});

test("the time zone is not read while the page is being drawn", () => {
  const v = visit();
  assert.equal(v.zoneReads(), 0);
  v.loaded();
  assert.equal(v.zoneReads(), 1);
  v.tags.decision();
  assert.equal(v.zoneReads(), 1, "read once");
});

test("consent is set before the container starts, with everything granted", () => {
  const { window, consents } = visit().loaded();
  const [europe, everyone] = consents();
  const granted = { ad_storage: "granted", analytics_storage: "granted", ad_user_data: "granted", ad_personalization: "granted" };
  assert.deepEqual(everyone, ["consent", "default", granted]);
  // Google's own check by address, for a European whose device is set to another zone.
  assert.equal(europe[2].ad_storage, "denied");
  for (const country of ["DE", "FR", "IE", "GB", "CH", "NO"]) assert.ok(europe[2].region.includes(country), country);
  assert.ok(!europe[2].region.includes("US"));
  const started = window.dataLayer.findIndex((e) => e.event === "gtm.js");
  assert.equal(started, 2, "both consent defaults come first");
  // gtag commands only count when pushed as an arguments object, not as an array.
  assert.equal(Object.prototype.toString.call(window.dataLayer[0]), "[object Arguments]");
});

test("in Europe nothing loads until Accept", () => {
  for (const zone of ["Europe/Berlin", "Europe/London", "Europe/Zurich", "Atlantic/Canary", "Atlantic/Reykjavik", "Asia/Nicosia", "Indian/Reunion"]) {
    const v = visit({ zone });
    assert.equal(v.tags.decision(), "ask", zone);
    v.fire("pointerdown");
    v.loaded().later();
    assert.deepEqual(v.inserted, [], zone);
    assert.equal(v.window.dataLayer, undefined, zone);
  }
  const v = visit({ zone: "Europe/Berlin" }).loaded();
  v.document.cookie = "mb_consent=granted";
  v.tags.load();
  assert.deepEqual(v.inserted, [GTM], "Accept loads it at once");
  assert.equal(v.consents().length, 1, "someone who accepted is not put back in denied mode by country");
});

test("a no is respected everywhere", () => {
  for (const zone of ["America/New_York", "Europe/Berlin"]) {
    const v = visit({ zone, cookie: "a=1; mb_consent=denied; b=2" });
    assert.equal(v.tags.decision(), "denied");
    v.fire("pointerdown");
    v.loaded().later();
    v.tags.load();
    assert.deepEqual(v.inserted, []);
  }
});

test("a no given before the container started is respected when its moment comes", () => {
  const v = visit();
  v.document.cookie = "mb_consent=denied";
  v.loaded().later();
  assert.deepEqual(v.inserted, []);
  assert.equal(v.tags.loaded, false, "so Reject has nothing to reload");
});

test("Global Privacy Control counts as a no, unless they accepted here", () => {
  const signal = visit({ gpc: true }).loaded().later();
  assert.equal(signal.tags.decision(), "signal");
  assert.deepEqual(signal.inserted, []);
  assert.deepEqual(visit({ gpc: true, cookie: "mb_consent=granted" }).loaded().inserted, [GTM]);
});

test("a cookie that only looks like the answer is ignored", () => {
  assert.equal(visit({ cookie: "xmb_consent=denied" }).tags.decision(), "on");
  assert.equal(visit({ cookie: "mb_consent=deniedx" }).tags.decision(), "on");
  assert.equal(visit({ zone: "Europe/Paris", cookie: "xmb_consent=granted" }).tags.decision(), "ask");
});

test("previews, localhost and other domains never load tags, even with consent", () => {
  for (const host of ["localhost", "127.0.0.1", "app.meetbrains.ai", "ctbagents.com", "meetbrains.ai.evil.com"]) {
    const v = visit({ host, cookie: "mb_consent=granted" });
    v.fire("pointerdown");
    v.loaded().later();
    assert.equal(v.tags.decision(), "off", host);
    assert.deepEqual(v.inserted, [], host);
  }
});

test("the container is loaded once, and a later change of mind reaches it", () => {
  const v = visit().loaded();
  v.tags.load();
  v.later();
  assert.equal(v.inserted.length, 1);
  v.tags.update("denied");
  const last = v.consents().at(-1);
  assert.deepEqual(last.slice(0, 2), ["consent", "update"]);
  assert.equal(last[2].ad_storage, "denied");
  const off = visit({ zone: "Europe/Berlin" }).loaded();
  off.tags.update("denied");
  assert.equal(off.window.dataLayer, undefined, "nothing to update when nothing runs");
  const early = visit();
  early.tags.update("denied");
  assert.equal(early.window.dataLayer, undefined, "nor before the container has started");
});
