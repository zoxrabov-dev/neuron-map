# Testlər

Node 24.20 və ya daha yeni lazımdır, başqa heç nə quraşdırılmır. Əmrlər `esas/` qovluğunda işlədilir.

Bütün testlər (13 fayl, 167 hal, bir proses, 1–2 saniyə):

```
node --test --test-isolation=none "test/*.test.ts"
```

Bir fayl:

```
node --test --test-isolation=none "test/audit.test.ts"
```

Adına görə bir hal:

```
node --test --test-isolation=none --test-name-pattern="keçmiş gün üçün təkrar audit" "test/*.test.ts"
```

Baza yaddaşda açılır, faktura faylları sistemin müvəqqəti qovluğuna yazılır və sonda silinir. Şəbəkə lazım deyil: SMS, məktub və webhook saxta kuryerə gedir (`test/komek.ts`).
