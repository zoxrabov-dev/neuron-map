# Testlər

Node 24 lazımdır, asılılıq yoxdur. Bu qovluqda (`package.json` olan yerdə):

```
node --test --test-isolation=none "test/*.test.ts"
```

Bütün testlər bir prosesdə gedir (~1 saniyə). Bir fayl:

```
node --test --test-isolation=none test/notes.test.ts
```

Müvəqqəti fayllar `test/.tmp/` içində açılır və testdən sonra silinir.
