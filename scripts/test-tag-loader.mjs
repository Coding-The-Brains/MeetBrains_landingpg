// Runs the exact script that layout.tsx writes into <head>, against a pretend browser.
//   npm test
import test from "node:test";
import assert from "node:assert/strict";
import { TAG_LOADER } from "../src/lib/tag-loader.js";

const run = new Function("window", "document", "location", "navigator", "Intl", TAG_LOADER);
const GTM = "https://www.googletagmanager.com/gtm.js?id=GTM-P32VTVGN";

function visit({ zone = "America/New_York", cookie = "", host = "www.meetbrains.ai", gpc } = {}) {
  const inserted = [];
  const window = {};
  const document = {
    cookie,
    getElementsByTagName: () => [{ parentNode: { insertBefore: (el) => inserted.push(el.src) } }],
    createElement: () => ({}),
  };
  const intl = { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: zone }) }) };
  run(window, document, { hostname: host }, { globalPrivacyControl: gpc }, intl);
  const consents = () => (window.dataLayer ?? []).filter((e) => e[0] === "consent").map((e) => [...e]);
  return { window, document, inserted, tags: window.mbTags, consents };
}

test("outside Europe a first visit is measured straight away, without an answer", () => {
  for (const zone of ["America/New_York", "America/Los_Angeles", "Asia/Karachi", "Australia/Sydney", "UTC", ""]) {
    const v = visit({ zone });
    assert.deepEqual(v.inserted, [GTM], zone);
    assert.equal(v.tags.decision(), "on", zone);
  }
});

test("consent is set before the container starts, with everything granted", () => {
  const { window, consents } = visit();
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
    assert.deepEqual(v.inserted, [], zone);
    assert.equal(v.window.dataLayer, undefined, zone);
  }
  const v = visit({ zone: "Europe/Berlin" });
  v.document.cookie = "mb_consent=granted";
  v.tags.load();
  assert.deepEqual(v.inserted, [GTM]);
  assert.equal(v.consents().length, 1, "someone who accepted is not put back in denied mode by country");
});

test("a no is respected everywhere", () => {
  for (const zone of ["America/New_York", "Europe/Berlin"]) {
    const v = visit({ zone, cookie: "a=1; mb_consent=denied; b=2" });
    assert.equal(v.tags.decision(), "denied");
    v.tags.load();
    assert.deepEqual(v.inserted, []);
  }
});

test("Global Privacy Control counts as a no, unless they accepted here", () => {
  const signal = visit({ gpc: true });
  assert.equal(signal.tags.decision(), "signal");
  assert.deepEqual(signal.inserted, []);
  assert.deepEqual(visit({ gpc: true, cookie: "mb_consent=granted" }).inserted, [GTM]);
});

test("a cookie that only looks like the answer is ignored", () => {
  assert.equal(visit({ cookie: "xmb_consent=denied" }).tags.decision(), "on");
  assert.equal(visit({ cookie: "mb_consent=deniedx" }).tags.decision(), "on");
  assert.equal(visit({ zone: "Europe/Paris", cookie: "xmb_consent=granted" }).tags.decision(), "ask");
});

test("previews, localhost and other domains never load tags, even with consent", () => {
  for (const host of ["localhost", "127.0.0.1", "app.meetbrains.ai", "ctbagents.com", "meetbrains.ai.evil.com"]) {
    const v = visit({ host, cookie: "mb_consent=granted" });
    assert.equal(v.tags.decision(), "off", host);
    assert.deepEqual(v.inserted, [], host);
  }
});

test("the container is loaded once, and a later change of mind reaches it", () => {
  const v = visit();
  v.tags.load();
  v.tags.load();
  assert.equal(v.inserted.length, 1);
  v.tags.update("denied");
  const last = v.consents().at(-1);
  assert.deepEqual(last.slice(0, 2), ["consent", "update"]);
  assert.equal(last[2].ad_storage, "denied");
  const off = visit({ zone: "Europe/Berlin" });
  off.tags.update("denied");
  assert.equal(off.window.dataLayer, undefined, "nothing to update when nothing runs");
});
