import assert from "node:assert/strict";
import test from "node:test";
import { loadRazorpay } from "../../src/utils/loadRazorpay.js";

test("checkout retries after a script network error and shares one pending load", async (t) => {
  const scripts = [];
  const window = {};
  globalThis.window = window;
  globalThis.document = {
    createElement() {
      return { removed: false, remove() { this.removed = true; } };
    },
    body: { appendChild(script) { scripts.push(script); } },
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });

  const first = loadRazorpay();
  assert.equal(loadRazorpay(), first);
  assert.equal(scripts.length, 1);
  scripts[0].onerror();
  await assert.rejects(first, /Failed to load Razorpay checkout/);
  assert.equal(scripts[0].removed, true);

  const retry = loadRazorpay();
  assert.equal(scripts.length, 2);
  scripts[1].onload();
  await assert.rejects(retry, /did not initialize/);
  assert.equal(scripts[1].removed, true);

  const success = loadRazorpay();
  window.Razorpay = function () {};
  scripts[2].onload();
  assert.equal(await success, true);
  assert.equal(await loadRazorpay(), true);
  assert.equal(scripts.length, 3);
});

test("an unresponsive script times out and the next attempt can proceed", async (t) => {
  const scripts = [];
  let expire;
  t.mock.method(globalThis, "setTimeout", (callback, ms) => {
    assert.equal(ms, 15000);
    expire = callback;
    return 1;
  });
  t.mock.method(globalThis, "clearTimeout", () => {});
  globalThis.window = {};
  globalThis.document = {
    createElement() {
      return { removed: false, remove() { this.removed = true; } };
    },
    body: { appendChild(script) { scripts.push(script); } },
  };
  t.after(() => { delete globalThis.window; delete globalThis.document; });

  const first = loadRazorpay();
  expire();
  await assert.rejects(first, /took too long/);
  assert.equal(scripts[0].removed, true);

  const retry = loadRazorpay();
  globalThis.window.Razorpay = function () {};
  scripts[1].onload();
  assert.equal(await retry, true);
});
