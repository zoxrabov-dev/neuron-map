<p align="center"><a href="README.md">English</a> · <a href="README.ru.md">Русский</a> · <b>Azərbaycanca</b> · <a href="https://zoxrabov-dev.github.io/neuron-map/?dil=az">Təqdimat</a></p>

![Neyron Xəritə](sekil/banner-az.svg)

# Neyron Xəritə

*Paketin və əmrin adı: `neuron-map`, qısaca «tor».*

Proqramın öz əlaqə beyni. Layihəyə qoşulanda papkaları özü gəzir, funksiyaları «hüceyrə», aralarındakı bağı «sinir» kimi saxlayır və kod yazılmazdan əvvəl «bu dəyişsə, nə pozula bilər?» sualına cavab verir. Layihənin kodunu dəyişmir.

Lazım olan: Node (yoxlanan versiya 24; ən azı 22 tövsiyə olunur). Python layihəsi üçün onun öz Python-u. Quraşdırma, internet və açar istəmir.

Tor üç dildə danışır: Azərbaycanca, ingiliscə, rusca. Dili kompüterdən götürür; `tor dil az` seçimi yadda saxlayır. Əmrlərin ingiliscə adı da var: `connect` = `qos`, `ask` = `sual`, `diff` = `bax`, `check` = `yoxla`.

Bu qovluq heç bir layihəyə bağlı deyil: hansına qoşulsa, onun öz fayllarını oxuyub öyrənir. Sadə izah — `NEURON-MAP.html`, texniki quruluş — `sened/QURULUS.md`.

![Misal](sekil/demo-az.svg)

## Claude Code-a qoşmaq

```
claude plugin marketplace add zoxrabov-dev/neuron-map
claude plugin install neuron-map@neuron-map
```

Və ya bacarıq qovluğuna klonlayın:

```
git clone https://github.com/zoxrabov-dev/neuron-map "$HOME/.claude/skills/neuron-map"
```

Sonra layihənizdə Claude-a «bu layihəni tora qoş» deyin.

## Qovluğun içi

- `tor.mjs` — bütün əmrlər; `lib/` — torun kodu; `qarmaq/` — Claude Code yazanda özü işə düşən hissə
- `SKILL.md` — AI-nin toru necə işlətməsinin qaydası (qovluq elə bu halı ilə Claude bacarığıdır)
- `numune/` — yalnız misal: kiçik uydurma «gün planı» proqramı
- `sinaq/` — torun öz yoxlamaları; `sened/` — quruluş, dəqiqlik, mənbələr

## Saxlamaq

Qovluğu olduğu kimi diskə, başqa kompüterə və ya GitHub-a qoymaq olar: yerindən asılı deyil. Layihədən kənarda saxlamaq yaxşıdır. Layihənin içinə qoyulsa, tor özünü onun kodu saymır, amma layihənin öz sınaq əmri (məsələn, parametrsiz `node --test`) torun yoxlamalarını da tapıb işlədə bilər. Qoşulan layihənin `.tor/` qovluğu bura aid deyil, o, layihənin özündə qalır.

## Qoşmaq

```
node "<paketin yolu>/tor.mjs" qos "<layihənin qovluğu>" --tam
```

Layihədə `.tor/` qovluğu yaranır. `--tam` iki işi birdən görür:

1. `qos` — papkaları gəzir, hüceyrələri və sinirləri qurur (kodu yalnız oxuyur, saniyələr çəkir);
2. `yaz` — layihənin sınaqlarını bir dəfə işlədir, hər birinin keçdiyi yolu saxlayır.

Sınaqlar ağırdırsa və ya əsl hesaba, bazaya, sənədə toxunursa, `--tam` yazmayın: `qos` təkbaşına kifayətdir, yalnız «hansı sınaq düşəcək» siyahısı uzun olur.

Aşağıda `tor` = `node "<paketin yolu>/tor.mjs"`. Əmrlər layihənin qovluğundan işlədilir.

### Öz imtahanı (istəyə görə, ayrıca razılıqla)

```
tor imtahan --razi
```

