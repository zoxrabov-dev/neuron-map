import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { openPage } from "./fake-dom.mjs";
import { createPanel } from "../../web/js/panels.js";
import { createApi } from "../../web/js/api.js";

const sample = (name) => JSON.parse(readFileSync(new URL(`../fixtures/${name}.json`, import.meta.url), "utf8"));

function open(day = "2026-03-05") {
  const root = openPage().getElementById("panel");
  const asked = [];
  const api = {
    couriers: async () => sample("couriers").couriers,
    stats: async (wanted) => (asked.push(wanted), sample("stats")),
  };
  return { root, asked, panel: createPanel(root, { api, day: () => day }) };
}

test("kuryer paneli", async () => {
  const { root, panel } = open();
  await panel.open("couriers");
  assert.match(root.textContent, /Kuryerlər: 1 boş/);
  const rows = root.querySelectorAll("li");
  assert.match(rows[0].textContent, /Elvin \(velosiped\) — 1\/3, kassa 12\.50 ₼/);
  assert.match(rows[2].textContent, /növbədə deyil/);
  assert.deepEqual(rows.map((row) => row.className), ["", "busy", "off"]);
});

test("statistika paneli", async () => {
  const { root, asked, panel } = open();
  await panel.open("stats");
  assert.deepEqual(asked, ["2026-03-05"]);
  for (const piece of ["3 sifariş", "Gəlir: 2.50 ₼", "Orta vaxt: 40 dəq", "Yoldadır: 1", "Elvin — 1, 2.50 ₼"]) {
    assert.ok(root.textContent.includes(piece), piece);
  }
  const bars = root.querySelectorAll(".bars i");
  assert.equal(bars.length, 24);
  assert.equal(bars[10].style.height, "100%");
});

test("panel bağlananda gizlənir", async () => {
  const { root, panel } = open();
  await panel.open("couriers");
  assert.equal(root.classList.contains("hidden"), false);
  panel.close();
  assert.equal(root.classList.contains("hidden"), true);
  assert.equal(panel.current, null);
});

test("API xətası kod və sahə ilə atılır", async () => {
  const reply = (status, body) => async () => ({
    ok: status < 400, status, headers: { get: () => "application/json" }, json: async () => body,
  });
  const api = createApi({ fetch: reply(400, { error: "bad_phone", field: "phone" }) });
  await assert.rejects(api.config(), { code: "bad_phone", field: "phone", status: 400 });
  const offline = createApi({ fetch: async () => { throw new TypeError("yox"); } });
  await assert.rejects(offline.config(), { code: "offline" });
});

test("API süzgəci ünvana yazır", async () => {
  const seen = [];
  const api = createApi({
    fetch: async (path) => (seen.push(path), {
      ok: true, status: 200, headers: { get: () => "application/json" }, json: async () => ({ orders: [] }),
    }),
  });
  await api.orders({ status: "active", q: "" });
  await api.orders();
  assert.deepEqual(seen, ["/api/orders?status=active", "/api/orders"]);
});
