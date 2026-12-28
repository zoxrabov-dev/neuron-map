# Testlər

Bütün dəst (bir proses, təxminən 2 saniyə), layihənin kökündən:

```
node --test --test-isolation=none "test/*.test.mjs"
```

Eynisi: `npm test`. Bir fayl:

```
node --test --test-isolation=none test/faktura.test.mjs
```

Node 24 və ondan yuxarı lazımdır, əlavə paket yoxdur. Testlər müvəqqəti qovluqda işləyir, `melumat/` qovluğuna toxunmur.
