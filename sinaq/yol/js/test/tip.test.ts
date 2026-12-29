import test from 'node:test';
import assert from 'node:assert/strict';
import { topla, Anbar } from '../src/tip.ts';
test('tip topla', () => { assert.equal(topla([{ ad: 'ə', pul: 2 }]), 2); });
test('tip anbar', (): void => { const a: Anbar<{ ad: string; pul: number }> = new Anbar(); assert.equal(a.qoy({ ad: 'b', pul: 1 }).say(), 1); });
