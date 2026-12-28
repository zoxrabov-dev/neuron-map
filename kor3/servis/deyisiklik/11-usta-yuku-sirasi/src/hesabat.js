import { formatla } from './ortaq/pul.js';
import { goster } from './ortaq/tarix.js';

const AYIRICI = ';';

export function gunluk(baza, gun) {
  const araliq = [`${gun} 00:00`, `${gun} 23:59`];
  const faktura = baza.biri(
    `SELECT COUNT(*) AS say, COALESCE(SUM(cem), 0) AS cem, COALESCE(SUM(edv), 0) AS edv
     FROM faktura WHERE tarix BETWEEN ? AND ?`, ...araliq);
  const { say: acilan } = baza.biri('SELECT COUNT(*) AS say FROM sifaris WHERE acilib BETWEEN ? AND ?', ...araliq);
  const isler = baza.hamisi(
    `SELECT i.ad, COUNT(*) AS say, SUM(i.qiymet) AS cem
     FROM is_setri i JOIN faktura f ON f.sifaris_id = i.sifaris_id
     WHERE f.tarix BETWEEN ? AND ? GROUP BY i.ad ORDER BY cem DESC, i.ad`, ...araliq);
  return { gun, acilan, ...faktura, isler };
}

// ay: '2026-03'
export function ustaYuku(baza, novbe, ay) {
  const setirler = baza.hamisi(
    `SELECT s.usta, SUM(i.deqiqe) AS deqiqe FROM sifaris s JOIN is_setri i ON i.sifaris_id = s.id
     WHERE substr(s.acilib, 1, 7) = ? AND s.merhele <> 'legv' GROUP BY s.usta`, ay);
  const deqiqeler = new Map(setirler.map((s) => [s.usta, s.deqiqe]));
  const deqiqe = (u) => deqiqeler.get(u.ad) ?? 0;
  return novbe.ustalar().sort((a, b) => deqiqe(b) - deqiqe(a)).map((u) => ({
    ad: u.ad,
    aciq: novbe.yuk(u.ad),
    izinde: novbe.izindedir(u.ad),
    deqiqe: deqiqe(u),
  }));
}

export function hisseDovriyyesi(baza, ay) {
  return baza.hamisi(
    `SELECT h.kod, h.ad, SUM(x.say) AS say, SUM(x.say * x.qiymet) AS satis, SUM(x.say * (x.qiymet - h.alis)) AS qazanc
     FROM hisse_setri x JOIN hisse h ON h.kod = x.kod JOIN faktura f ON f.sifaris_id = x.sifaris_id
     WHERE substr(f.tarix, 1, 7) = ? GROUP BY h.kod ORDER BY satis DESC, h.kod`, ay);
}

function xana(deyer) {
  const metn = String(deyer ?? '');
  return /[;"\r\n]/.test(metn) ? `"${metn.replaceAll('"', '""')}"` : metn;
}

export function csv(basliqlar, setirler) {
  return [basliqlar, ...setirler].map((s) => s.map(xana).join(AYIRICI)).join('\r\n');
}

export function gunlukCsv(hesabat) {
  return csv(['is', 'say', 'mebleg'], [
    ...hesabat.isler.map((i) => [i.ad, i.say, formatla(i.cem, { isare: false })]),
    [`${goster(hesabat.gun)} yekun`, hesabat.say, formatla(hesabat.cem, { isare: false })],
  ]);
}
