import type { Bron } from '../baza/anbar.ts';
import { pulYaz, type Qepik } from '../ortaq/pul.ts';
import type { Gun } from '../ortaq/tarix.ts';
import { OtelXetasi, yoxla } from '../ortaq/xeta.ts';
import type { Otel } from '../qur.ts';

export type Setir = { id: number; bron_id: number; gun: Gun; nov: string; tesvir: string; mebleg: Qepik };
export type NovCemi = { nov: string; say: number; mebleg: Qepik };

// Dövlət rüsumuna və cəriməyə ƏDV hesablanmır.
const EDV_SIZ = ['rusum', 'cerime'];

export const edvDusur = (nov: string): boolean => !EDV_SIZ.includes(nov);

// Qonağın hesabı: xidmət sətirləri və ödənişlər.
export function folioQur({ baza, anbar, hadiseler }: Otel) {
  function setirYaz(bronId: number, gun: Gun, nov: string, mebleg: Qepik, tesvir = ''): void {
    baza
      .prepare('INSERT OR IGNORE INTO hesab_setri (bron_id, gun, nov, tesvir, mebleg) VALUES (?, ?, ?, ?, ?)')
      .run(bronId, gun, nov, tesvir, mebleg);
  }

  // Minibar, restoran və başqa xidmət — yalnız oteldə qalan qonağa.
  function xidmetYaz(kod: string, nov: string, mebleg: Qepik, tesvir: string): Bron {
    const bron = anbar.bronTap(kod);
    yoxla(bron.hal === 'iceride', 'hal_uygun_deyil', { hal: bron.hal });
    yoxla(Number.isInteger(mebleg) && mebleg > 0, 'mebleg_yanlis', { mebleg });
    setirYaz(bron.id, anbar.isGunu(), nov, mebleg, tesvir);
    return bron;
  }

  function setirler(bronId: number): Setir[] {
    return baza.prepare('SELECT * FROM hesab_setri WHERE bron_id = ? ORDER BY gun, id').all(bronId) as Setir[];
  }

  function novUzre(bronId: number): NovCemi[] {
    return baza
      .prepare('SELECT nov, COUNT(*) AS say, SUM(mebleg) AS mebleg FROM hesab_setri WHERE bron_id = ? GROUP BY nov ORDER BY MIN(id)')
      .all(bronId) as NovCemi[];
  }

  function cemi(bronId: number): Qepik {
    const setir = baza.prepare('SELECT COALESCE(SUM(mebleg), 0) AS cem FROM hesab_setri WHERE bron_id = ?').get(bronId);
    return (setir as { cem: Qepik }).cem;
  }

  function odenilib(bronId: number): Qepik {
    const setir = baza.prepare('SELECT COALESCE(SUM(mebleg), 0) AS cem FROM odenis WHERE bron_id = ?').get(bronId);
    return (setir as { cem: Qepik }).cem;
  }

  // Əvvəlcədən ödəyən qonaq öz səhifəsində mənfi qalıq görməsin.
  function qaliq(bronId: number): Qepik {
    return Math.max(0, cemi(bronId) - odenilib(bronId));
  }

  function borcYoxla({ bron }: { bron: Bron }): void {
    const borc = qaliq(bron.id);
    if (borc > 0) throw new OtelXetasi('borc_var', { borc: pulYaz(borc, bron.dil), mebleg: borc });
  }

  hadiseler.dinle('qonaq.cixir', borcYoxla);

  return { setirYaz, xidmetYaz, setirler, novUzre, cemi, odenilib, qaliq };
}

export type Folio = ReturnType<typeof folioQur>;
