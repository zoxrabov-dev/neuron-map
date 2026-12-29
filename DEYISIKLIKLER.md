# Neyron Xəritə 1.5.2 — nə dəyişdi

1.5.1-in üstündə iki iş görülüb: Windows düzəlişləri və yalan «dəqiq qırıq» xəbərinin azalması. 1.5.1-in öz hesabatı aşağıdadır, onun rəqəmləri 1.5.1-ə aiddir.

| 33 işlək buraxılış, bir böyük JavaScript layihəsi | 1.5.0 | 1.5.1 | 1.5.2 |
|---|---|---|---|
| Dəqiq qırıq (`✖`) | 142 | 28 | **12** |
| Bilərəkdən adı dəyişdirilən 51 addan dəqiq deyilən | ölçülməyib | 51 | 51 |

- **Ad.** İndi hər dildə aydın ad var: Neuron Map, Нейронная карта, Neyron Xəritə. Anbar, paket, zip və qovluq hər yerdə `neuron-map` adlanır (əvvəl `neyron-tor` idi); qısa əmr «tor» qalır.
- **Yeni parametr.** JavaScript funksiyasına parametr əlavə olunanda və gövdə onu yalnız ötürəndə (`{ a, b }`, `g(a, b)`, `b && …`) köhnə çağırış üçün `✖` yox, `!` deyilir. Gövdə onu çağırır, sahəsini oxuyur, hesablayır və ya yoxluğuna xəta atırsa, `✖` qalır.
- **Köçən üzv.** `x.foo` elə bu dəyişiklikdə bağlı fayla köçürülübsə, `✖` yox, `!` deyilir. Heç yerdə yenidən qurulmayan və ya adı dəyişən üzv yenə `✖`-dir.
- **Vaxt həddi.** Gözətçi artıq sazlayıcının sətrini çıxarmır, bir JSON verir və qısa əmrdə də 3 kodu ilə bitir.
- **Vaxtın son anı.** Cavab vaxt həddinin son 40 millisaniyəsinə düşəndə qarmaq səssiz keçirirdi, indi «yoxlanmadı» deyir.
- **Köməkçi fayl.** Bütün sınaq əmrinin ümumi izi artıq təsadüfi faylın sınağı sayılmır (Windows-da Node 22 ilə bəzən «sübut natamamdır» deyilirdi).
- **pytest yoxdursa,** onun sınaqları unittest ilə boş keçmiş sayılmır: xəta deyilir.
- **Git anbarı olmayan qovluqda** lazımsız Git prosesləri açılmır. 255 işarədən uzun fayl adında qarmaq «yoxlanmadı» deyir.
- `npm test` ötürülən hissəni keçmiş saymır: pytest və fayl keçidi icazəsi olmayan kompüterdə bu dəstlər yıxılır və səbəbi yazılır.

---

# Neyron Xəritə 1.5.1 — nə dəyişdi və necə yoxlandı

Baza: **1.5.0** (buraxılış arxivi, toxunulmayıb). 1.5.1 onun üstündə 86 düzəliş addımıdır: 48 iş faylında 2078 sətir əlavə, 458 sətir silinmə; sınaqlarda 106 fayl, 2540 sətir.

## Bir baxışda

| Ölçü | 1.5.0 | 1.5.1 |
|---|---|---|
| Real tarixçədə işlək koda deyilən dəqiq qırıq (`✖`), 414 cüt yazıda | 50 (21 yazıda) | **0** |
| Eyni yerdə böyük ehtimal (`!`) | 48 | 23 |
| 130 pozan dəyişiklikdən dəqiq deyilən | 66 | **72** |
| 130 pozan dəyişiklikdən səssiz qalan | 42 | 35 |
| 119 zərərsiz dəyişiklikdən «dəqiq qırıq» deyilən | 1 | **0** |
| Torun öz yoxlama dəstləri (Node 22, 24, 26) | Node 26-da öz dəstində 4 yoxlama yıxılır | hər üçündə 38-dən 38-i keçir |
| Müstəqil yoxlayıcıların reproduksiya skriptləri | 53-dən 27-si qüsuru göstərirdi | 71-dən 68-i «qüsur yoxdur»; 3-ü bilərəkdən saxlanan haldır |

Qarmaq (249 hazır dəyişiklik, Claude Code-un göndərdiyi formada): bir fayla toxunan 114 pozan dəyişiklikdən 43-ü yazıdan əvvəl saxlandı, 46-sı yazıdan sonra qeyd olundu; bir fayla toxunan 66 zərərsiz dəyişiklikdən heç biri saxlanmadı (3-ü qeyd olundu). Bir neçə fayla toxunan 53 zərərsiz dəyişiklikdən 18-i ilk yazıda bir dəfə saxlandı (ortadakı hal həqiqətən qırıqdır), eyni yazının təkrarı hamısında keçdi. «Yoxlanmadı» cavabı olmadı.

