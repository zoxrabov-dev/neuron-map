import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Services } from '../app.ts';
import type { Expense, Lang, Note } from '../core/types.ts';
import { formatWhen, monthKey } from '../util/dates.ts';
import { formatMoney } from '../util/money.ts';
import { escapeHtml, truncate } from '../util/text.ts';

export interface HttpReply {
  status: number;
  type: string;
  body: string;
}

type Route = (user: string, query: URLSearchParams) => HttpReply;

const html = (body: string): HttpReply => ({ status: 200, type: 'text/html; charset=utf-8', body });
const json = (data: unknown, status = 200): HttpReply =>
  ({ status, type: 'application/json', body: JSON.stringify(data) });

const PREVIEW = 5;

// {{ad}} — mətn (qorunur), {{{ad}}} — hazır HTML
export function fill(template: string, data: Record<string, unknown>): string {
  return template
    .replace(/\{\{\{([\w.]+)\}\}\}/g, (_, key) => String(data[key] ?? ''))
    .replace(/\{\{([\w.]+)\}\}/g, (_, key) => escapeHtml(String(data[key] ?? '')));
}

export function createWeb(root: string, s: Services) {
  const file = (name: string): string => readFileSync(join(root, 'sablon', name), 'utf8');

  function panel(user: string): HttpReply {
    const lang = (s.store.get('sessions', user)?.lang ?? s.translator.fallback) as Lang;
    const offset = s.config.get<number>('tzOffset', 240);
    const base = s.config.get<string>('currency', 'AZN');
    const month = monthKey(s.clock(), offset);

    const latest = s.store.find<Note>('notes', { userId: user }).slice(-PREVIEW).reverse();
    for (const note of latest) note.text = escapeHtml(truncate(note.text, 40));
    const next = s.reminders.upcoming(user)[0];
    const state = s.stats.budgetState(user, month);

    return html(fill(file('panel.html'), {
      lang,
      title: s.translator.t(lang, 'panel.title'),
      'notes.count': s.store.count('notes', { userId: user }),
      'notes.items': latest.map((n) => `<li class="note${n.pinned ? ' note-pinned' : ''}">${n.text}</li>`).join(''),
      'next.when': next ? formatWhen(next.dueAt, lang, offset) : '—',
      'next.text': next?.text ?? '',
      'spent.sum': formatMoney(s.stats.spent(user, month), base, lang),
      'spent.class': `card budget-${state}`,
    }));
  }

  const routes: Record<string, Route> = {
    'GET /panel': panel,
    'GET /style/panel.css': () => ({ status: 200, type: 'text/css', body: file('panel.css') }),
    'GET /api/notes': (user, query) => json(s.notes.list(user, query.get('tag') ?? undefined)),
    'GET /api/search': (user, query) => json(s.search.query(user, query.get('q') ?? '', 20)),
    'GET /api/expenses': (user) => json(s.store.find<Expense>('expenses', { userId: user })),
    'GET /export.csv': (user) => ({ status: 200, type: 'text/csv; charset=utf-8', body: s.expenses.toCsv(user) }),
  };

  return function handle(method: string, address: string): HttpReply {
    const url = new URL(address, 'http://bot.local');
    const route = routes[`${method} ${url.pathname}`];
    if (!route) return json({ error: 'not_found' }, 404);
    const user = url.searchParams.get('user') ?? '';
    if (!user && !url.pathname.startsWith('/style/')) return json({ error: 'no_user' }, 400);
    return route(user, url.searchParams);
  };
}
