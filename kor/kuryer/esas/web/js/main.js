// Dispetçer səhifəsi: hissələri birləşdirir.
import { createApi } from "./api.js";
import { Board } from "./board.js";
import { createMap } from "./map.js";
import { createOrderForm } from "./orderForm.js";
import { createPanel } from "./panels.js";
import { createStore } from "./store.js";
import { STATUS, dayKey, errorText, formatMoney } from "./util.js";

const REFRESH_MS = 15000;

export async function start({ document, fetch, storage = null, now = () => new Date(), timers = globalThis }) {
  const $ = (id) => document.getElementById(id);
  const api = createApi({ fetch, operator: storage?.getItem("kuryer.operator") ?? "dispetcer" });
  const config = await api.config();
  const store = createStore({ orders: [], filter: "active" }, storage);
  store.keep("filter");

  const board = new Board($("order-list"), { lateAfter: config.late_after_minutes, now });
  const panel = createPanel($("panel"), { api, day: () => dayKey(now()) });
  const form = createOrderForm($("order-form"), {
    api,
    output: $("estimate"),
    timers,
    onCreated(order) {
      store.set("orders", [order, ...store.get("orders")]);
      toast(`${order.code} qəbul olundu`);
      return map();
    },
    onError: (error) => toast(errorText(error.code), "error"),
  });
  const cityMap = createMap($("map"), config.map, (point) => form.setPoint(point));

  function toast(text, kind = "") {
    const box = $("toast");
    box.textContent = text;
    box.className = `toast ${kind}`.trim();
    timers.setTimeout(() => box.classList.add("hidden"), 4000);
  }

  function draw() {
    const orders = store.get("orders");
    const filter = store.get("filter");
    board.render(orders, filter);
    for (const button of document.querySelectorAll("[data-filter]")) {
      button.classList.toggle("selected", button.dataset.filter === filter);
    }
    const today = orders.filter((o) => o.created_at.startsWith(dayKey(now())) && o.status !== "cancelled");
    const sum = today.reduce((acc, o) => acc + o.price, 0);
    $("day-total").textContent = `Bu gün: ${today.length} sifariş, ${formatMoney(sum, config.currency.symbol)}`;
  }

  async function map() {
    cityMap.setPoints(await api.points());
  }

  async function refresh() {
    store.set("orders", await api.orders());
    await map();
    await panel.refresh();
  }

  function replaceOrder(fresh) {
    const orders = store.get("orders");
    const index = orders.findIndex((order) => order.id === fresh.id);
    orders[index] = fresh;
    store.set("orders", orders);
  }

  const actions = {
    async next(order) {
      replaceOrder(await api.setStatus(order.id, STATUS[order.status].next));
      await map();
    },
    async cancel(order) {
      replaceOrder(await api.setStatus(order.id, "cancelled"));
      await map();
    },
    async receipt(order) {
      board.selected = order.id;
      cityMap.showRoute(order.route);
      await panel.receipt(order.id);
      draw();
    },
  };

  async function onListClick(event) {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const id = Number(button.closest("[data-id]").dataset.id);
    const order = store.get("orders").find((item) => item.id === id);
    try {
      await actions[button.dataset.action]?.(order);
    } catch (error) {
      toast(errorText(error.code), "error");
    }
  }

  store.subscribe("orders", draw);
  store.subscribe("filter", draw);
  $("order-list").addEventListener("click", onListClick);
  for (const button of document.querySelectorAll("[data-filter]")) {
    button.addEventListener("click", () => store.set("filter", button.dataset.filter));
  }
  for (const button of document.querySelectorAll("[data-panel]")) {
    const name = button.dataset.panel;
    button.addEventListener("click", () => (panel.current === name ? panel.close() : panel.open(name)));
  }

  await refresh();
  return { refresh, store, panel, form };
}

if (typeof window !== "undefined") {
  start({ document: window.document, fetch: window.fetch.bind(window), storage: window.localStorage })
    .then(({ refresh }) => window.setInterval(refresh, REFRESH_MS));
}
