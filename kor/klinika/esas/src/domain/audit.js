import { stampOf } from '../util/dates.js';

export function createAudit({ repos, bus, clock }) {
  function write(payload, event) {
    const source = payload.appointment ?? payload;
    const { appointment, ...rest } = payload;
    repos.audit.insert({ event, refId: source.id ?? null, data: JSON.stringify(rest), at: stampOf(clock()) });
  }

  function recent({ prefix = '', limit = 50 } = {}) {
    return repos.audit
      .query('SELECT * FROM audit_log WHERE event LIKE ? ORDER BY id DESC LIMIT ?', `${prefix}%`, limit)
      .map((row) => ({ ...row, data: JSON.parse(row.data) }));
  }

  return { recent, listen: () => bus.on('*', write) };
}
