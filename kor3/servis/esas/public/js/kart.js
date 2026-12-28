import { qacir } from './lovhe.js';

const GOZLEME_MS = 250;
const NOV_ADI = { musteri: 'Müştəri', masin: 'Maşın', hisse: 'Hissə' };

export function qebulFormasiQur(document, { sorgu, lovhe }) {
  const forma = document.getElementById('qebul-forma');
  const saheler = [...forma.querySelectorAll('[name]')];

  function oxu() {
    const govde = {};
    for (const s of saheler) {
      const deyer = s.value.trim();
      if (deyer) govde[s.name] = s.type === 'number' ? Number(deyer) : deyer;
    }
    return govde;
  }

  function xetaGoster(sahe) {
    for (const yer of forma.querySelectorAll('[data-xeta]')) {
      const budur = yer.dataset.xeta === sahe;
      yer.textContent = budur ? 'Düz yazılmayıb' : '';
      yer.classList.toggle('gizli', !budur);
    }
  }

  async function gonder() {
    try {
      const sifaris = await sorgu('POST', '/api/qebul', oxu());
      for (const s of saheler) if (s.tagName === 'INPUT') s.value = '';
      xetaGoster(null);
      await lovhe.yenile();
      return sifaris;
    } catch (xeta) {
      xetaGoster(xeta.melumat?.sahe);
      return null;
    }
  }

  forma.addEventListener('submit', (hadise) => {
    hadise.preventDefault();
    gonder();
  });

  return { gonder };
}

export function axtarisQutusuQur(document, { sorgu, gozleme = GOZLEME_MS }) {
  const qutu = document.getElementById('axtar');
  const siyahi = document.getElementById('neticeler');
  let taymer = null;
  let sonuncu = 0;

  function goster(neticeler) {
    siyahi.innerHTML = neticeler
      .map((n) => `<li data-nov="${n.nov}" data-id="${qacir(n.id)}"><small>${NOV_ADI[n.nov]}</small> ${qacir(n.basliq)}</li>`)
      .join('');
    siyahi.classList.toggle('gizli', neticeler.length === 0);
  }

  // Gec gələn köhnə cavab təzəni əvəz etməsin
  async function axtar(sual) {
    sonuncu += 1;
    const nomre = sonuncu;
    const neticeler = sual.trim() ? await sorgu('GET', `/api/axtar?q=${encodeURIComponent(sual)}`) : [];
    if (nomre === sonuncu) goster(neticeler);
  }

  qutu.addEventListener('input', () => {
    clearTimeout(taymer);
    taymer = setTimeout(() => axtar(qutu.value), gozleme);
  });

  return { axtar };
}
