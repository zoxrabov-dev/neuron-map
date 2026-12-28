import { qs, qsa, make, getJson, sendCommand, showMessage } from './dom.js';

const FIELDS = ['doctorId', 'serviceId', 'date', 'time', 'fullName', 'phone'];

export function readForm(form) {
  const values = {};
  for (const name of FIELDS) values[name] = qs(form, `[name=${name}]`).value;
  values.doctorId = Number(values.doctorId);
  values.serviceId = Number(values.serviceId);
  return values;
}

export function mountBooking(doc, { fetch }) {
  const form = qs(doc, '#book-form');
  if (!form) return null;
  const box = qs(form, '#slots');
  const timeInput = qs(form, '[name=time]');

  function drawSlots(slots) {
    box.textContent = '';
    timeInput.value = '';
    if (!slots.length) {
      box.append(make(doc, 'p', { text: 'Bu gün boş vaxt yoxdur', className: 'empty' }));
      return;
    }
    for (const time of slots) {
      box.append(make(doc, 'button', { text: time, className: 'slot', type: 'button', data: { time } }));
    }
  }

  async function loadSlots() {
    const { doctorId, serviceId, date } = readForm(form);
    if (!doctorId || !date) return;
    try {
      drawSlots(await getJson(fetch, '/api/slots', { doctor: doctorId, service: serviceId, date }));
    } catch (error) {
      drawSlots([]);
      showMessage(doc, error.message, 'error');
    }
  }

  function choose(event) {
    const button = event.target.closest('.slot');
    if (!button) return;
    for (const other of qsa(box, '.slot')) other.classList.toggle('is-chosen', other === button);
    timeInput.value = button.dataset.time;
  }

  async function submit(event) {
    event.preventDefault();
    const values = readForm(form);
    if (!values.time) {
      showMessage(doc, 'Saatı seçin', 'error');
      return;
    }
    try {
      const result = await sendCommand(fetch, 'appointment.book', values);
      showMessage(doc, result.note);
      await loadSlots();
    } catch (error) {
      showMessage(doc, error.message, 'error');
    }
  }

  for (const name of ['doctorId', 'serviceId', 'date']) {
    qs(form, `[name=${name}]`).addEventListener('change', loadSlots);
  }
  box.addEventListener('click', choose);
  form.addEventListener('submit', submit);
  return { loadSlots, submit };
}

if (typeof document !== 'undefined') {
  mountBooking(document, { fetch: window.fetch.bind(window) })?.loadSlots();
}
