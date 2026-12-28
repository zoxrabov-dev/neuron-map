// Bütöv səhifə əsl Python arxa tərəfi ilə.
import assert from "node:assert/strict";
import test, { after, beforeEach } from "node:test";
import { startBackend } from "./backend.mjs";
import { manualTimers, memoryStorage, openPage } from "./fake-dom.mjs";
import { start } from "../../web/js/main.js";

const backend = startBackend();
after(() => backend.stop());
beforeEach(async () => {
  await backend.at("2026-03-05T14:00:00");
  await backend.reset();
});

async function open({ storage = memoryStorage(), minute = 0 } = {}) {
  const document = openPage();
  const page = await start({
    document, storage, fetch: backend.fetch, timers: manualTimers(),
    now: () => new Date(2026, 2, 5, 14, minute),
  });
  const $ = (selector) => document.querySelector(selector);
  const field = (title) => {
    const label = document.querySelectorAll("#order-form label")
      .find((node) => node.textContent.match(/\p{L}+/u)[0] === title);
    return label ? label.querySelector("input") : $("#order-form").elements[title];
  };
  const fill = (values) => {
    for (const [title, value] of Object.entries(values)) {
      const input = field(title);
      if (typeof value === "boolean") input.checked = value;
      else input.value = value;
    }
  };
  const button = (text) => document.querySelectorAll("button").find((node) => node.textContent === text);
  const press = (text) => button(text).fire("click");
  return { ...page, document, $, fill, button, press, list: () => $("#order-list").textContent };
}

const ORDER = {
  Müştəri: "Aytən", Telefon: "050 123 45 67",
  Haradan: "Nizami 12", pickup_point: "40.37700,49.84500",
  Hara: "Təbriz 20", dropoff_point: "40.40500,49.87000",
};

async function place(page, extra = {}) {
  page.fill({ ...ORDER, ...extra });
  await page.$("#order-form").fire("submit");
}

test("formadan verilən sifariş siyahıya düşür", async () => {
  const page = await open();
  await place(page, { Mal: "25,50" });
  assert.match(page.list(), /K-260305-0001/);
  assert.match(page.list(), /Nizami 12 → Təbriz 20 Rauf/);
  assert.match(page.list(), /29\.74 ₼/);
  assert.match(page.$("#toast").textContent, /K-260305-0001 qəbul olundu/);
  assert.equal(page.$("#day-total").textContent, "Bu gün: 1 sifariş, 4.24 ₼");
});

test("göstərilən qiymət sifarişin qiyməti ilə eynidir", async () => {
  const page = await open();
  page.fill({ ...ORDER, Çəki: "3,2", Təcili: true });
  await page.form.estimate();
  const shown = page.$("#estimate").textContent.split(" · ")[0];
  await page.$("#order-form").fire("submit");
  assert.equal(page.$(".order-price").textContent, `${shown} təcili`);
});

test("ağır yük maşın olmayanda kuryersiz qalır", async () => {
  const page = await open();
  await place(page, { Çəki: "15" });
  assert.match(page.list(), /kuryer yoxdur/);
  await page.press("Kuryer təyin et");
  assert.equal(page.$("#toast").textContent, "Yaxınlıqda boş kuryer yoxdur");
});

test("sifariş addım-addım çatdırılır", async () => {
  const page = await open();
  await place(page);
  const seen = [];
  for (const step of ["Götürüldü", "Yola düşdü", "Çatdırıldı"]) {
    seen.push(page.$(".order-status").textContent);
    await page.press(step);
  }
  assert.deepEqual(seen, ["Kuryer gedir", "Götürülüb", "Yoldadır"]);
  assert.match(page.list(), /Sifariş yoxdur/);
  await page.press("Çatdırılan");
  assert.equal(page.$(".order-status").textContent, "Çatdırılıb");
});

test("ləğv olunan sifariş açıq siyahıdan çıxır", async () => {
  const page = await open();
  await place(page);
  await page.press("Ləğv et");
  assert.match(page.list(), /Sifariş yoxdur/);
  assert.equal(page.$("#day-total").textContent, "Bu gün: 0 sifariş, 0.00 ₼");
});