Müvəqqəti qovluqdakı nüsxədə kodu bir-bir qəsdən pozur, hər dəfə sınaqları işlədir, öz dəqiqliyini sayır və bu layihəyə uyğunlaşır (ən çox 20 dəqiqə; `--say=20` — daha az pozuntu). Fayla yazan, silən, şəbəkəyə, bazaya və başqa proqrama toxunan yerlər, həm də onlara aparan şərtlər pozulmur. **Sınaqların özü əsl bazaya, hesaba, telefona və ya sənədə toxunursa, bu əmri işlətməyin.** Fayl adı ayardan gələndə nüsxədəki sınaq da həmin fayla yaza bilər; tor bunu koddan görüb kənara qoymağa çalışır, amma qapalı mühit yaratmır. Yarıda kəsilsə, nüsxə müvəqqəti qovluqda qalır və növbəti imtahan onu silir.

## Claude-a bacarıq kimi qoşmaq və ayırmaq (AI üçün)

Sahib istəyəndə qovluğu bütöv `~/.claude/skills/neuron-map/` yerinə köçür: `SKILL.md` birbaşa həmin qovluqda olmalıdır. İçində yol yazmaq lazım deyil, öz yerini özü tapır. Sonra istənilən layihədə «bu layihəni tora qoş» demək kifayətdir. Köçürmədən də işləyir: yuxarıdakı `node "<paketin yolu>/tor.mjs"` əmri ilə.

Qarmaq ayrıca qoşulur: `tor qarmaq` hazır ayarı göstərir; onu yalnız sahibin icazəsi ilə ayara əlavə et. Paket başqa yerə köçəndə qarmağın ayarındakı yol da dəyişməlidir.

«Toru ayır» deyəndə: layihənin `.tor/` qovluğunu və qarmağın ayardakı hissəsini çıxar (silməzdən əvvəl siyahını sahibə göstər). Layihənin kodunda tordan heç nə qalmır.

## Üç qapı

1. **Yazılmazdan əvvəl** — `sual`
   ```
   tor sual "src/siyahi.js#createSiyahi" --ne="qaytardığı cəmi dəyişirəm"
   tor sual "src/siyahi.js:12-20"
   tor sual "plan.hazir"             # hadisənin, açarın, ünvanın adı: yazıldığı bütün yerlər birdən
   tor sual "hesabatın yazılması"    # sözlə axtarış
   ```
   `güclü` və `GİZLİ ƏLAQƏ` yerləri açılıb oxunur. «Güclü» əvvəl baxılası yerdir: imtahanda on belə yerdən təxminən biri həqiqətən pozulmuşdu. Onlar da dəyişməlidirsə, hamısı bir işdə dəyişir.
2. **Yazılan kimi** — `bax`: hansı əlaqə qırıldı. `✖` dəqiq qırıqdır, `!` böyük ehtimal, `·` məlumat. Yer açılıb baxılıb və kod düzdürsə, xəbər yalandır: sınaqlar keçəndən sonra `tor tesdiq` onu bir də demir.
3. **Bitəndə** — iş gedərkən `yoxla` yalnız dəyən sınaqların fayllarını işlədir; kod dəyişməyibsə, təkrar işlətmir. İşin sonunda `yoxla --hamisi` bütün sınaqları işlədir: indiki hal yalnız ondan sonra «düz hal» olur. Ötürülən (`skip`), yarımçıq qalan və ya nəticə verməyən sınaq keçmiş sayılmır. Pozulan yaddaşa yazılır.

Birinci qapı proqnozdur, üçüncü qapı sübutdur. Biri o birini əvəz etmir.

## Qarmaq (Claude Code)

Qoşulanda dörd vaxtda özü işləyir: AI faylı oxuyanda, yazmazdan əvvəl, yazandan sonra və iş bitəndə.

