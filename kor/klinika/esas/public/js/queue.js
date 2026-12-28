import { qs, qsa, readAmount, writeAmount, sendCommand, showMessage } from './dom.js';

const CLOSED = ['cancelled', 'done', 'no_show'];

const statusOf = (row) => {
  const name = [...row.classList].find((c) => c.startsWith('status-'));
  return name ? name.slice('status-'.length) : '';
};

function setStatus(row, status, text) {
  row.classList.remove(`status-${statusOf(row)}`);
  row.classList.add(`status-${status}`);
  qs(row, '.col-status').textContent = text;
  if (CLOSED.includes(status)) {
    for (const button of qsa(row, 'button')) button.remove();
  }
}

export function refreshTotal(doc) {
  const target = qs(doc, '#queue-total');
  if (!target) return;
  const sum = qsa(doc, '.queue-row')
    .filter((row) => !['cancelled', 'no_show'].includes(statusOf(row)))
    .reduce((acc, row) => acc + readAmount(qs(row, '.col-price').textContent), 0);
  target.textContent = writeAmount(sum);
}

function localStamp(now) {
  const two = (n) => String(n).padStart(2, '0');
  const day = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
  return `${day} ${two(now.getHours())}:${two(now.getMinutes())}`;
}

export function markNext(doc, now) {
  const stamp = localStamp(now);
  let found = false;
  for (const row of qsa(doc, '.queue-row')) {
    const open = !CLOSED.includes(statusOf(row));
    const next = !found && open && row.dataset.start >= stamp;
    row.classList.toggle('is-next', next);
    if (next) found = true;
  }
}

export function mountQueue(doc, { fetch, now = () => new Date(), ask = () => true }) {
  const root = qs(doc, '#queue');
  if (!root) return null;

  async function onClick(event) {
    const button = event.target.closest('[data-command]');
    if (!button) return;
    if (button.dataset.ask && !ask(button.dataset.ask)) return;
    const row = button.closest('.queue-row');
    button.setAttribute('disabled', '');
    try {
      const result = await sendCommand(fetch, button.dataset.command, { id: Number(row.dataset.id) });
      setStatus(row, result.status, result.statusText);
      refreshTotal(doc);
      markNext(doc, now());
      if (result.note) showMessage(doc, result.note);
    } catch (error) {
      button.removeAttribute('disabled');
      showMessage(doc, error.message, 'error');
    }
  }

  root.addEventListener('click', onClick);
  refreshTotal(doc);
  markNext(doc, now());
  return { onClick };
}

if (typeof document !== 'undefined') {
  mountQueue(document, { fetch: window.fetch.bind(window), ask: (text) => window.confirm(text) });
}
