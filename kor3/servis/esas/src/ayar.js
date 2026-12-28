// ayar.json bir dəfə oxunur, dəyər nöqtəli açarla götürülür: ayar('qiymet.saat')
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const FAYL = process.env.AVTOSERVIS_AYAR || fileURLToPath(new URL('../ayar.json', import.meta.url));
let yuklenmis = null;

function yukle() {
  yuklenmis ??= JSON.parse(readFileSync(FAYL, 'utf8'));
  return yuklenmis;
}

export function ayar(acar, evez) {
  let yer = yukle();
  for (const hisse of acar.split('.')) {
    if (yer === null || typeof yer !== 'object' || !(hisse in yer)) return evez;
    yer = yer[hisse];
  }
  return yer;
}