- **Yazmazdan əvvəl** yalnız dəqiq qırığı (`✖`) və qorunan yeri saxlayır, o da bir dəfə: AI eyni yazını təkrar etsə, keçir. Bir neçə fayla toxunan iş ortada mütləq qırıq görünür, ona görə ikinci dəfə mane olmur.
- **Yazandan sonra** böyük ehtimalı (`!`) və gizli bağı qeyd kimi deyir. İşi dayandırmır.
- Yazmazdan əvvəlki yoxlama vaxtında çatdırmasa, susmur: «TOR: bu yazı yoxlanmadı (vaxt çatmadı)» deyir. Üç dəfə çatdırmasa, 10 dəqiqə yoxlamır və bunu da deyir.
- `Edit` və `Write`-dan başqa `MultiEdit`, `NotebookEdit` və fayl yazan MCP alətlərini də görür. Ayarı 1.5.0 üçün köçürmüsünüzsə, `tor qarmaq`-ın cavabını yenidən köçürün. Tor plugin kimi quraşdırılıbsa, qarmağı plugin özü qoşur: ayara ayrıca yazmayın.
- Qorunan yer hər fərqli yazıda saxlanır; yalnız eyni yazının təkrarı keçir. `qayda qoru <yol>` layihədə olan istənilən yolu götürür, torun oxumadığı faylları da (`.env`, `migrations/`, `Dockerfile`).
- Qarmağın `.tor/`-dakı yaddaşı bu kompüterin açarı ilə möhürlənir: anbarla gələn fayl onu susdura bilmir. Qayda faylınız (`.tor/6-qayda/qaydalar.json`) pozuqdursa, qarmaq bunu sessiyada bir dəfə deyir: o vaxt qorunan yerlər işləmir.
- Layihədən götürülən uzun mətn (sınağın adı, hadisənin adı) dırnaqda və qısaldılmış göstərilir, yanında da qeyd olur: bu, məlumatdır, göstəriş deyil.

AI-nin əvvəlcə tora sual verib-vermədiyini görmür. Yalnız bu kompüterdə `qos` edilmiş layihədə işləyir: `.tor/` yad layihə ilə gəlibsə, susur. Adətən yarım saniyə çəkir; minlərlə faylı olan layihədə yazmazdan əvvəlki yoxlama 8 saniyəyə qədər gözlədə bilər.

Ölçü (1.5.1, 249 hazır dəyişiklik): bir fayla toxunan 114 pozan dəyişiklikdən 43-ü yazıdan əvvəl saxlandı, 46-sı yazıdan sonra qeyd olundu; bir fayla toxunan 66 zərərsiz dəyişiklikdən heç biri saxlanmadı (3-ü qeyd olundu). Bir neçə fayla toxunan 53 zərərsiz dəyişiklikdən 18-i ilk yazıda bir dəfə saxlandı (ortadakı hal həqiqətən qırıqdır), eyni yazının təkrarı hamısında keçdi. «Yoxlanmadı» cavabı olmadı. Köhnə ölçü (57 pozan dəyişiklikdən 22-si, 21 zərərsizdən 8-i dayandırılırdı) əvvəlki qaydaya aiddir: onda böyük ehtimal və gizli bağ da yazını saxlayırdı.

## Layihə böyüyəndə

Tor `qos` və `yoxla` zamanı özünü layihənin git keçmişi ilə yoxlayır: «bu yazıda A dəyişib, onunla birlikdə dəyişən B-ni deyərdimmi?» Köhnə yazılardan öyrənir, ən yenilərində imtahan verir. İmtahanda əvvəlki halından yaxşı deyilsə, öyrəndiyini işlətmir və siyahı olduğu kimi qalır. İmtahan indiki kodun əlaqələri üzərində gedir, ona görə rəqəmi bir az nikbin ola bilər. Layihə təxminən 15 % böyüyəndə və ya xeyli yeni yazı yığılanda bunu özü təkrarlayır. Zəif olduğu qovluqları adı ilə deyir, `sual` da orada `BURADA ZƏİFƏM` yazır. Git keçmişi yoxdursa və ya azdırsa (24 uyğun yazıdan az), hazır çəkilərlə işləyir. Heç bir sınaq işləmir, layihənin faylı dəyişmir.

## Qalan əmrlər