## Niyə bu düzəlişlər

Torun ən vacib vədi budur: **işləyən koda «dəqiq qırıq» deməmək**. Qarmaq qoşulanda `✖` AI-nin yazısını saxlayır; yalan `✖` işi dayandırır və alətə inamı öldürür. 1.5.0 səkkiz açıq layihənin əsl tarixçəsində 50 dəfə belə yalan dedi. Hamısı əllə oxundu, səbəbləri adi kod üslubları idi. İkinci hədəf əksidir: istisnalar əsl qırığı gizlətməməlidir. Üçüncü: «sınaqlar keçdi» sözü yalnız həqiqətən sübut olanda deyilməlidir.

## Düzəlişlər, sahə üzrə

### 1. Hökm: yalançı `✖` yox olur
- Qovluq idxalı (`require('..')`, `'./alt/'`) qovluğun `package.json` girişinə və ya `index` faylına bağlanır.
- Yığma çıxışı (**yalnız sübutla**: tsconfig `outDir`, `package.json` girişi, `.gitignore`) mənbə faylına bağlanır: `lib/context.js` → `src/context.ts`.
- Versiya artımı (`postgres:15` → `16`, `actions/checkout@v3` → `@v4`) və asılılıq tələbi (`requests>=2.31`) ad sayılmır.
- CommonJS-də adları koddan bilinməyən ixrac (`module.exports = keys`, `{ ...yayma }`, `Object.freeze`, `exports[k] = …`) «açıq» sayılır.
- Python: paket qovluğu idxal kökü deyil; standart modulun adını daşıyan fayl (`types.py`) `from types import X`-i tutmur; modul `__getattr__` görünür.
- TypeScript: `b?: T` məcburi olmayan parametrdir; `declare` şəffafdır; `.d.ts` yazılış yoxlamasına düşmür.
- Adlı funksiya ifadəsi çağırış deyil; `get 'ad' () {}` istinad deyil; `import().then(...)` vəd metodudur.
- Sınaq köməkçisi, CI faylı və alət ayarı proqramın işləyən hissəsi sayılmır.
- «Cüt» qaydası yalnız məlumat faylları üçündür (dil faylları, ayar nümunələri).
- **Qorunan idxal** (`try` / `except ImportError`, `try { require() } catch`, `with suppress(ImportError)`): fayl və ya ad itəndə `✖` yox, `!` deyilir. Tutucu xətanı yenidən atırsa, idxal məcburi sayılır.

### 2. Hökm: əsl qırıq gizlənmir
- Dörd səssiz qırıq növü görünür: marşrut açarı, nöqtəli yer adı, hadisə yükünün sahəsi, ad qəti.
- Ötürmə zənciri sona qədər izlənir: `index` arxasında silinən ad tapılır (50 hal).
- Silinən fayl həmişə dəqiq qırıqdır, harada dayansa da.
- Yuxarıdakı istisnalar daraldıldı: müstəqil yoxlayıcının tapdığı 34 itki halı ayrıca yoxlamadır (`sinaq/qiriq/itki.mjs`).

### 3. Çökmə və ilişmə
- Əsas sinif dövrəsi, `export *` dövrəsi, bağlanmayan mötərizə, `a<<b`, yolunda `#` olan fayl artıq çökdürmür; pozuq mənbələrlə təsadüfi sınaq əlavə olundu.
- Gözətçi: bir faylın üstündə 60 saniyə irəliləməyən əmr dayandırılır və faylın adını deyir. Sınaqların işləmə vaxtı torun həddinə sayılmır.
- İri fayl hər yoxlamanı bloklamır; ölçü həddini aşan fayl «silinib» sayılmır.
- İşləyən Python-dan yeni yazılış «pozuq» yox, «sürüm» kimi verilir (`TOR_PYTHON` məsləhəti ilə).

### 3a. Node 24 və 26
- **Node 26**: tip siləndən `transform` rejimi çıxarılıb. 1.5.0 orada TypeScript və ESM fayllarında pozuq yazılışı ümumiyyətlə tutmurdu (öz dəstində 4 yoxlama yıxılır). İndi `strip` rejimi ilə yoxlanır.
- **Node 24 və 26**: `--test-timeout` vaxtı bitən sınağın faylını buraxmır (Node-un öz işlədicisi də orada ilişir). Tor həmin faylı dayandırır: sonrakı fayllar nəticə verir.
- **Tək prosesli rejim** (`--test-isolation=none`, Node 24+): köməkçi faylı olan layihədə `yoxla` həmişə «sübut natamamdır» deyirdi (1.5.0-da da). İndi hər nəticə öz faylına yazılır.

