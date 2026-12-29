// Bir faylın oxunuşunu göstərir: node goster.mjs <fayl>
import fs from 'node:fs'; import { oxu } from '../../lib/oxu-umumi.mjs';
const o = oxu(process.argv[2], fs.readFileSync(process.argv[2], 'utf8'));
console.log('dil', o.dil); o.h.forEach((h, i) => { console.log(i, h.nov, JSON.stringify(h.ad), h.a + '-' + h.b, '^' + h.ata, h.p ? 'p=' + JSON.stringify(h.p) : '', h.q ? 'q=' + h.q : '', h.mense ? 'mense=' + h.mense : '', h.qeyd ? '// ' + h.qeyd.slice(0, 70) : ''); const r = o.r.filter(r => r[0] === i).map(r => r[1] + ':' + r[2] + (r[4] !== '' ? '<' + r[4] + '>' : '') + '@' + r[3]).join('  '); if (r) console.log('     ', r); });
console.log('I', JSON.stringify(o.i)); console.log('X', JSON.stringify(o.x.map(z => z[0]))); console.log('KOR', JSON.stringify(o.kor));
