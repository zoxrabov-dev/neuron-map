import { ayar } from './ayar.js';
import { ayElave } from './ortaq/tarix.js';

export function zemanetMuddeti(tarix, km) {
  return {
    bitir: ayElave(tarix, ayar('zemanet.ay', 6)),
    km: km + ayar('zemanet.km', 10000),
  };
}

export function sonZemanet(baza, masinId) {
  return baza.biri(
    `SELECT f.zemanet_bitir AS bitir, f.zemanet_km AS km
     FROM faktura f JOIN sifaris s ON s.id = f.sifaris_id
     WHERE s.masin_id = ? ORDER BY f.tarix DESC LIMIT 1`, masinId) ?? null;
}

// Eyni maşında eyni iş müddət və yürüş həddində təkrar olunursa, əvvəlki fakturanı verir
export function zemanetTap(baza, { masinId, is, tarix, km }) {
  return baza.biri(
    `SELECT f.nomre, f.zemanet_bitir, f.zemanet_km
     FROM faktura f JOIN sifaris s ON s.id = f.sifaris_id JOIN is_setri i ON i.sifaris_id = s.id
     WHERE s.masin_id = ? AND i.ad = ? AND f.zemanet_bitir >= ? AND f.zemanet_km >= ?
     ORDER BY f.tarix DESC LIMIT 1`,
    masinId, is, tarix.slice(0, 10), km) ?? null;
}
