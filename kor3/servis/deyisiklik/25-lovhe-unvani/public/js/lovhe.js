const NOVBETI = {
  qebul: 'diaqnoz',
  diaqnoz: 'temirde',
  hisse_gozleyir: 'temirde',
  temirde: 'hazir',
  hazir: 'verildi',
};

const YAZI = { hazir: 'Verildi', temirde: 'Hazırdır' };

export function qacir(metn) {
  return String(metn ?? '').replace(/[&<>"]/g, (h) => `&#${h.charCodeAt(0)};`);
}

export function lovheQur(document, { sorgu }) {
  const lovhe = document.getElementById('lovhe');
  const mesaj = document.getElementById('mesaj');
  let kartlar = [];

  function xeberVer(metn) {
    mesaj.textContent = metn;
    mesaj.classList.toggle('gizli', !metn);
  }

  function kartHtml(k) {
    const sinif = k.gecikir ? 'kart kart--gecikir' : 'kart';
    return `<article class="${sinif}" data-id="${k.id}">
      <span class="kart__gun">${k.gun ? `${k.gun} gün` : 'bu gün'}</span>
      <h3>${qacir(k.nomre)}</h3>
      <p>${qacir(`${k.marka} ${k.model}`)} · ${qacir(k.musteri)}</p>
      <p class="kart__sikayet">${qacir(k.sikayet)}</p>
      <p class="kart__usta">${qacir(k.usta ?? 'usta yoxdur')}</p>
      <button data-emeliyyat="irelile">${YAZI[k.merhele] ?? 'İrəli'}</button>
      <button data-emeliyyat="gozlet">Hissə gözləyir</button>
    </article>`;
  }

  function ciz() {
    for (const sutun of lovhe.querySelectorAll('[data-merhele]')) {
      const bunun = kartlar.filter((k) => k.merhele === sutun.dataset.merhele);
      sutun.querySelector('.sutun__kartlar').innerHTML = bunun.map(kartHtml).join('');
      sutun.querySelector('.say').textContent = bunun.length || '';
    }
    document.dispatchEvent(new Event('lovhe:cizildi'));
  }

  async function yenile() {
    kartlar = await sorgu('GET', '/api/sifarisler/lovhe');
    ciz();
  }

  async function kecir(id, merhele) {
    const kart = kartlar.find((k) => k.id === id);
    try {
      await sorgu('PATCH', `/api/sifarisler/${id}/merhele`, { merhele, versiya: kart.versiya });
      xeberVer('');
    } catch (xeta) {
      if (!xeta.kohnelib) return xeberVer(xeta.message);
      xeberVer('Sifariş başqa yerdə dəyişmişdi, lövhə təzələndi');
    }
    await yenile();
  }

  const irelile = (id) => kecir(id, NOVBETI[kartlar.find((k) => k.id === id).merhele]);

  lovhe.addEventListener('click', (hadise) => {
    const duyme = hadise.target.closest('[data-emeliyyat]');
    if (!duyme) return;
    const id = Number(duyme.closest('.kart').dataset.id);
    if (duyme.dataset.emeliyyat === 'gozlet') kecir(id, 'hisse_gozleyir');
    else irelile(id);
  });

  return { yenile, irelile, kecir };
}
