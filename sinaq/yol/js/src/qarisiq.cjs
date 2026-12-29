'use strict';
function* say(n) { for (let i = 0; i < n; i++) yield i; }
class Ata { salam() { return this.ad(); } ad() { return 'ata'; } }
class Usaq extends Ata {
  saha = 1;
  ox = () => this.saha;
  ad() { return 'usaq' + this.ox(); }
}
const emeller = {
  topla(a, b) { return a + b; },
  'iki-qat': function (x) { return daxili(x); function daxili(y) { return y * 2; } },
  set deyer(v) { this._v = yoxla(v); },
};
const yoxla = function (v) {
  return v;
};
module.exports = { say, Usaq, emeller, default: async () => { await null; throw new Error('qəsdən'); } };