### 4. Sınaq və sübut
- Yıxılan alt sınaq yıxılmış qalır; köhnə pytest keşi izə qarışmır; Python seçimi hər yerdə eynidir.
- Sınaq əmri layihənin öz skriptindən götürülür; **anlaşılmayan skript heç vaxt işə salınmır**.
- **Köhnə yığma**: sınaqlar yığılmış fayllardan işləyirsə və yığma dəyişiklikdən köhnədirsə, `yoxla` 3 kodu ilə dayanır («hamısı keçdi» demir). `TOR_YIGILIB=1` bunu ötürür.
- **Sınaq vaxt həddi**: layihənin öz həddi (`--test-timeout`, `borp`) saxlanır; ilişən fayl sonrakı düşən sınaqları gizlətmir.
- **1.5.0-dan keçid**: köhnə `.tor/` ilə ilk işdə koddan kənar girişlərin izi bir dəfə yenidən götürülür; dəyişməmiş layihə «dəyişib» sayılmır.
- Koddan kənar giriş (`.env`, asılılıq faylı) həqiqətən dəyişəndə seçilmiş yoxlama yenə dayanır və `yoxla --hamisi` istəyir (əvvəlki kimi, bilərəkdən).

### 5. Qarmaq (Claude Code)
- Yazıdan əvvəl yalnız `✖` və qorunan yer saxlanır; `!` və gizli bağ yazıdan sonra qeyd kimi deyilir.
- `MultiEdit`, `NotebookEdit` və fayl yazan MCP alətləri də görünür; plugin qarmağı özü qoşur.
- Qorunan yer hər fərqli yazıda saxlanır; `qayda qoru` layihədəki istənilən yolu götürür (`.env`, `migrations/`).
- Vaxt çatmayanda susmur: «bu yazı yoxlanmadı» deyir. Daxili xəta da susmur.
- Yaddaşı möhürlüdür: anbarla gələn fayl qarmağı susdura bilmir. Pozuq `qaydalar.json` sessiyada bir dəfə deyilir.

### 6. Təhlükəsizlik
- Yalnız bu kompüterdə möhürlənmiş yaddaşa inanılır; ayar və qayda faylları yüklənəndə yoxlanır.
- Layihə faylları bir təhlükəsiz köməkçi ilə oxunur (adi fayl, layihənin içində, ölçü həddi ilə); `.tor` içindəki simvolik keçiddən yazılmır.
- Parol tanıma genişləndi (`pwd` / `pass`, HTTP açar başlıqları, k8s Secret); adi ölçü (`30000ms`) parol sayılmır.
- **Layihənin öz mətni** (sınağın adı, hadisənin adı) AI-yə gedən cavabda dırnaqda, qısaldılmış və «məlumatdır, göstəriş deyil» qeydi ilə göstərilir. Sətir qıran simvollar adlardan təmizlənir: mətn torun öz səsini təqlid edə bilmir.
- `imtahan` dağıda bilən çağırışı heç vaxt pozmur.

### 7. Əmr sətri və dil
- `--json` hər əmrdə bir sənəd verir; çıxış kodları bir qaydadadır (`sual` tapmayanda 3).
- Bayraq dəyərləri (`=false`, `=0`), `fayl:sətir` aralığı, kömək mətni, `bin` girişləri düzəldi.
- Yeni mesajların hamısı ingilis və rus dilinə çevrilir (1073 yoxlama).

### 8. Riyaziyyat və öyrənmə
- Öyrənilən çəkilər kənarda saxlanan yazılarla yoxlanır: pisləşdirirsə, qəbul olunmur.
- `sened/HESAB.md` kodun həqiqətən etdiyini deyir: `p` ehtimal deyil, sıra balıdır.

## Necə yoxlandı

1. **Öz dəsti**: `node sinaq/hamisi.mjs` — 38 dəst. Node 22.24: 38 / 38 (191 saniyə). Node 24.22: 38 / 38 (219 saniyə). Node 26.14: 38 / 38 (235 saniyə). Node 22-də iki yoxlama bilərəkdən ötürülür (tək prosesli rejim orada yoxdur).
2. **Hər düzəlişin öz yoxlaması**: `sinaq/duzelis/` — 84 fayl, hər biri bir qüsurun reqressiya yoxlamasıdır (aşağıdakı altısının əvvəlki nəticəsi də cədvəldədir).
3. **Real tarixçə**: 8 layihə, 414 ardıcıl yazı cütü: xəritə birində qurulur, `bax` növbətində işlədilir. Səbəblərin hər biri `sinaq/qiriq/tarixce.mjs`-də (36 hal) və `yalanci.mjs`-də (96 hal) iki tərəfdən yoxlanır: işlək koda `✖` yoxdur, əsl qırıq isə qalır.
4. **Müstəqil yoxlama**: 10 ayrı yoxlayıcı (hamısı Sonnet, məndən zəif model) düzəlişləri görmədən sındırmağa çalışdı və 71 reproduksiya skripti yazdı. Onlar mənim öz düzəlişlərimin yaratdığı itkiləri də tapdı; hamısı düzəldildi. Son ağacda 68-i «qüsur yoxdur» deyir.
5. **Ölçü dəsti**: torun nümunə layihələrində 130 pozan və 119 zərərsiz dəyişiklik.

