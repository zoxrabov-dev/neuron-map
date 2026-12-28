// Brauzer tərəfi: zal planını və qapı sayğacını canlı yeniləyir.
const SEAT_CLASS = {
  held: 'seat--held',
  released: 'seat--free',
  sold: 'seat--sold',
};

export function applySeat(root, message) {
  const button = root.querySelector(`[data-seat="${message.label}"]`);
  const next = SEAT_CLASS[message.kind];
  if (!button || !next) return false;
  for (const name of Object.values(SEAT_CLASS)) button.classList.remove(name);
  button.classList.add(next);
  button.disabled = next !== SEAT_CLASS.released;
  return true;
}

export function applyGate(root) {
  const counter = root.querySelector('#gate-count');
  if (!counter) return;
  counter.textContent = String(Number(counter.textContent || 0) + 1);
}

export function attachLive(root, source) {
  source.addEventListener('seat', (event) => applySeat(root, JSON.parse(event.data)));
  source.addEventListener('gate', () => applyGate(root));
  return () => source.close();
}

// Seçilmiş yerlər səbətə ayrıca sorğu ilə göndərilir.
export async function holdSeats(cartId, labels, request = fetch) {
  const response = await request(`/api/carts/${cartId}/seats`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ seats: labels }),
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error.message);
  return body;
}
