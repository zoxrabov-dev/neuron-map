const STATUS = {
  YANLIS: 400,
  TAPILMADI: 404,
  KOHNELIB: 409,
  KECID_OLMAZ: 422,
  ANBARDA_YOX: 422,
};

export class ServisXetasi extends Error {
  constructor(kod, melumat = {}) {
    super(`${kod} ${JSON.stringify(melumat)}`);
    this.name = 'ServisXetasi';
    this.kod = kod;
    this.melumat = melumat;
  }

  get status() {
    return STATUS[this.kod] ?? 500;
  }
}

export const tapilmadi = (ne, acar) => new ServisXetasi('TAPILMADI', { ne, acar });
export const yanlis = (sahe) => new ServisXetasi('YANLIS', { sahe });