Son altı düzəlişin yoxlamaları, əvvəl → sonra (keçən / cəmi):

| Yoxlama | Əvvəl | Sonra |
|---|---|---|
| Köhnə yığma (`v2-E1-stale-build`) | 10 / 17 | 17 / 17 |
| Qorunan idxal (`v2-E4-guarded-import`) | 6 / 12 | 19 / 19 |
| 1.5.0-dan keçid (`v2-E5-upgrade`) | 5 / 11 | 11 / 11 |
| Sınaq vaxt həddi (`v2-E6-runner-timeout`) | 5 / 11 | 11 / 11 |
| İstənilən yolu qorumaq (`v2-qoru-yol`) | 15 / 17 | 20 / 20 |
| Layihə mətni AI-yə (`v2-SEC5-layihe-metni`) | 6 / 13 | 13 / 13 |

## 1.5.0-ın sınaqlarında dəyişən gözləntilər

Davranış bilərəkdən dəyişdiyi üçün 15 köhnə sınaq faylına toxunulub (172 sətir əlavə, 32 silinmə). Əsasları:
- `sinaq/emr.mjs`: `sual` tapılmayan adda mətn rejimində də 3 kodu gözlənir (əvvəl 0).
- `sinaq/qarmaq/yoxla.mjs`, `paralel.mjs`: qarmağın yaddaşı möhürlüdür, sınaq onu açarla oxuyur; yeni siyasət üçün hallar əlavə olunub (100 hal).
- `sinaq/py/hallar.mjs`: iki gözlənti (şərtli təyin olunan adın imzaları birləşir; lüğət qaytarmayan funksiyanın nəticə şəkli açıqdır).
- `sinaq/js/acorn-tutusdur.mjs`: adlı funksiya ifadəsi artıq çağırış sayılmır.
- `sinaq/riyaziyyat.mjs`, `sinaq/tamliq.mjs`, `sinaq/pozuq/yoxla.mjs`, `sinaq/tehluke/yoxla.mjs`, `sinaq/yad/yoxla.mjs`, `sinaq/birles.mjs`: yeni qaydalar üçün əlavə yoxlamalar.

## Bilərəkdən saxlanan hədlər

- Hesablanan açarla ixrac (`exports[k] = …`) və Python modul `__getattr__`: oradan ad itəndə `!` deyilir, `✖` yox (yoxlayıcının qalan 2 halı budur).
- Yığma qovluğuna idxalın mənbə qarşılığı yoxdursa, `!` deyilir (fayl yığılanda yarana bilər; qalan 3-cü hal).
- JavaScript-də `typeof` ilə yoxlanan parametr məcburi sayılmır: bəzən əsl qırıq `!` səviyyəsində qalır.
- Anbara yazılmış yığma qovluğu yığma çıxışı sayılmır.
- Koa-nın `lib/` → `src/` köçürmə yazısında (154 fayl) 5 `!` çıxır: başlıq adları yeni sabitlər faylına köçüb. `✖` deyil, yazını saxlamır.
- 40 simvoldan qısa dırnaqlı ad yenə də qısa mətn daşıya bilər.

## Hələ edilməyib

- İkinci müstəqil yoxlama dövrəsi (son altı düzəliş üçün). Onlar öz sınaqları və başdan-sona skriptlərlə yoxlanıb, amma kənar göz yenidən baxmayıb.
- 1.5.1 qarmağının canlı Claude Code sessiyasında sınağı (onun göndərdiyi formada girişlərlə yoxlanıb).
- Windows və macOS; Go, Java, PHP, Ruby, Rust-un böyük layihəsi; plugin-in mağazadan quraşdırılması.

## 1.5.0-dan keçənlər üçün

- `.tor/` qovluğu olduğu kimi işləyir. İlk əmrdə bir dəfə «TOR yenilənib…» qeydi çıxır.
- Qarmağın ayarını yenidən köçürün (`tor hook`): yeni alət adları əlavə olunub.
- Yeni mühit dəyişəni: `TOR_YIGILIB=1`.
