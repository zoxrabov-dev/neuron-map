import test from 'node:test';
import assert from 'node:assert/strict';
import { createHadise } from '../src/hadise.js';
import { qurEkran } from '../ekran/ekran.js';

test('siyahı dəyişəndə ekrandakı cəm təzələnir', () => {
  const yer = { '.siyahi-cem': {}, '.siyahi-say': {} };
  const hadise = createHadise();
  qurEkran({ querySelector: (s) => yer[s] }, hadise);
  hadise.xeber('siyahi.deyisdi', { cem: 90, say: 2 });
  assert.equal(yer['.siyahi-cem'].textContent, '1.50 saat');
});
