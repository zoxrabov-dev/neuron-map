import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sesliIcra } from '../aletler/sesli.js';
import { aletSiyahisi } from '../aletler/qeydiyyat.js';
import { appQur } from '../app.js';
import { t } from '../dil.js';
import { gunluk, gunlukCsv, hisseDovriyyesi, ustaYuku } from '../hesabat.js';
import { ServisXetasi, tapilmadi, yanlis } from '../ortaq/xeta.js';

const PUBLIC = fileURLToPath(new URL('../../public/', import.meta.url));
const TIPLER = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

// '/api/sifarisler/:id' → /^\/api\/sifarisler\/([^/]+)$/
function naxisQur(yol) {
  const adlar = [];
  const metn = yol.replace(/:(\w+)/g, (_, ad) => {
    adlar.push(ad);
    return '([^/]+)';
  });
  return { adlar, re: new RegExp(`^${metn}$`) };
}

export class Marsrutlar {
  #yollar = [];

  elave(usul, yol, isleyici) {
    this.#yollar.push({ usul, ...naxisQur(yol), isleyici });
    return this;
  }

  // Birinci uyğun gələn götürülür
  tap(usul, yol) {
    for (const { usul: u, re, adlar, isleyici } of this.#yollar) {
      const uygun = u === usul && re.exec(yol);
      if (!uygun) continue;
      const param = Object.fromEntries(adlar.map((ad, i) => [ad, decodeURIComponent(uygun[i + 1])]));
      return { isleyici, param };
    }
    return null;
  }
}

const fayl = (uzanti, metn) => ({ status: 200, tip: TIPLER[uzanti], metn });

// Verilmiş faktura sonradan dəyişməsin deyə arxivdəki nüsxə göndərilir
function arxivdenFaktura(qovluq, nomre) {
  const yol = join(qovluq, `faktura-${nomre}.html`);
  if (!/^\d{4}-\d{4}$/.test(nomre) || !existsSync(yol)) throw tapilmadi('faktura', nomre);
  return fayl('.html', readFileSync(yol, 'utf8'));
}

function ayYoxla(ay) {
  if (!/^\d{4}-\d{2}$/.test(ay ?? '')) throw yanlis('ay');
  return ay;
}

export function marsrutlariQur(app) {
  const { anbar, axtaris, baza, faktura, musteriler, novbe, sifarisler } = app;

  return new Marsrutlar()
    .elave('GET', '/api/sifarisler/lovhe', () => sifarisler.lovhe())
    .elave('POST', '/api/qebul', ({ govde }) => sifarisler.tezQebul(govde))
    .elave('GET', '/api/sifarisler/:id', ({ param }) => sifarisler.tap(Number(param.id)))
    .elave('PATCH', '/api/sifarisler/:id/merhele', ({ param, govde }) =>
      sifarisler.merheleDeyis(Number(param.id), govde.merhele, { versiya: govde.versiya }))
    .elave('POST', '/api/sifarisler/:id/is', ({ param, govde }) => sifarisler.isElave(Number(param.id), govde))
    .elave('POST', '/api/sifarisler/:id/hisse', ({ param, govde }) => sifarisler.hisseElave(Number(param.id), govde))
    .elave('GET', '/api/musteriler/:id', ({ param }) => musteriler.kart(Number(param.id)))
    .elave('GET', '/api/axtar', ({ sual }) => axtaris.axtar(sual.get('q')))
    .elave('GET', '/api/anbar/azalan', () => anbar.azalanlar())
    .elave('GET', '/api/hesabat/ustalar', ({ sual }) => ustaYuku(baza, novbe, ayYoxla(sual.get('ay'))))
    .elave('GET', '/api/hesabat/hisseler', ({ sual }) => hisseDovriyyesi(baza, ayYoxla(sual.get('ay'))))
    .elave('GET', '/api/hesabat/:gun', ({ param }) => gunluk(baza, param.gun))
    .elave('GET', '/hesabat/:gun.csv', ({ param }) => fayl('.csv', gunlukCsv(gunluk(baza, param.gun))))
    .elave('GET', '/api/aletler', () => aletSiyahisi())
    .elave('POST', '/api/sesli', ({ govde }) => sesliIcra(govde.metn, { ...app, dil: govde.dil }))
    .elave('GET', '/faktura/:nomre', ({ param }) => arxivdenFaktura(app.fakturaQovlugu, param.nomre))
    .elave('GET', '/cek/:nomre', ({ param }) => fayl('.html', faktura.cek(param.nomre)));
}

const jsonCavab = (status, melumat) => ({
  status, tip: 'application/json; charset=utf-8', metn: JSON.stringify(melumat),
});

export async function isle(marsrutlar, { usul, yol, govde = {} }) {
  const url = new URL(yol, 'http://servis');
  const uygun = marsrutlar.tap(usul, url.pathname);
  try {
    if (!uygun) throw tapilmadi('yol', url.pathname);
    const netice = await uygun.isleyici({ param: uygun.param, sual: url.searchParams, govde });
    return netice?.tip ? netice : jsonCavab(200, netice);
  } catch (xeta) {
    if (!(xeta instanceof ServisXetasi)) throw xeta;
    const { kod, melumat, status } = xeta;
    return jsonCavab(status, { kod, melumat, metn: t('az', `xeta.${kod}`, melumat) });
  }
}

function statik(yol) {
  const ad = yol === '/' ? 'index.html' : yol.slice(1);
  const tam = join(PUBLIC, ad);
  if (!tam.startsWith(PUBLIC) || !existsSync(tam) || !TIPLER[extname(tam)]) return null;
  return fayl(extname(tam), readFileSync(tam));
}

export function serverQur(app) {
  const marsrutlar = marsrutlariQur(app);
  return createServer(async (sorgu, cavab) => {
    const parcalar = [];
    for await (const p of sorgu) parcalar.push(p);
    let netice;
    try {
      const govde = parcalar.length ? JSON.parse(Buffer.concat(parcalar).toString('utf8')) : undefined;
      netice = (sorgu.method === 'GET' && statik(sorgu.url.split('?')[0]))
        || await isle(marsrutlar, { usul: sorgu.method, yol: sorgu.url, govde });
    } catch (xeta) {
      netice = jsonCavab(xeta instanceof SyntaxError ? 400 : 500, { kod: 'XETA', metn: xeta.message });
    }
    cavab.writeHead(netice.status, { 'content-type': netice.tip });
    cavab.end(netice.metn);
  });
}

if (import.meta.main) {
  const app = appQur({ qovluq: process.env.AVTOSERVIS_QOVLUQ ?? 'melumat', kanal: async () => {} });
  const port = Number(process.env.PORT ?? 8080);
  serverQur(app).listen(port, () => console.log(`http://localhost:${port}`));
}
