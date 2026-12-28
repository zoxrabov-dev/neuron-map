import assert from "node:assert/strict";
import test from "node:test";
import { manualTimers, openPage } from "./fake-dom.mjs";
import { createOrderForm } from "../../web/js/orderForm.js";
import { ApiError } from "../../web/js/api.js";

function open(api = {}) {
  const doc = openPage();
  const node = doc.getElementById("order-form");
  const output = doc.getElementById("estimate");
  const sent = [], created = [], errors = [];
  const timers = manualTimers();
  const form = createOrderForm(node, {
    api: {
      quote: async (order) => (sent.push(order), { total: 1138, km: 9.48 }),
      createOrder: async (order) => (sent.push(order), { id: 9 }),
      ...api,
    },
    output, timers,
    onCreated: (order) => created.push(order),
    onError: (error) => errors.push(error.code),
  });
  return { node, output, form, sent, created, errors, timers };
}

test("nöqtə seçilməyincə qiymət soruşulmur", async () => {
  const { form, sent, output } = open();
  await form.estimate();
  assert.equal(sent.length, 0);
  assert.equal(output.textContent, "—");
});

test("iki nöqtədən sonra qiymət göstərilir", async () => {
  const { form, sent, output } = open();
  await form.setPoint("40.37700,49.84500");
  await form.setPoint("40.41000,49.92000");
  assert.equal(output.textContent, "11.38 ₼ · 9.48 km");
  assert.equal(sent[0].pickup.point, "40.37700,49.84500");
  assert.equal(sent[0].dropoff.point, "40.41000,49.92000");
});

test("üçüncü nöqtə seçimi təzədən başlayır", async () => {
  const { form, output } = open();
  for (const point of ["40.1,49.1", "40.2,49.2", "40.3,49.3"]) await form.setPoint(point);
  assert.equal(output.textContent, "—");
});

test("yazanda qiymət bir dəfə soruşulur", async () => {
  const { node, form, sent, timers } = open();
  await form.setPoint("40.1,49.1");
  await form.setPoint("40.2,49.2");
  for (let i = 0; i < 3; i++) await node.elements.customer.fire("input");
  await timers.run();
  assert.equal(sent.length, 2);
});

test("göndəriləndən sonra forma boşalır", async () => {
  const { node, created } = open();
  node.elements.customer.value = " Aytən ";
  await node.fire("submit");
  assert.deepEqual(created, [{ id: 9 }]);
  assert.equal(node.elements.customer.value, "");
});

test("server xətası sahəni işarələyir", async () => {
  const { node, errors } = open({ createOrder: async () => { throw new ApiError("out_of_area", 400, "dropoff"); } });
  await node.fire("submit");
  assert.deepEqual(errors, ["out_of_area"]);
  assert.deepEqual(node.querySelectorAll(".invalid").map((n) => n.getAttribute("name")), ["dropoff_address"]);
});
