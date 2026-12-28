import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hazirEt, hisseler, musteriVeMasin, sinaqAppi } from './komek/app.mjs';

const novler = (app) => app.xatirlatma.gozleyenler().map((x) => x.nov);

describe('hadisədən doğan mesajlar', () => {
  it('maşın hazır olanda müştəriyə nömrə və məbləğlə yazılır', async (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    const { id } = app.sifarisler.qebul({ masinId: masin.id });
    app.sifarisler.isElave(id, { ad: 'Diaqnostika', deqiqe: 60 });
    hazirEt(app, id);
    assert.equal(await app.xatirlatma.gonder(), 1);
    assert.deepEqual(app.gonderilen, [{
      unvan: 'https://wa.me/994502113456',
      metn: 'Nigar Əliyeva, 10-AA-111 nömrəli maşınınız hazırdır. Məbləğ: 63,72 ₼.',
    }]);
  });

  it('rus dilli müştəriyə mesaj ruscadır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app, { dil: 'ru' });
    hazirEt(app, app.sifarisler.qebul({ masinId: masin.id }).id);
    assert.match(app.xatirlatma.gozleyenler()[0].metn, /ваша машина 10-AA-111 готова/);
  });

  it('hissə azalanda anbardara xəbər gedir', (t) => {
    const app = sinaqAppi(t);
    hisseler(app);
    const { masin } = musteriVeMasin(app);
    const { id } = app.sifarisler.qebul({ masinId: masin.id });
    app.sifarisler.hisseElave(id, { kod: 'EB-20', say: 2 });
    app.sifarisler.hisseElave(id, { kod: 'YF-01', say: 1 });
    hazirEt(app, id);
    const anbar = app.xatirlatma.gozleyenler().filter((x) => x.nov === 'anbar');
    assert.deepEqual(anbar.map((x) => [x.unvan, x.metn]), [['+994505550101', 'Anbar: Əyləc bəndi azalıb, 3 ədəd qalıb.']]);
  });
});

describe('göndərmə', () => {
  it('gecə yazılan mesaj səhər doqquzda gedir', async (t) => {
    const app = sinaqAppi(t, { vaxt: '2026-03-05T22:15' });
    app.xatirlatma.yaz({ nov: 'x', unvan: '+994500000000', metn: 'salam' });
    assert.equal(await app.xatirlatma.gonder(), 0);
    app.vaxtQoy('2026-03-06T08:59');
    assert.equal(await app.xatirlatma.gonder(), 0);
    app.vaxtQoy('2026-03-06T09:00');
    assert.equal(await app.xatirlatma.gonder(), 1);
    assert.equal(await app.xatirlatma.gonder(), 0);
  });

  it('kanal alınmasa, mesaj növbədə qalır', async (t) => {
    const app = sinaqAppi(t, { kanal: async ({ metn }) => { if (metn === 'a') throw new Error('şəbəkə'); } });
    app.xatirlatma.yaz({ nov: 'x', unvan: '+994500000000', metn: 'a' });
    app.xatirlatma.yaz({ nov: 'x', unvan: '+994500000000', metn: 'b' });
    assert.equal(await app.xatirlatma.gonder(), 1);
    assert.deepEqual(app.xatirlatma.gozleyenler().map((x) => x.metn), ['a']);
  });
});

describe('vaxtı çatan işlər', () => {
  it('yürüş on min keçəndə yağ xatırladılır, təkrar yazılmır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app, { km: 80_000 });
    assert.equal(app.xatirlatma.yagPlanla(), 0);
    app.sifarisler.qebul({ masinId: masin.id, km: 90_400 });
    assert.equal(app.xatirlatma.yagPlanla(), 1);
    assert.equal(app.xatirlatma.yagPlanla(), 0);
    assert.match(app.xatirlatma.gozleyenler()[0].metn, /10400 km gedib/);
  });

  it('yağ dəyişəndən sonra hesab təzədən başlayır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app, { km: 80_000 });
    hazirEt(app, app.sifarisler.qebul({ masinId: masin.id, km: 91_000, novu: 'yag' }).id);
    assert.equal(app.xatirlatma.yagPlanla(), 0);
  });

  it('son gəlişdən bir il keçəndə baxış xatırladılır', (t) => {
    const app = sinaqAppi(t);
    const { masin } = musteriVeMasin(app);
    app.sifarisler.qebul({ masinId: masin.id });
    app.vaxtQoy('2027-03-04T10:00');
    assert.equal(app.xatirlatma.baxisPlanla(), 0);
    app.vaxtQoy('2027-03-05T10:00');
    assert.equal(app.xatirlatma.baxisPlanla(), 1);
    assert.equal(app.xatirlatma.baxisPlanla(), 0);
    assert.deepEqual(novler(app), ['baxis']);
  });
});
