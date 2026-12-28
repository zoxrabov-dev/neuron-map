// Serverlə danışıq.

export class ApiError extends Error {
  constructor(code, status, field = null) {
    super(code);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
    this.field = field;
  }
}

function query(params) {
  const pairs = Object.entries(params).filter(([, value]) => value);
  return pairs.length ? "?" + new URLSearchParams(pairs) : "";
}

export function createApi({ fetch, operator = "" }) {
  async function request(method, path, body) {
    const headers = { Accept: "application/json" };
    if (operator) headers["X-Operator"] = operator;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    let response;
    try {
      response = await fetch(path, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError("offline", 0);
    }
    const isHtml = (response.headers.get("Content-Type") ?? "").startsWith("text/html");
    const data = isHtml ? await response.text() : await response.json();
    if (!response.ok) throw new ApiError(data.error ?? "unknown", response.status, data.field);
    return data;
  }

  return {
    config: () => request("GET", "/api/config"),
    orders: (filter = {}) => request("GET", "/api/orders" + query(filter)).then((r) => r.orders),
    createOrder: (order) => request("POST", "/api/orders", order),
    quote: (order) => request("POST", "/api/quote", order),
    setStatus: (id, status) => request("POST", `/api/orders/${id}/status`, { status }),
    assign: (id, courierId) => request("POST", `/api/orders/${id}/assign`, { courier_id: courierId }),
    receipt: (id) => request("GET", `/api/orders/${id}/receipt`),
    couriers: () => request("GET", "/api/couriers").then((r) => r.couriers),
    setShift: (id, on) => request("POST", `/api/couriers/${id}/shift`, { on }),
    points: () => request("GET", "/api/map").then((r) => r.points),
    stats: (day) => request("GET", `/api/stats/${day}`),
  };
}