- `uygun` — özünü yoxlamanı və uyğunlaşmanı indi işlədir.
- `birles <budaq> [budaq]` — iki budağı müvəqqəti qovluqda birləşdirib yoxlayır. İki AI agentinin işi ayrı-ayrılıqda düz ola, git onları toqquşmasız birləşdirə, amma nəticə pozula bilər. Yalnız birlikdə qırılan əlaqəni göstərir, hər budağın və birləşmiş halın sınaqlarını işlədir, düşən sınağı iki dəfə yoxlayır. Layihənin faylları, budaqları və git tarixçəsi dəyişmir. Hər iki budağın sınaqları işlədiyi üçün yalnız etibar etdiyiniz budaqlarda işlədin. Git 2.38 və ya daha yenisi lazımdır; simvolik keçid və alt-layihə dəstəklənmir.
- `mcp` — toru MCP dəstəkləyən başqa AI proqramlarına (Cursor, VS Code, Claude Desktop) açan yerli server. Şəbəkəyə çıxmır, sınaq işlətmir, kodu dəyişmir. Əvvəl layihəni qoşun, sonra proqramın ayarına yazın: `{ "mcpServers": { "neuron-map": { "command": "node", "args": ["<tor qovluğu>/tor.mjs", "mcp", "--kok=<layihə qovluğu>"] } } }`
- `oyren "<nə pozuldu>" --deyisen=<yer> --pozulan=<yer>` — sonradan tapılan pozulmanı öyrədir.
- `qayda` — qaydaları göstərir; `qayda qoru "<fayl#ad>" "<söz>"` — toxunulmaz yer; `qayda --teze` — istiqamət və cütləri yenidən tapır.
- `goster` — şəbəkənin şəkli, bir HTML fayl.
- `tesdiq` — müqayisə nöqtəsini əl ilə indiki hala çəkir. Sınaq sübutu sayılmır. Sonuncu yoxlama yıxılıbsa, bunu deyir.
- `qarmaq` — Claude Code-a qoşmaq üçün hazır ayarı göstərir. Heç nəyi özü qoşmur.
- `yaz "<işin adı>" -- <əmr>` — sınaq olmayan işin izini də yazır. Siyahıda o da sınaqlarla birlikdə sayılır.
- `--kok="<qovluq>"` — başqa yerdən işlədəndə.
- `--json` — proqram üçün cavab: hər əmr bir JSON sənədi verir. `sual`, `bax`, `birles` və `qarmaq`-ın öz forması var (`qarmaq --json` yalnız ayar hissəsini verir); qalanları `{"emr": əmr, "kod": çıxış kodu, "setirler": [sətirlər]}` zərfi ilə çıxır, xəta olanda `"xeta"` da yazılır. Açarlar dildən asılı deyil.
- Çıxış kodları: `0` — bitdi; `1` — xəta və ya düşən sınaq; `2` — dəqiq qırıq (`✖`) və ya qorunan yer; `3` — sübut natamamdır (cavab yarımçıqdır, yer tapılmadı, sınaq ötürülüb və ya nəticə verməyib).
- Mühit dəyişənləri: `TOR_EV` — torun öz qovluğu (`~/.tor` əvəzinə); `TOR_DIL` — dil; `TOR_PYTHON` — Python-un yolu; `TOR_VAXT` — oxuyan əmrlərin vaxt həddi, saniyə (`qos` və `yoxla` üçün 600, qalanlarına 180; `0` — nəzarətsiz); `TOR_SAZ=1` — daxili xətanın tam izi; `TOR_QARMAQ_VAXT` — qarmağın cavab vaxtı, ms; `TOR_QARMAQ_FAYL` və `TOR_QARMAQ_YADDAS` — qarmağın yaddaşda saxladığı şəbəkənin hədləri (fayl sayı; MB, `0` — iri şəbəkə saxlanmır); `TOR_QARMAQ_ISCI=0` — qarmaq arxa işçisiz işləyir.
- `yoxla`, `qos --tam`, `yaz` və `imtahan` layihənin öz sınaqlarını (və ya verdiyiniz əmri) işlədir: etibar etmədiyiniz layihədə işlətməyin. Sınaq əmrini başa düşmürsə, tor onu işlətmir və bunu deyir.
- `yoxla` iki halda 3 kodu ilə dayanır və səbəbini yazır. Birinci: sınaqlar yığılmış fayllardan işləyir (`src/`-dən yığılan `lib/`), yığma isə dəyişiklikdən köhnədir — əvvəl layihəni yığın (yığmısınızsa, amma fayllar dəyişməyibsə: `TOR_YIGILIB=1`). İkinci: koddan kənar giriş dəyişib (`.env`, asılılıq faylı, torun oxumadığı fayl) — `yoxla --hamisi` lazımdır. Tor yenilənəndən sonra bu iz bir dəfə yenidən götürülür və tor bunu deyir.
- Layihənin sınaq əmrində hər sınağa vaxt həddi varsa (`--test-timeout`, `borp`-un 30 saniyəsi), tor onu saxlayır: ilişən bir fayl ondan sonrakı düşən sınaqları gizlətmir. Vaxt bitəndə nəticəsi gəlməyən ilk faylın adını deyir.
- `TOR_VAXT` torun öz işinə aiddir (oxumaq, şəbəkəni qurmaq): sınaqların işləmə vaxtı ona sayılmır.
- Əmri boru ilə işlədəndə (`tor yoxla | tail`) çıxış kodu `tail`-in kodudur: əvvəlcə `set -o pipefail` yazın.
- Oxuyan əmr vaxt həddini keçəndə və ya bir faylın üstündə 60 saniyədən çox ilişəndə dayandırılır və son oxunan faylın adını deyir: o faylı `.tor/ayar.json`-da «oxunma» siyahısına yazın.

