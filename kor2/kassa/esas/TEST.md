# Testlər

Node 24 və ya yuxarı; heç nə quraşdırılmır. Əmrlər bu qovluqda (`esas/`) işlədilir.

Bütün dəst, bir proseslə (~1–2 saniyə):

```
node --test --test-isolation=none "test/*.test.js"
```

Bir fayl:

```
node --test --test-isolation=none test/cart.test.js
```

Bir hal (adının bir hissəsi ilə):

```
node --test --test-isolation=none --test-name-pattern="jurnal" "test/*.test.js"
```

Brauzer skriptləri `test/ui.test.js`-də `index.html`-dəki sıra ilə, `vm` və kiçik saxta səhifədə açılır (`test/helpers/page.js`); sorğular birbaşa kassanın özünə gedir. Disk işlədən testlər müvəqqəti qovluqda öz bazasını açır və sonda silir. Saat qurşağını testlər özü qoyur (Bakı).
