// Runs the exact script that layout.tsx writes into <head>, against a pretend browser.
//   npm test
import test from "node:test";
import assert from "node:assert/strict";
import { FIRST_SCREEN } from "../src/lib/first-screen.js";

const run = new Function("document", "location", "addEventListener", "setTimeout", "PerformanceObserver", FIRST_SCREEN);

/** A page that has just started; paint: false is a browser that reports no paint timing. */
function visit({ hash = "", paint = true } = {}) {
  const classes = [];
  const listeners = new Map();
  const docListeners = new Map();
  const timers = [];
  let observer = null;
  const document = {
    documentElement: { classList: { add: (name) => classes.push(name) } },
    addEventListener: (type, fn, capture) => docListeners.set(type, { fn, capture }),
  };
  const on = (type, fn) => listeners.set(type, [...(listeners.get(type) ?? []), fn]);
  function FakeObserver(callback) {
    observer = {
      callback,
      connected: false,
      observe(options) {
        if (!paint) throw new TypeError("entry type not supported");
        observer.options = options;
        observer.connected = true;
      },
      disconnect() { observer.connected = false; },
    };
    return observer;
  }
  run(document, { hash }, on, (fn) => timers.push(fn), FakeObserver);
  return {
    classes,
    observer: () => observer,
    // The browser reports paint entries, then runs whatever was queued.
    paints(...names) {
      observer.callback({ getEntries: () => names.map((name) => ({ name })) }, observer);
      timers.splice(0).forEach((fn) => fn());
    },
    fire: (type) => (listeners.get(type) ?? []).forEach((fn) => fn({ type })),
    click(closest) {
      const target = { closest: (selector) => (closest ? { selector } : null) };
      docListeners.get("click").fn({ target });
    },
    clickCapture: () => docListeners.get("click").capture,
  };
}

test("the rest of the page is drawn just after the first contentful paint, not before", () => {
  const v = visit();
  assert.deepEqual(v.classes, []);
  assert.equal(v.observer().options.type, "paint");
  assert.equal(v.observer().options.buffered, true);
  v.paints("first-paint");
  assert.deepEqual(v.classes, [], "a paint with nothing in it yet does not count");
  v.paints("first-contentful-paint");
  assert.deepEqual(v.classes, ["first-screen-shown"]);
  assert.equal(v.observer().connected, false);
});

test("a visit that arrives with a #link gets every section at once", () => {
  const v = visit({ hash: "#faq-free" });
  assert.deepEqual(v.classes, ["first-screen-shown"]);
});

test("an in-page link draws everything before the browser scrolls", () => {
  const v = visit();
  assert.equal(v.clickCapture(), true, "in the capture phase, before the link's own handling");
  v.click(false);
  assert.deepEqual(v.classes, [], "a click on anything else does nothing");
  v.click(true);
  assert.deepEqual(v.classes, ["first-screen-shown"]);
});

test("a change of #link draws everything", () => {
  const v = visit();
  v.fire("hashchange");
  assert.deepEqual(v.classes, ["first-screen-shown"]);
});

test("a browser without paint timing draws the rest at load", () => {
  const v = visit({ paint: false });
  assert.deepEqual(v.classes, []);
  v.fire("load");
  assert.deepEqual(v.classes, ["first-screen-shown"]);
});

test("it happens once, whatever comes first", () => {
  const v = visit();
  v.paints("first-contentful-paint");
  v.fire("load");
  v.fire("hashchange");
  v.click(true);
  assert.deepEqual(v.classes, ["first-screen-shown"]);
});
