import assert from "node:assert/strict";
import test from "node:test";
import { memoryStorage, openPage } from "./fake-dom.mjs";
import { createMap, createProjection, parseRoute } from "../../web/js/map.js";
import { createStore } from "../../web/js/store.js";

const OPTIONS = { bounds: [40, 49, 41, 51], width: 400, height: 200 };

test("şimal yuxarıdadır, şərq sağda", () => {
  const { toPixel } = createProjection(OPTIONS);
  assert.deepEqual(toPixel({ lat: 41, lng: 49 }), { x: 0, y: 0 });
  assert.deepEqual(toPixel({ lat: 40.25, lng: 50.5 }), { x: 300, y: 150 });
});

test("pikseldən nöqtəyə və geri", () => {
  const projection = createProjection(OPTIONS);
  const text = projection.toPoint({ x: 100, y: 50 });
  assert.equal(text, "40.75000,49.50000");
  assert.deepEqual(projection.toPixel(parseRoute(text)[0]), { x: 100, y: 50 });
});

test("nöqtələr növünə görə çəkilir", () => {
  const root = openPage().getElementById("map");
  const map = createMap(root, OPTIONS);
  map.setPoints([
    { kind: "courier", id: 1, label: "Elvin", point: "40.5,50" },
    { kind: "pickup", id: 4, label: "Nizami 12", point: "40.75,49.5" },
  ]);
  const [courier] = root.querySelectorAll(".marker-courier");
  assert.deepEqual([courier.style.left, courier.style.top, courier.getAttribute("title")], ["200px", "100px", "Elvin"]);
  map.showRoute("40.5,50;40.75,49.5");
  assert.equal(root.querySelectorAll(".marker-route").length, 9);
  map.showRoute(null);
  assert.equal(root.children.length, 2);
});

test("xəritəyə basanda nöqtə verilir", async () => {
  const root = openPage().getElementById("map");
  const picked = [];
  createMap(root, OPTIONS, (point) => picked.push(point));
  await root.fire("click", { offsetX: 200, offsetY: 100 });
  assert.deepEqual(picked, ["40.50000,50.00000"]);
});

test("abunəçi yeni dəyəri alır, çıxandan sonra almır", () => {
  const store = createStore({ filter: "active" });
  const seen = [];
  const stop = store.subscribe("filter", (value) => seen.push(value));
  store.set("filter", "new");
  stop();
  store.set("filter", "all");
  assert.deepEqual(seen, ["new"]);
  assert.equal(store.get("filter"), "all");
});

test("saxlanan açar növbəti açılışda qayıdır", () => {
  const storage = memoryStorage();
  const first = createStore({ filter: "active", page: 1 }, storage);
  first.keep("filter");
  first.set("filter", "delivered");
  first.set("page", 7);
  const second = createStore({ filter: "active", page: 1 }, storage);
  second.keep("filter");
  assert.deepEqual([second.get("filter"), second.get("page")], ["delivered", 1]);
});
