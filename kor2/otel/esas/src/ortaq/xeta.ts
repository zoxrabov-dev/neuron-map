import type { Lugat } from './metn.ts';
import type { Dil } from './tarix.ts';

// Qonağa və işçiyə göstərilə bilən xəta; mətni lüğətdə kodu ilə tapılır.
export class OtelXetasi extends Error {
  kod: string;
  melumat: Record<string, unknown>;

  constructor(kod: string, melumat: Record<string, unknown> = {}) {
    super(`${kod} ${JSON.stringify(melumat)}`);
    this.name = 'OtelXetasi';
    this.kod = kod;
    this.melumat = melumat;
  }
}

export function yoxla(sert: unknown, kod: string, melumat?: Record<string, unknown>): asserts sert {
  if (!sert) throw new OtelXetasi(kod, melumat);
}

export function xetaMetni(xeta: unknown, lugat: Lugat, dil: Dil): string {
  if (xeta instanceof OtelXetasi) return lugat.tap(dil, `xeta.${xeta.kod}`, xeta.melumat);
  return xeta instanceof Error ? xeta.message : String(xeta);
}
