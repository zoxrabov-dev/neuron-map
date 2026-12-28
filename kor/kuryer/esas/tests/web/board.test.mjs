import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openPage } from "./fake-dom.mjs";
import { Board } from "../../web/js/board.js";
import { STATUS } from "../../web/js/util.js";

const { orders } = JSON.parse(readFileSync(new URL("../fixtures/orders.json", import.meta.url), "utf8"));
const now = () => new Date(2026, 2, 5, 14, 30);

function board() {
  const root = openPage().getElementById("order-list");
  return { root, board: new Board(root, { lateAfter: 90, now }) };
}

test("açıq sifarişlər göstərilir", () => {
  const { root, board: b } = board();
  assert.equal(b.render(orders), 2);
  assert.deepEqual(root.children.map((row) => row.dataset.id), ["3", "2"]);
});

test("süzgəclər", () => {
  const { board: b } = board();
  assert.deepEqual(["all", "new", "delivered", "cancelled"].map((f) => b.render(orders, f)), [3, 1, 1, 0]);
});

test("boş siyahının yazısı var", () => {
  const { root, board: b } = board();
  b.render([]);
  assert.match(root.textContent, /Sifariş yoxdur/);
});

test("sətirdə ünvan, kuryer, məbləğ və yaş görünür", () => {
  const { root, board: b } = board();
  b.render(orders);
  const text = root.children[1].textContent;
  for (const piece of ["K-260305-0002", "Fizuli 8 → Təbriz 20", "Elvin", "29.72 ₼", "2 saat 10 dəq", "Yoldadır"]) {
    assert.ok(text.includes(piece), piece);
  }
  assert.match(root.children[0].textContent, /kuryer yoxdur.*təcili/);
});

test("gecikən sifariş seçilir", () => {
  const { root, board: b } = board();
  b.render(orders, "all");
  assert.deepEqual(root.children.map((row) => row.classList.contains("late")), [false, true, false]);
});

test("düymələrin yazısı hala uyğundur", () => {
  const { root, board: b } = board();
  b.render(orders, "all");
  assert.deepEqual(root.children.map((row) => row.querySelectorAll("button").map((n) => n.textContent)), [
    ["Kuryer təyin et", "Ləğv et", "Qəbz"], ["Çatdırıldı", "Qəbz"], ["Qəbz"],
  ]);
});

test("hər halın öz rəngi var", () => {
  const css = readFileSync(new URL("../../web/style.css", import.meta.url), "utf8");
  const { root, board: b } = board();
  for (const status of Object.keys(STATUS)) {
    b.render([{ ...orders[0], status }], "all");
    const colored = root.children[0].classList.list.filter((name) =>
      new RegExp(`\\.${name}\\s*\\{[^}]*border-left-color`).test(css));
    assert.equal(colored.length, 1, status);
  }
});
