// g10-N3: skriptdə sınaq çərçivəsindən başqa addım varsa, tam qəbul üçün layihənin öz əmri də 0 ilə bitməlidir
import { hazirla, test } from './_qebul-yardim.mjs';
const H = hazirla(), { de } = H;
const pj = s => JSON.stringify({ type: 'module', scripts: s });
try {
  for (const [ad, s] of [['zencir', { test: 'node --test && node check.js' }], ['pretest', { test: 'node --test', pretest: 'node check.js' }]]) {
    H.layihe(ad, { 'package.json': pj(s), 'check.js': 'console.log("TIP-SEHVI"); process.exit(1);\n', 'src/a.js': 'export const a = 1;\n', 'test/a.test.js': test + "import { a } from '../src/a.js';\ntest('a', () => assert.equal(a, 1));\n" });
    let r = H.tor('connect', '.', '--full'); r = H.tor('check'); de(r.k === 3, ad + ': connect sübut yazmır', r.m);
    r = H.tor('check', '--all'); de(r.k === 1 && /tam sınaq əmri keçmədi: «npm test»/.test(r.m) && /TIP-SEHVI/.test(r.m) && !/Tam sınaq keçdi/.test(r.m), ad + ': qəbul edilmir', r.m);
    H.yaz('check.js', 'process.exit(0);\n'); r = H.tor('check', '--all'); de(r.k === 0 && /Tam sınaq keçdi/.test(r.m), ad + ': əmr keçəndə qəbul edilir', r.m);
  }
} finally { H.bitir(); }
