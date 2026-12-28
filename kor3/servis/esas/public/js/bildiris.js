// Gecikən maşınların sayı: yuxarıdakı zolaq və brauzer vərəqinin başlığı
export function bildirisQur(document) {
  const zolaq = document.getElementById('bildiris');
  const ilkBasliq = document.title;

  function gecikenler() {
    return [...document.querySelectorAll('.kart--gecikir')].map((k) => k.querySelector('h3').textContent);
  }

  function yenile() {
    const nomreler = gecikenler();
    const say = nomreler.length;
    zolaq.textContent = say ? `${say} maşın gecikir: ${nomreler.join(', ')}` : '';
    zolaq.classList.toggle('gizli', say === 0);
    document.title = say ? `(${say}) ${ilkBasliq}` : ilkBasliq;
  }

  document.addEventListener('lovhe:cizildi', yenile);
  return { yenile };
}