## Yeddi qat

Kökdən yuxarı; hər biri layihənin `.tor/` qovluğundadır.

1. **Quruluş** — papkalar, fayllar, dillər, girişlər → `XERITE.md`
2. **Hüceyrələr** — funksiya, sinif, sabit, cədvəl, ünvan, ayar, element, üslub → `2-huceyre/`
3. **Sinirlər** — açıq (çağırır, oxuyur, törəyir) və gizli (ortaq ad, sahə, baza, ünvan, fayl, cüt iş, ortaq hal, sıra) → `3-sinir/`
4. **Yollar** — hər işin hansı hüceyrələrdən keçdiyi → `4-yol/`
5. **Yaddaş** — git keçmişi, pozulmalar, öyrənilən çəkilər → `5-yaddas/`
6. **Qaydalar** — toxunulmaz yer, istiqamət, cüt → `6-qayda/` (əllə dəyişmək olar)
7. **Beyin** — proqnoz və öz imtahanının nəticəsi → `7-beyin/`

`.tor/` içindəki yaddaş (2–5 və 7-ci qatlar) bu kompüterin açarı ilə şifrələnir. Kodun özü orada saxlanmır. Saxlanan: ad, sətir nömrəsi, qısa nişan, kodda dırnaq içində yazılan mətnlər (hadisə, ünvan, ayar açarı kimi) və funksiyanın üstündəki şərhin əvvəli. Hamısı yenidən qurula bilər; yalnız `ayar.json` və `6-qayda/qaydalar.json` sizindir.

## Açar və parol

- `.env`, sertifikat, açar faylları, `secrets/`, `sexsi/`, `.runtime/` kimi yerlər açılmır.
- Kodun içinə açıq yazılmış parol və açar `.tor/`-a nişanla düşür: ‹gizli:1a2b3c4d›. Nişan bu kompüterin gizli açarı ilə hesablanır (`~/.tor/acar`), ondan parolu geri tapmaq olmur. Eyni mətnin nişanı hər yerdə eynidir, əlaqə itmir.
- Süzgəcin iki qaydası var. Adi ada oxşamayan qarışıq mətn (hərf, rəqəm, işarə) harada dursa da gizlənir. Adi sözdən ibarət parol isə yalnız yanında parol olduğunu deyən işarə varsa gizlənir, o da hər yazılışda yox. Sözlərdən ibarət fayl, sinif və modul adları (`sk-folding-cube.js`) gizlənmir. Sınaqların adı və xəta mətni də bu süzgəcdən keçir.
- Yoxlaması — `sinaq/gizli/`. Müstəqil yoxlayanların yazdığı 252 yazılışda qarışıq parol heç yerdə keçmir, adi sözdən ibarət parol 201-ində tutulur. Daha çətin 153 yazılışlıq siyahıda isə 88-ində: qalanı tanınmır.
- 100 % deyil: adi sözə oxşayan parolun yanında işarə yoxdursa, tor onu tanımır. Ona görə `.tor/` yaddaşı həm də şifrələnir (AES-256; açar layihədən kənarda, `~/.tor/acar`-dadır): qovluq kənara düşsə, oxunmur. Açıq qalan dörd fayl: `XERITE.md`, `ayar.json`, `qaydalar.json` və `goster` səhifəsi — səhifəni göndərməzdən əvvəl baxın.
- Əksi də olur: bəzi texniki adlar (`wav2vec2`, `m5.2xlarge`) parola oxşayır və nişanla görünür. Əlaqə itmir, yalnız ad oxunmur.
- Git-ə `.tor/`-dan yalnız `XERITE.md`, `ayar.json`, `6-qayda/qaydalar.json` və `.gitignore` düşür; qalanını `.tor/.gitignore` saxlayır.

