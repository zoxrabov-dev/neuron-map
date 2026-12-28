export class SorguXetasi extends Error {
  constructor(status, { kod, metn, melumat } = {}) {
    super(metn ?? `Server ${status} cavabı verdi`);
    this.kod = kod;
    this.melumat = melumat ?? {};
    // Başqa kompüterdə dəyişib: ekran köhnədir, xəta yox
    this.kohnelib = status === 409;
  }
}

export function sorguQur(getir = globalThis.fetch) {
  return async function sorgu(usul, yol, govde) {
    const cavab = await getir(yol, {
      method: usul,
      headers: govde ? { 'content-type': 'application/json' } : {},
      body: govde && JSON.stringify(govde),
    });
    const melumat = await cavab.json();
    if (!cavab.ok) throw new SorguXetasi(cavab.status, melumat);
    return melumat;
  };
}
