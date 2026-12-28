import { readFileSync } from 'node:fs';
import type { Container } from '../core/container.ts';
import type { EventRecord, EventRepo } from '../db/eventRepo.ts';
import type { Seat, SeatDraft, SeatRepo } from '../db/seatRepo.ts';
import { AppError, newId, slugify } from '../lib/util.ts';
import { zonePrices } from './pricing.ts';

const HALLS = new URL('../../config/halls/', import.meta.url);

export interface HallPlan {
  title: string;
  sections: Array<{ zone: string; rows: string[]; seats: number; skip?: number[] }>;
}

export interface NewEvent {
  title: string;
  hall: string;
  startsAt: string;
  baseCents: number;
}

export function loadHall(name: string): HallPlan {
  try {
    return JSON.parse(readFileSync(new URL(`${name}.json`, HALLS), 'utf8'));
  } catch {
    throw new AppError(404, 'not_found', { hall: name });
  }
}

export function seatLabel(row: string, no: number): string {
  return `${row}-${no}`;
}

export function buildSeats(plan: HallPlan): SeatDraft[] {
  const seats: SeatDraft[] = [];
  for (const { zone, rows, seats: count, skip = [] } of plan.sections) {
    for (const rowName of rows) {
      for (let seatNo = 1; seatNo <= count; seatNo += 1) {
        if (skip.includes(seatNo)) continue;
        seats.push({ label: seatLabel(rowName, seatNo), rowName, seatNo, zone });
      }
    }
  }
  return seats;
}

// Eyni sırada ardıcıl nömrəli ilk boş yerlər; keçid olan yerdə zəncir qırılır.
export function pickAdjacent(seats: Seat[], count: number): string[] | null {
  let run: Seat[] = [];
  for (const seat of seats) {
    const previous = run.at(-1);
    const follows = previous?.rowName === seat.rowName && seat.seatNo === previous.seatNo + 1;
    run = follows ? [...run, seat] : [seat];
    if (run.length === count) return run.map((item) => item.label);
  }
  return null;
}

// Zal planından tədbir, zona qiymətləri və yerlər yaradır.
export function createEvent(c: Container, input: NewEvent): EventRecord {
  const events = c.get<EventRepo>('events');
  const plan = loadHall(input.hall);
  const base = slugify(input.title) || newId('event');
  let id = base;
  for (let n = 2; events.find(id); n += 1) id = `${base}-${n}`;

  const zones = [...new Set(plan.sections.map((section) => section.zone))];
  const factors = c.get('settings').get('pricing.zoneFactor');
  events.create(
    { id, ...input, startsAt: new Date(input.startsAt).toISOString(), createdAt: c.get('clock').now().toISOString() },
    zonePrices(input.baseCents, zones, factors),
  );
  c.get<SeatRepo>('seats').addAll(id, buildSeats(plan));
  return events.require(id);
}
