# Testlər

Asılılıq yoxdur: Python 3.14 və Node 24. Əmrlər layihənin kökündən işə salınır.

```sh
python -X utf8 -B -m unittest discover -s tests/server
node --test --test-isolation=none "tests/web/*.test.mjs"
```

Birinci əmr arxa tərəfi yoxlayır. İkinci əmr brauzer modullarını kiçik saxta DOM-da yoxlayır;
`page.test.mjs` bütöv səhifəni əsl Python arxa tərəfi ilə işlədir (prosesi özü açıb bağlayır,
başqa yolda olan Python üçün `PYTHON` mühit dəyişəni).
