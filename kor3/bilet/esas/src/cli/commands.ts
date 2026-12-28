import type { Container } from '../core/container.ts';
import type { Database } from '../db/database.ts';
import type { EventRepo } from '../db/eventRepo.ts';
import type { OrderRepo } from '../db/orderRepo.ts';
import type { SeatRepo } from '../db/seatRepo.ts';
import { AppError, formatDate, formatMoney } from '../lib/util.ts';
import { queueTicketMail } from '../notify/jobs.ts';
import type { JobRow } from '../notify/queue.ts';
import { createEvent } from '../sales/hall.ts';

export interface Args {
  values: string[];
  flags: Record<string, string>;
}

type Command = (c: Container, args: Args) => string | Promise<string>;

const commands = new Map<string, { help: string; run: Command }>();

function command(name: string, help: string, run: Command): void {
  commands.set(name, { help, run });
}

command('event:create', '"Ad" --hall main --at 2026-06-01T19:00+04:00 --price 20', addEvent);
command('event:list', 'gələcək tədbirlər', listEvents);
command('zone:price', '<tədbir> <zona> <qiymət>', setZonePrice);
command('seats:block', '<tədbir> <yer> [<yer> …]', blockSeats);
command('mail:log', 'göndərilmiş bilet məktubları', mailLog);
command('mail:resend', '<sifariş>', resendMail);
command('report:event', '<tədbir>', eventSummary);
command('help', 'əmrlərin siyahısı', () => [...commands].map(([name, { help }]) => `${name} ${help}`).join('\n'));

// Dırnaq içindəki sözlər bir yerdə qalır: event:create "Yaz konserti" --hall main
export function parseArgs(line: string): { name: string; args: Args } {
  const words = [...line.matchAll(/"([^"]*)"|(\S+)/g)].map((found) => found[1] ?? found[2]);
  const [name = '', ...rest] = words;
  const args: Args = { values: [], flags: {} };
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i].startsWith('--')) {
      args.flags[rest[i].slice(2)] = rest[i + 1] ?? '';
      i += 1;
    } else args.values.push(rest[i]);
  }
  return { name, args };
}

export async function runCommand(c: Container, line: string): Promise<string> {
  const { name, args } = parseArgs(line);
  const found = commands.get(name);
  if (!found) return `Əmr tanınmadı: ${name}. "help" yazın.`;
  try {
    return await found.run(c, args);
  } catch (error) {
    if (error instanceof AppError) return `Alınmadı: ${c.get('t')('az', `error.${error.code}`, error.params)}`;
    throw error;
  }
}

function priceToCents(text: string): number {
  const cents = Math.round(Number(text.replace(',', '.')) * 100);
  if (!Number.isFinite(cents) || cents <= 0) throw new AppError(422, 'bad_request');
  return cents;
}

function addEvent(c: Container, { values, flags }: Args): string {
  const event = createEvent(c, {
    title: values[0],
    hall: flags.hall ?? 'main',
    startsAt: flags.at,
    baseCents: priceToCents(flags.price ?? '10'),
  });
  return `${event.id} yaradıldı`;
}

function listEvents(c: Container): string {
  const offset = c.get('settings').get('app.offsetMinutes');
  const events = c.get<EventRepo>('events').upcoming(c.get('clock').now().toISOString());
  if (events.length === 0) return 'Gələcək tədbir yoxdur';
  return events.map((event) => `${formatDate(event.startsAt, offset)}  ${event.title} (${event.id})`).join('\n');
}

function setZonePrice(c: Container, { values: [eventId, zone, price] }: Args): string {
  const cents = priceToCents(price);
  if (!c.get<EventRepo>('events').setZonePrice(eventId, zone, cents)) throw new AppError(404, 'not_found');
  return `${zone}: ${formatMoney(cents, c.get('settings').get('app.currency'))}`;
}

function blockSeats(c: Container, { values: [eventId, ...labels] }: Args): string {
  const { id } = c.get<EventRepo>('events').require(eventId);
  return `Bağlanan yer: ${c.get<SeatRepo>('seats').setStatus(id, labels, 'blocked')}`;
}

function mailLog(c: Container): string {
  const offset = c.get('settings').get('app.offsetMinutes');
  const rows = c
    .get<Database>('db')
    .all<JobRow>(`SELECT * FROM jobs WHERE name = 'mail.tickets' AND status = 'done' ORDER BY id`);
  if (rows.length === 0) return 'Məktub göndərilməyib';
  return rows
    .map((row) => {
      const { orderId, codes } = JSON.parse(row.payload);
      const { buyerEmail } = c.get<OrderRepo>('orders').require(orderId);
      return `${formatDate(row.finishedAt as string, offset)}  ${buyerEmail}  ${codes.length} bilet`;
    })
    .join('\n');
}

function resendMail(c: Container, { values: [orderId] }: Args): string {
  const order = c.get<OrderRepo>('orders').require(orderId);
  queueTicketMail(c, order.id);
  return `${order.buyerEmail} ünvanına yenidən göndəriləcək`;
}

function eventSummary(c: Container, { values: [eventId] }: Args): string {
  const { id, title } = c.get<EventRepo>('events').require(eventId);
  const stats = c.get('stats');
  const { sold, total, percent } = stats.occupancy(id);
  const currency = c.get('settings').get('app.currency');
  const zones = stats.byZone(id).map((line: any) => `  ${line.zone}: ${line.seats} × ${formatMoney(line.cents, currency)}`);
  return [`${title}: ${sold}/${total} (${percent}%)`, ...zones].join('\n');
}
