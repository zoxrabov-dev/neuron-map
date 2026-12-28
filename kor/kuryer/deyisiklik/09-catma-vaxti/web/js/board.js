// Sifariş siyahısı.
import { STATUS, ageText, el, formatMoney, isOpen, minutesSince } from "./util.js";

export class Board {
  constructor(root, { lateAfter = 90, now = () => new Date() } = {}) {
    this.root = root;
    this.doc = root.ownerDocument;
    this.lateAfter = lateAfter;
    this.now = now;
    this.selected = null;
  }

  static matches(order, filter) {
    if (filter === "all") return true;
    if (filter === "active") return isOpen(order.status);
    return order.status === filter;
  }

  render(orders, filter = "active") {
    const visible = orders.filter((order) => Board.matches(order, filter));
    const rows = visible.map((order) => this.row(order));
    if (!rows.length) rows.push(el(this.doc, "li", { class: "empty" }, "Sifariş yoxdur"));
    this.root.replaceChildren(...rows);
    return visible.length;
  }

  row(order) {
    const age = minutesSince(order.created_at, this.now());
    const classes = ["order", `status-${order.status}`];
    if (isOpen(order.status) && age > this.lateAfter) classes.push("late");
    if (order.id === this.selected) classes.push("selected");
    const courier = order.courier ? order.courier.name : "kuryer yoxdur";
    return el(
      this.doc,
      "li",
      { class: classes.join(" "), data: { id: order.id } },
      el(this.doc, "span", { class: "order-code" }, order.code),
      el(
        this.doc,
        "span",
        { class: "order-info" },
        `${order.pickup.address} → ${order.dropoff.address}`,
        el(this.doc, "small", {}, ` ${courier}`),
        el(this.doc, "small", { class: "order-age" }, ` ${ageText(age)}`),
        isOpen(order.status) && order.eta_min
          ? el(this.doc, "small", { class: "order-eta" }, ` · yol ~${order.eta_min} dəq`)
          : null,
      ),
      el(
        this.doc,
        "span",
        { class: "order-price" },
        formatMoney(order.price + order.cod),
        order.express ? el(this.doc, "em", {}, " təcili") : null,
      ),
      el(this.doc, "span", { class: "order-actions" }, this.buttons(order)),
    );
  }

  buttons(order) {
    const { label, next, action } = STATUS[order.status];
    const list = [el(this.doc, "span", { class: "order-status" }, label)];
    if (next) list.push(this.button("next", action));
    if (order.status === "new" || order.status === "assigned") {
      list.push(this.button("cancel", "Ləğv et"));
    }
    list.push(this.button("receipt", "Qəbz"));
    return list;
  }

  button(action, text) {
    return el(this.doc, "button", { type: "button", data: { action } }, text);
  }
}