test("qəbz açılır, alınacaq məbləğ və marşrut görünür", async () => {
  const page = await open();
  await place(page, { Mal: "10" });
  await page.press("Qəbz");
  assert.match(page.$("#panel h2").textContent, /Alınacaq: 14\.24 ₼/);
  assert.match(page.$("#panel").textContent, /Qəbz K-260305-0001/);
  assert.equal(page.document.querySelectorAll(".marker-route").length, 9);
});

test("böyük məbləğ qəbzdə düz toplanır", async () => {
  const page = await open();
  await place(page, { Mal: "1250" });
  await page.press("Qəbz");
  assert.match(page.$("#panel h2").textContent, /Alınacaq: 1254\.24 ₼/);
});

test("xəritədə kuryerlər və götürüləcək yer", async () => {
  const page = await open();
  const labels = () => page.document.querySelectorAll(".marker").map((m) => `${m.dataset.kind}:${m.getAttribute("title")}`);
  assert.deepEqual(labels(), ["courier:Elvin", "courier:Rauf"]);
  await place(page);
  assert.deepEqual(labels().slice(2), ["pickup:Nizami 12"]);
  await page.press("Götürüldü");
  assert.deepEqual(labels().slice(2), ["dropoff:Təbriz 20"]);
});

test("xəritədən seçilən yer qiyməti göstərir", async () => {
  const page = await open();
  await page.$("#map").fire("click", { offsetX: 144, offsetY: 272 });
  await page.$("#map").fire("click", { offsetX: 180, offsetY: 224 });
  assert.match(page.$("#estimate").textContent, /^\d+\.\d\d ₼ · \d+(\.\d+)? km$/);
});

test("kuryer panelində yük və kassa", async () => {
  const page = await open();
  await place(page, { Mal: "10" });
  await page.press("Kuryerlər");
  assert.match(page.$("#panel").textContent, /Kuryerlər: 2 boş/);
  assert.match(page.$("#panel").textContent, /Rauf \(piyada\) — 1\/3, kassa 0\.00 ₼/);
  for (const step of ["Götürüldü", "Yola düşdü", "Çatdırıldı"]) await page.press(step);
  await page.refresh();
  assert.match(page.$("#panel").textContent, /Rauf \(piyada\) — 0\/3, kassa 14\.24 ₼/);
});

test("statistika paneli günün işini göstərir", async () => {
  const page = await open();
  await place(page);
  await page.press("Götürüldü");
  await page.press("Yola düşdü");
  await backend.at("2026-03-05T14:35:00");
  await page.press("Çatdırıldı");
  await page.press("Statistika");
  const text = page.$("#panel").textContent;
  for (const piece of ["2026-03-05: 1 sifariş", "Gəlir: 4.24 ₼", "Orta vaxt: 35 dəq", "Çatdırılıb: 1", "Rauf — 1"]) {
    assert.ok(text.includes(piece), piece);
  }
});

test("səhv telefon sahəni işarələyir", async () => {
  const page = await open();
  await place(page, { Telefon: "123" });
  assert.equal(page.$("#toast").textContent, "Telefon nömrəsi düz deyil");
  assert.equal(page.$(".invalid").getAttribute("name"), "phone");
});

test("seçilən süzgəc və operator yadda qalır", async () => {
  const storage = memoryStorage({ "kuryer.operator": "Leyla" });
  const page = await open({ storage });
  await place(page);
  await page.press("Hamısı");
  const again = await open({ storage });
  assert.equal(again.$(".selected").textContent, "Hamısı");
  const { steps } = await (await backend.fetch("/api/orders/1/history")).json();
  assert.deepEqual(steps.map((step) => step.operator).sort(), ["Leyla", "auto"]);
});

test("köhnə açıq sifariş gecikən kimi görünür", async () => {
  await backend.at("2026-03-05T12:00:00");
  await place(await open());
  const page = await open({ minute: 10 });
  assert.match(page.list(), /2 saat 10 dəq/);
  assert.ok(page.$(".order").classList.contains("late"));
});
