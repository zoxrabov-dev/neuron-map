import type { Settings } from '../core/settings.ts';
import type { EventRepo, Zone } from '../db/eventRepo.ts';
import { AppError, percentOf } from '../lib/util.ts';

export interface QuoteItem {
  label: string;
  zone: string;
  priceCents: number;
}

export interface Quote {
  items: QuoteItem[];
  subtotalCents: number;
  discountPercent: number;
  discountCents: number;
  feeCents: number;
  totalCents: number;
}

export function zonePrices(baseCents: number, zones: string[], factors: Record<string, number>): Zone[] {
  return zones.map((name) => ({ name, priceCents: Math.round(baseCents * (factors[name] ?? 1)) }));
}

export class PricingService {
  #events: EventRepo;
  #settings: Settings;
  #prices = new Map<string, number>();

  constructor(events: EventRepo, settings: Settings) {
    this.#events = events;
    this.#settings = settings;
  }

  // Səbət hər açılanda eyni zona yer sayı qədər soruşulurdu, indi baza bir dəfə oxunur.
  priceOf(eventId: string, zone: string): number {
    const key = `${eventId}/${zone}`;
    let cents = this.#prices.get(key);
    if (cents === undefined) {
      cents = this.#events.zonePrice(eventId, zone);
      this.#prices.set(key, cents);
    }
    return cents;
  }

  promoPercent(code: string): number {
    const promo = this.#settings.get<Record<string, number>>('pricing.promo');
    const percent = promo[code.trim().toUpperCase()];
    if (percent === undefined) throw new AppError(422, 'bad_promo');
    return percent;
  }

  groupPercent(count: number): number {
    return count >= this.#settings.get<number>('pricing.groupFrom') ? this.#settings.get('pricing.groupPercent') : 0;
  }

  // Endirimlər toplanmır, böyüyü götürülür. Xidmət haqqı endirimdən sonrakı məbləğdəndir.
  quote(eventId: string, seats: Array<{ label: string; zone: string }>, promo?: string | null): Quote {
    const items = seats.map(({ label, zone }) => ({ label, zone, priceCents: this.priceOf(eventId, zone) }));
    const subtotalCents = items.reduce((sum, item) => sum + item.priceCents, 0);
    const promoPercent = promo ? this.promoPercent(promo) : 0;
    const discountPercent = Math.max(promoPercent, this.groupPercent(items.length));
    const discountCents = percentOf(subtotalCents, discountPercent);
    const feeCents = percentOf(subtotalCents - discountCents, this.#settings.get('pricing.feePercent'));
    return {
      items,
      subtotalCents,
      discountPercent,
      discountCents,
      feeCents,
      totalCents: subtotalCents - discountCents + feeCents,
    };
  }
}
