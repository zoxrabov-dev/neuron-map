// Yeni sifariş forması: oxumaq, qiyməti qabaqcadan göstərmək, göndərmək.
import { debounce, errorText, formatMoney } from "./util.js";

const FIELD_INPUTS = {
  pickup: "pickup_address",
  dropoff: "dropoff_address",
};

/** Formadakı dəyərlər -> serverə gedən sifariş */
export function readForm(form) {
  const text = (name) => (form.elements[name]?.value ?? "").trim();
  const kilos = Number(text("weight").replace(",", ".")) || 0;
  return {
    customer: text("customer"),
    phone: text("phone"),
    pickup: { address: text("pickup_address"), point: text("pickup_point") },
    dropoff: { address: text("dropoff_address"), point: text("dropoff_point") },
    weight: Math.round(kilos * 1000),
    cod: text("cod"),
    express: Boolean(form.elements.express?.checked),
    note: text("note"),
  };
}

export function createOrderForm(form, { api, output, onCreated, onError, wait = 300, timers }) {
  function markInvalid(field) {
    for (const input of form.querySelectorAll(".invalid")) input.classList.remove("invalid");
    if (!field) return;
    form.elements[FIELD_INPUTS[field] ?? field]?.classList.add("invalid");
  }

  async function estimate() {
    const order = readForm(form);
    if (!order.pickup.point || !order.dropoff.point) {
      output.textContent = "—";
      return;
    }
    try {
      const { total, km } = await api.quote(order);
      output.textContent = `${formatMoney(total)} · ${km} km`;
    } catch (error) {
      output.textContent = errorText(error.code);
    }
  }

  async function submit() {
    markInvalid(null);
    try {
      const created = await api.createOrder(readForm(form));
      form.reset();
      output.textContent = "—";
      await onCreated(created);
    } catch (error) {
      markInvalid(error.field);
      onError(error);
    }
  }

  /** Xəritədən seçilən yer: əvvəl haradan, sonra hara */
  function setPoint(point) {
    const { pickup_point: from, dropoff_point: to } = form.elements;
    if (!from.value || to.value) {
      from.value = point;
      to.value = "";
    } else {
      to.value = point;
    }
    return estimate();
  }

  form.addEventListener("input", debounce(estimate, wait, timers));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    return submit();
  });

  return { estimate, submit, setPoint };
}