## Yad layihə

Klon və ya arxivlə gələn layihə torun özünə heç nə etdirə bilməsin deyə (yoxlaması — `sinaq/yad/`): `qos` onun kodunu və `.git/config`-dəki əmrləri işə salmır; `.tor/` başqa yerə aparan keçiddirsə, ora yazmır; `ayar.json` bir faylı tordan gizlədibsə, `qos`, `bax` və qarmaq bunu deyir. `yaz`, `yoxla` və `imtahan` isə layihənin öz sınaqlarını işlədir — onları yalnız inandığınız layihədə işlədin.

## Nə vaxt inanmaq, nə vaxt yox

- «Dəyən iş» siyahısı kod üçün izə əsaslanır: iş dəyişən yerdən keçmirsə, siyahıdan çıxır. Nadir hallarda bu səhv olur: 1-ci imtahanda yeni mətn məlum olanda 83 düşən sınaqdan 1-i belə itmişdi. Ayar, baza, HTML və CSS üçün iz yoxdur — orada ad əlaqəsinə baxılır. İz yazılmayıbsa (`yaz` işləməyibsə), siyahı yalnız ehtimaldır.
- «Dəyər» siyahısı ehtimaldır və uzundur. Sıra vacibdir: ən təhlükəlisi yuxarıdadır.
- `KOR YER` — ad işləyəndə qurulur, koddan görünmür; özünüz baxın.
- Dəqiq qırıq (`✖`) yalnız koddan görünən əlaqəyə verilir. Layihədə yığma çıxışının sübutu varsa (tsconfig-də `outDir`, `package.json`-da `dist/…` girişi, `.gitignore`-da `lib/` kimi qovluq və yanında `src/`), o qovluqdakı fayla idxal mənbə faylına bağlanır; mənbəsi tapılmasa, tor bunu dəqiq qırıq saymır, çünki fayl yığılanda yarana bilər. `require('..')` kimi qovluq idxalı həmin qovluğun `package.json` girişinə və ya `index` faylına bağlanır.
- `module.exports = keys`, `{ ...yayma }`, `Object.freeze(…)` kimi ixracda adların siyahısı koddan tam görünmür: belə fayldan yeni ad idxal olunanda tor «bu ad yoxdur» demir. `module.exports = { a, b }` kimi açıq siyahıda isə deyir.
- İdxal `try` / `except ImportError` (JavaScript-də `try { require(…) } catch`) və ya `with suppress(ImportError)` altındadırsa, o fayl və ya ad itəndə tor dəqiq qırıq yox, böyük ehtimal (`!`) deyir: proqramın ehtiyat yolu var. Tutucu xətanı yenidən atırsa (`except ImportError: raise …`), idxal məcburi sayılır.
- Adı hesablanan ixrac (`exports[k] = …`, Python modulunda `__getattr__`) da siyahını açıq edir: oradan ad itəndə `!` deyilir. JavaScript-də funksiyanın `typeof` ilə yoxladığı parametr məcburi sayılmır.
- Yığma qovluğu anbara yazılıbsa (içində layihənin öz faylları var), tor onu yığma çıxışı saymır, adi kod kimi oxuyur. Yığılmış fayllardan işləyən sınağın izi mənbə faylına düşmür: belə layihədə mənbə üçün «yoxlayan iş yoxdur» görünə bilər.
- Sınaq köməkçisi, CI faylı və alət ayarı (`pyproject.toml`-da `[tool.…]`, `.github/`, `tox.ini`) proqramın işləyən hissəsi sayılmır: yalnız orada dəyişən ad dəqiq qırıq vermir. Versiya artımı (`actions/checkout@v3` → `@v4`, `postgres:15` → `16`) ad dəyişməsi deyil.
- «Cüt» qaydası (iki faylın açarları eyni olmalıdır) yalnız məlumat faylları üçün təklif olunur: dil faylları, ayar nümunələri. Kod və sınaq faylları cüt sayılmır.
- «Hansı yer qırıldı» bunları tutmur: CSV başlığının adı, sahələrin sırası, kodun içində yazılan `CREATE TABLE`-dən çıxan sütun, `.jsx` / `.tsx`-də pozuq yazılış. Orada yalnız siyahı ilə xəbərdarlıq edir.
- Adi sözlə sual sözün özünü axtarır, mənasını yox: kodda «ləğv» yoxdursa, `cancel` yazmaq lazımdır.
- `YOXLAYAN İŞ YOXDUR` — orada səhvi heç bir sınaq görməz. `TƏZƏ YER` — yeni hissədir, hansı sınağın oradan keçdiyini `yoxla` yazacaq.
- Tanımadığı fayl növündə (`.dat` kimi) dəyişikliyi görmür: ondan düşən sınağı «ya köhnə dərddir, ya da oxumadığı fayl dəyişib» deyə yazır.
- Məntiq səhvini, AI modelinin cavabını, internetdən asılı işi tor görmür.

