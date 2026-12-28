// Səhifələrin ortaq köməkçiləri

export const qs = (root, selector) => root.querySelector(selector);
export const qsa = (root, selector) => [...root.querySelectorAll(selector)];

export function make(doc, tag, { text, className, data, ...attrs } = {}) {
  const el = doc.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  for (const [key, value] of Object.entries(data || {})) el.dataset[key] = value;
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  return el;
}

export function showMessage(doc, text, kind = 'ok') {
  const box = qs(doc, '#message');
  if (!box) return;
  box.textContent = text;
  box.classList.toggle('message-error', kind === 'error');
  box.classList.remove('hidden');
}

export function readAmount(text) {
  return Number(text.replace('₼', '').replace(',', '.').trim());
}

export function writeAmount(value) {
  return `${value.toFixed(2).replace('.', ',')} ₼`;
}

async function readAnswer(response) {
  const answer = await response.json();
  if (!answer.ok) throw new Error(answer.message || 'Xəta baş verdi');
  return answer.result;
}

export async function getJson(fetch, url, params = {}) {
  const query = new URLSearchParams(params).toString();
  return readAnswer(await fetch(query ? `${url}?${query}` : url));
}

export async function sendCommand(fetch, command, args) {
  return readAnswer(await fetch('/api/command', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-klinika': '1' },
    body: JSON.stringify({ command, args }),
  }));
}
