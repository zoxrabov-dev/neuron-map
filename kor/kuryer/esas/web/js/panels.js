// Yan panel: adı ilə açılır.
import { STATUS, el, formatMoney, parseMoney } from "./util.js";

const VEHICLES = { foot: "piyada", bike: "velosiped", car: "maşın" };

const PANELS = {
  async couriers({ doc, api }) {
    const list = await api.couriers();
    const free = list.filter((c) => c.on_shift && c.load < c.limit).length;
    return [
      el(doc, "h2", {}, `Kuryerlər: ${free} boş`),
      el(doc, "ul", {}, list.map((c) => courierRow(doc, c))),
    ];
  },

  async stats({ doc, api, day }) {
    const data = await api.stats(day);
    const peak = Math.max(1, ...data.hours);
    const states = Object.entries(data.by_status).map(([name, count]) =>
      el(doc, "li", { data: { status: name } }, `${STATUS[name].label}: ${count}`));
    return [
      el(doc, "h2", {}, `${data.day}: ${data.total} sifariş`),
      el(doc, "p", { class: "revenue" }, `Gəlir: ${formatMoney(data.revenue)}`),
      el(doc, "p", { class: "average" },
        data.average_minutes === null ? "Orta vaxt: —" : `Orta vaxt: ${data.average_minutes} dəq`),
      el(doc, "p", { class: data.late ? "busy" : "" }, `Gecikən: ${data.late}`),
      el(doc, "ul", { class: "states" }, states),
      el(doc, "ol", { class: "top-couriers" }, data.by_courier.map((c) =>
        el(doc, "li", {}, `${c.name} — ${c.delivered}, ${formatMoney(c.earned)}`))),
      el(doc, "div", { class: "bars" }, data.hours.map((count, hour) =>
        el(doc, "i", { title: `${hour}:00 — ${count}`, style: { height: `${(count / peak) * 100}%` } }))),
    ];
  },
};

function courierRow(doc, courier) {
  const state = courier.on_shift ? `${courier.load}/${courier.limit}` : "növbədə deyil";
  const mark = !courier.on_shift ? "off" : courier.load >= courier.limit ? "busy" : "";
  return el(doc, "li", { class: mark, data: { id: courier.id } },
    `${courier.name} (${VEHICLES[courier.vehicle]}) — ${state}, kassa ${formatMoney(courier.cash)}`);
}

export function createPanel(root, { api, day }) {
  const doc = root.ownerDocument;
  let current = null;

  function show(name, nodes) {
    current = name;
    root.replaceChildren(...nodes);
    root.classList.remove("hidden");
  }

  return {
    get current() {
      return current;
    },

    async open(name) {
      show(name, await PANELS[name]({ doc, api, day: day() }));
    },

    /** Hazır HTML serverdən gəlir; cəmi başlığa da çıxarılır */
    async receipt(id) {
      const holder = el(doc, "div", { class: "receipt-holder" });
      holder.innerHTML = await api.receipt(id);
      const total = parseMoney(holder.querySelector(".receipt-total").textContent);
      show("receipt", [el(doc, "h2", {}, `Alınacaq: ${formatMoney(total)}`), holder]);
    },

    async refresh() {
      if (current in PANELS) await this.open(current);
    },

    close() {
      current = null;
      root.replaceChildren();
      root.classList.add("hidden");
    },
  };
}
