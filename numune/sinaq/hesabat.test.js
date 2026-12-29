import test from 'node:test';
import assert from 'node:assert/strict';
import { hesabatYaz, hesabatOxu } from '../src/hesabat.js';

test('yazılan hesabat geri oxunur', () => {
  const metn = hesabatYaz([{ kim: 'Aygün', cem: 45, setirler: [1] }]);
  assert.deepEqual(hesabatOxu(metn), [{ kim: 'Aygün', cem: 45, say: 1 }]);
});
