import { createApp, seed } from '../../src/app.js';
import { parseHtml } from './dom.mjs';

// 2 mart 2026 bazar ertəsidir
export const MONDAY = '2026-03-02';
export const TUESDAY = '2026-03-03';

const DATA = {
  services: [
    { name: 'Müayinə', price: 4000, duration: 30 },
    { name: 'USM', price: 6050, duration: 60 },
    { name: 'Tam yoxlama', price: 125000, duration: 90 },
  ],
  doctors: [
    { fullName: 'Dr. Leyla', specialty: 'Terapevt', room: '101', hours: { 1: '09:00-13:00', 2: '09:00-13:00', 3: '14:00-18:00' } },
    { fullName: 'Dr. Rauf', specialty: 'Kardioloq', room: '204', hours: { 1: '10:00-16:00', 2: '10:00-16:00' } },
  ],
  users: [
    { login: 'admin', password: 'a-1', role: 'admin', fullName: 'Aysel Admin' },
    { login: 'qeydiyyat', password: 'q-1', role: 'reception', fullName: 'Qönçə Qeydiyyat' },
    { login: 'kassa', password: 'k-1', role: 'cashier', fullName: 'Kənan Kassa' },
    { login: 'leyla', password: 'l-1', role: 'doctor', fullName: 'Leyla Həkim', doctorId: 1 },
  ],
};

export function openKlinika(t, { at = '2026-03-02 08:30', settings = {}, fails = false } = {}) {
  const time = { now: null };
  const setTime = (stamp) => {
    const [y, mo, d, h, mi] = stamp.match(/\d+/g).map(Number);
    time.now = new Date(y, mo - 1, d, h, mi);
  };
  setTime(at);
  const sent = [];
  const line = { down: fails };
  const errors = [];
  const app = createApp({
    clock: () => new Date(time.now),
    transport: (message) => {
      if (line.down) throw new Error('xətt yoxdur');
      sent.push(message);
    },
    settings,
    secret: 'sinaq',
    onError: (error) => errors.push(error),
  });
  seed(app, DATA);
  t.after(() => app.close());

  const guest = { fullName: 'Nigar Quliyeva', phone: '050 111 22 33' };
  return {
    app,
    sent,
    line,
    errors,
    setTime,
    now: () => new Date(time.now),
    book: (extra = {}) => app.booking.book({ doctorId: 1, serviceId: 1, date: TUESDAY, time: '10:00', ...guest, ...extra }),
    // Növbədəki mesajları göndərir və mətnlərini verir
    messages() {
      app.notifier.flush();
      return sent.map((m) => m.body);
    },
  };
}

export async function openSite(t, options) {
  const klinika = openKlinika(t, options);
  const server = await klinika.app.listen(0);
  t.after(() => new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  }));
  const base = `http://127.0.0.1:${server.address().port}`;

  async function login(name) {
    const cookies = {};
    const visit = async (path, init = {}) => {
      const cookie = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join('; ');
      const response = await fetch(base + path, { redirect: 'manual', ...init, headers: { cookie, ...init.headers } });
      for (const line of response.headers.getSetCookie()) {
        const [, key, value] = /^([^=]+)=([^;]*)/.exec(line);
        cookies[key] = value;
      }
      return response;
    };
    const user = DATA.users.find((u) => u.login === name);
    if (user) {
      await visit('/login', { method: 'POST', body: new URLSearchParams({ login: name, password: user.password }) });
    }
    return {
      visit,
      page: async (path) => parseHtml(await (await visit(path)).text()),
      get: async (path) => (await visit(path)).json(),
      post: (path, body, type = 'application/json') => visit(path, {
        method: 'POST',
        headers: { 'content-type': type, 'x-klinika': '1' },
        body: type === 'application/json' ? JSON.stringify(body) : body,
      }),
      async command(command, args) {
        return (await this.post('/api/command', { command, args })).json();
      },
    };
  }
  return { ...klinika, base, login };
}