## Dillər

Tam oxunan: JavaScript, TypeScript, JSX / TSX, Python. Quruluşu və əlaqəsi oxunan: HTML və şablonlar, Vue, Svelte, CSS / SCSS / LESS, SQL, JSON, YAML, TOML, INI, Go, Java, Kotlin, C#, PHP, Ruby, Rust, Swift, Dart, C / C++, shell, PowerShell, sənəd. Sınağın izini yazmaq: node:test, vitest, jest, mocha, unittest, pytest və istənilən Node / Python əmri.

## Yoxlamalar

```
node sinaq/hamisi.mjs     # bütün yoxlamalar: 38 dəst, 3–4 dəqiqə (və ya: npm test)
```

Kor imtahanın layihələri və əsl nəticələri [`exam` budağındadır](https://github.com/zoxrabov-dev/neuron-map/tree/exam): bir əmrlə özünüz təkrar edə bilərsiniz.

Rəqəmlər və necə ölçüldüyü — `sened/DEQIQLIK.md`.

**İşlək koda «qırıq» deməmək (1.5.1).** Qarmaq qoşulanda dəqiq qırıq (`✖`) yazını saxlayır, ona görə işləyən kodda çıxmamalıdır. Bu, səkkiz açıq layihənin (koa, express, fastify, commander.js, ky, click, httpx, boltons) əsl git tarixçəsində ölçülüb: xəritə bir yazıda qurulur, `bax` növbəti yazıda işlədilir, cəmi 414 cüt.

| | 1.5.0 | 1.5.1 |
|---|---|---|
| Dəqiq qırıq (`✖`) deyilən yer | 50 (21 yazıda) | 0 |
| Böyük ehtimal (`!`) | 48 | 23 |

O 50 yerin hamısı əllə oxunub: heç biri əsl qırıq deyildi. Hər səbəb indi `sinaq/qiriq/tarixce.mjs`-də ayrıca yoxlamadır. Torun öz nümunələrindəki 130 pozan və 119 zərərsiz dəyişiklikdə 1.5.1 pozanların 72-ni dəqiq deyir (1.5.0 — 66), zərərsizlərin heç birini (1.5.0 — 1). Nə dəyişdi və necə yoxlandı — [`DEYISIKLIKLER.md`](DEYISIKLIKLER.md).

**Böyük əsl layihədə proqnoz.** Torun görmədiyi 59 keçmiş dəyişiklik (1.5.2): bir dəyişən yer deyiləndə, onunla birlikdə dəyişən 207 yerdən 111-i ilk 100-də, 55-i ilk 10-da idi. Orada bu, ipucudur, sübut sınaqlardır.

**Böyük əsl layihədə yalan xəbər hələ sıfır deyil.** Bir böyük JavaScript layihəsinin 33 qonşu buraxılışında (hamısı öz sınaqlarından keçib) `bax` «dəqiq qırıq» sözünü 1.5.0-da 142, 1.5.1-də 28, 1.5.2-də 12 dəfə deyib. Əsl qırıq yenə tutulur: bilərəkdən dəyişdirilən 51 addan 51-i.

**Hələ yoxlanmayıb:** Go, Java, PHP, Ruby, Rust və başqa dillərin böyük layihəsi (yalnız nümunə fayllar); plugin-in mağazadan quraşdırılması; indiki qarmaq canlı Claude Code sessiyasında (onun göndərdiyi formada girişlərlə yoxlanıb: 100 hal və 249 dəyişikliyin ölçüsü).

## Lisenziya

[MIT](LICENSE): işlətmək, dəyişmək və paylaşmaq sərbəstdir.
