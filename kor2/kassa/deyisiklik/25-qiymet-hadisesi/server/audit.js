'use strict';

const fmt = require('./util/format');

// Jurnala düşən hadisələr və onların mətni
const WATCH = {
  sale: {
    completed: s => `Satış ${s.no}, ${fmt.money(s.total)}`,
    returned: r => `Qaytarma ${r.no}, çek ${r.saleNo}, ${fmt.money(r.total)}`
  },
  shift: {
    opened: s => `Növbə ${s.id} açıldı, kassada ${fmt.money(s.float)}`,
    closed: s => `Növbə ${s.id} bağlandı, sayılan ${fmt.money(s.counted)}`
  },
  product: {
    repriced: p => `${p.name}: ${fmt.money(p.from)} → ${fmt.money(p.to)}`
  }
};

function attachAudit(bus, store, clock) {
  Object.entries(WATCH).forEach(([kind, events]) => {
    Object.entries(events).forEach(([what, describe]) => {
      const event = kind + ':' + what;
      bus.on(event, payload => {
        store.insert('audit', {
          at: fmt.timestamp(clock()),
          who: payload.cashierId || payload.who || null,
          event,
          text: describe(payload)
        });
      });
    });
  });
}

module.exports = attachAudit;
