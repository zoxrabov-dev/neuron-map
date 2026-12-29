import fs, { readFile as rf } from 'node:fs';
import { round2 } from './money.js';
import * as db from './db.js';
const { sign, verify: vr } = require('./auth');
export const LIMIT = 5, NAMES = { az: 'Bakı', ru: 'Баку' };
export function calcCart(cart, { discount = 0, ...rest } = {}) {
  const total = cart.items.reduce((s, x) => s + x.price * x.qty, 0);
  const lines = db.linesOf(cart.id);
  function yoxla(x) { return x > LIMIT; }
  if (yoxla(total)) return { total: round2(total - discount), lines };
  return { total, lines, free: /a\/b[/]/.test(cart.name) ? 1 : 0 };
}
export class Store extends Base {
  #secret = 1; items = [];
  constructor(db) { super(); this.db = db; }
  async add(item) { this.items.push(item); this.db.emit('item:added', { id: item.id }); return this.total; }
  get total() { return this.items.length; }
  static make = () => new Store();
}
const s = new Store(); const { total, free } = calcCart(s, { discount: 1 });
s.add({ id: 1 }); s.db.on('item:added', async ({ id }) => { console.log(id); });
app.get('/api/orders/:id', auth, async (req, res) => { const r = await calcCart(req.body); res.json({ sum: r.total }); });
app.get(`/api/x/${LIMIT}`, (req, res) => res.send(NAMES.az));
export default async function main() { const q = db.query('SELECT o.id, o.status FROM orders o WHERE o.user_id = ?', [1]); db.run("UPDATE orders SET status = 'paid' WHERE id = ?"); handlers[q.type](q); const m = await import('./lazy.js'); m.go(); }
test('sifariş yaradılır', async (t) => { const r = calcCart({}); assert.equal(r.free, 1); });
export { sign as imza, vr }; export * from './more.js';
