import assert from "node:assert/strict";
import test from "node:test";
import { openPage } from "./fake-dom.mjs";
import * as util from "../../web/js/util.js";

test("məbləğ yazılır və geri oxunur", () => {
  assert.equal(util.formatMoney(1240), "12.40 ₼");
  assert.equal(util.formatMoney(-305), "-3.05 ₼");
  for (const value of [0, 7, 1240, 125000]) assert.equal(util.parseMoney(util.formatMoney(value)), value);
  assert.equal(util.parseMoney("12,4"), 1240);
});

test("server vaxtından keçən dəqiqə", () => {
  assert.equal(util.minutesSince("2026-03-05T14:10:00", new Date(2026, 2, 5, 15, 0, 30)), 50);
});

test("yaş mətni", () => {
  assert.deepEqual([0, 5, 59, 60, 135, 1500].map(util.ageText),
    ["indicə", "5 dəq", "59 dəq", "1 saat 0 dəq", "2 saat 15 dəq", "1 gün"]);
});

test("gün açarı yerli tarixdir", () => {
  assert.equal(util.dayKey(new Date(2026, 2, 5, 0, 5)), "2026-03-05");
});

test("element qurulur", () => {
  const node = util.el(openPage(), "button", { class: "a b", data: { userId: 5 }, disabled: true, title: null }, "Bas", null, ["!"]);
  assert.equal(node.textContent, "Bas!");
  assert.ok(node.matches("button.a.b[disabled]"));
  assert.equal(node.getAttribute("data-user-id"), "5");
  assert.equal(node.getAttribute("title"), null);
});

test("bağlı hallar", () => {
  assert.deepEqual(Object.keys(util.STATUS).filter((s) => !util.isOpen(s)), ["delivered", "returned", "cancelled"]);
});

test("bilinməyən xətanın ümumi mətni var", () => {
  assert.match(util.errorText("no_courier"), /kuryer/);
  assert.match(util.errorText("nəsə"), /Alınmadı/);
});
