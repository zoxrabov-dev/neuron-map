# Testlər

Node 24 lazımdır, başqa asılılıq yoxdur. Əmrlər bu qovluqdan işə salınır.

Bütün dəst (bir proses, təxminən 1 saniyə):

    node --test --test-isolation=none "test/*.test.ts"

Hər fayl ayrı prosesdə, bir-bir:

    node --test --test-concurrency=1 "test/*.test.ts"

Bir fayl və ya bir hal:

    node --test test/cart.test.ts
    node --test --test-name-pattern="on dəqiqə tamam olanda" test/cart.test.ts
