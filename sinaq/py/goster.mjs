// Bir Python faylının oxusunu göstərir: node goster.mjs <fayl>
import fs from 'node:fs'; import { oxuPy } from '../../lib/oxu-py.mjs';
const [o] = oxuPy([{ yol: process.argv[2], metn: fs.readFileSync(process.argv[2], 'utf8') }]);
o.h.forEach((h, i) => console.log(i, h.nov, JSON.stringify(h.ad), h.a + '-' + h.b, '^' + h.ata, h.hes, h.say, h.p ? 'p=' + JSON.stringify(h.p) : '', h.q ? 'q=' + h.q : '', h.mense ?? '', h.qeyd ? '// ' + h.qeyd.slice(0, 90) : ''));
for (const h of o.h.keys()) console.log(h, o.r.filter(r => r[0] === h).map(r => r[1] + ':' + r[2] + (r[4] !== '' ? '<' + r[4] + '>' : '')).join('  '));
console.log('I', JSON.stringify(o.i)); console.log('X', JSON.stringify(o.x)); console.log('KOR', JSON.stringify(o.kor));
