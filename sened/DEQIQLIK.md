# Dəqiqlik — necə ölçülür və nə çıxıb

İmtahan layihələri, rəsmi çıxışlar və əsas ölçən skript bu anbarın `exam` budağındadır. Aşağıdakı `kor/`, `kor2/`, `kor3/`, `olcu/` yolları oradandır.

## Necə ölçülür

1. Layihəni toru görməyən ayrı köməkçi yazır: kod, sınaqlar və 25–26 hazır dəyişiklik (uzaqdan pozan, yaxından pozan, zərərsiz).
2. Hər dəyişiklik əsl sınaqla işlədilir: hansı iş düşdü, hansı yer pozuldu. Cavab ayrıca faylda durur.
3. Torun kodu dondurulur (heşi yazılır). Sonra tor bir dəfə işləyir: hər dəyişiklik üçün əvvəlcədən nə deyirdi.
4. Yalnız bundan sonra tutuşdurulur. Nəticə necə çıxıbsa, elə yazılır.

İki an ayrıca ölçülür, hər ikisi kod fayla düşməzdən əvvəldir:
- **PLAN** — yalnız «hansı yeri dəyişirəm» deyilib;
- **YAZI** — yeni mətn hazırdır, yaddaşda sınanır.

Ölçülən şey:
- *düşən iş* — əslində düşən sınaq torun siyahısında idimi;
- *pozulan yer* — əslində pozulan (dəyişməyən) funksiya və ya fayl siyahıda idimi;
- *xəbər* — pozan dəyişiklikdə heç olmasa bir düz işarə vardımı;
- *yalan həyəcan* — zərərsiz dəyişiklikdə «qırılıb» deyibmi. Yalnız «qırılıb» xəbəri sayılır: «dəyə bilər» siyahısı zərərsiz dəyişiklikdə də çıxır (3-cü imtahanda orta 88 yer, sınaqların 49 %-i).

## Kor imtahanlar

| İmtahan | Layihə | Düşən sınaq siyahıda | Pozulan yer siyahıda | Heç olmasa bir düz xəbər | Yalan həyəcan | Dəqiq qırıq | Siyahının uzunluğu |
|---|---|---|---|---|---|---|---|
| 1-ci (plan) | 2 (52 dəyişiklik) | 83 / 83 (100 %) | 48 / 63 (76 %) | 38 / 38 | 0 / 14 | 6 / 38 | 77 yer, sınaqların 50 %-i |
| 1-ci (yazı) | | 82 / 83 (99 %) | 49 / 63 (78 %) | 38 / 38 | | | 77 yer, 50 % |
| 2-ci (plan) | 3 (78) | 123 / 123 (100 %) | 65 / 81 (80 %) | 57 / 57 | 0 / 21 | 2 / 57 | 82 yer, sınaqların 54 %-i |
| 2-ci (yazı) | | 123 / 123 | 67 / 81 (83 %) | 57 / 57 | | | 86 yer, 56 % |
| 3-cü (plan) | 3 (78) | 113 / 113 (100 %) | 74 / 84 (88 %) | 57 / 57 | 1 / 21 | 11 / 57 | 88 yer, sınaqların 44 %-i |
| 3-cü (yazı) | | 113 / 113 | 76 / 84 (90 %) | 57 / 57 | | | 92 yer, 44 % |

- «Dəqiq qırıq» — tor yazı anında «bax, bura qırıldı» deyib (adın, parametrin, sahənin, sütunun itməsi). Qalan pozuntularda yalnız siyahı ilə xəbərdarlıq edir. 3-cü imtahandakı 11 xəbərin 10-u `✖` (dəqiq), 1-i `!` (böyük ehtimal) idi; 11-i də əsl pozulan yeri göstərib (`node olcu/xeber.mjs kor3/servis kor3/kurs kor3/bilet`).
- Üçüncü imtahanda pozulan yerlərin 63 %-i ilk 10-da idi. 
- **Sınaqların yolu yazılmayıbsa** (yalnız koddan) rəqəm başqadır: 2-ci imtahanda uğursuz sınaqların 117 / 123-ü (95 %), 1-ci və 3-cüdə hamısı siyahıda idi, amma siyahı sınaqların 83–92 %-nə uzanır, yəni az qala hamısıdır. 100 % rəqəmləri yol yazılandan sonradır.
- Rəsmi çıxışlar: `kor/rasmi-1.txt`, `kor2/rasmi-1.txt`, `kor3/rasmi-1.txt`.
- Birinci imtahanın ilk çıxışında 58 / 83 yazılmışdı: sayan skript cavab faylında «fayl › ad» şəklində yazılan 25 sınağı tanımırdı. Skriptdə ayırıcı düzəldi, torun kodu dəyişmədi, təkrar sayma 83 / 83 verdi (`kor/rasmi-1-duz.txt`). İmtahan anındakı kodun heşi — `olcu/dondurulmus.txt`.

**Üçüncü imtahandan sonra dəyişən.** Yalan həyəcanın səbəbi TypeScript-də bir yazılışın səhv oxunması idi (`Record<string, number>` qaytaran metod görünmürdü). Oxuyucu düzəldi: TypeScript iki keçidlə oxunur və nəticə tipləri Node-un özü çıxardığı kodla tutuşdurulur (`sinaq/js/ts-tutusdur.mjs`; imtahan layihələri ilə birlikdə 225 fayl, 26 750 istinad, itən 0). Eyni imtahanın təkrarında tapılan yer (74 / 84 və 76 / 84) və uğursuz sınaq (113 / 113) dəyişmədi, sınaq siyahısı 44 %-dən 42 %-ə düşdü, yalan həyəcan 0 / 21 oldu; ilk 10-dakı pay bir az dəyişdi. Bu təkrar kor deyil, ona görə cədvəldə imtahanın öz rəqəmi durur.

## Böyük, əsl layihə

Kiçik layihədəki rəqəmlər böyük layihəyə keçmir. Bir əsl layihənin git keçmişindən, öyrətməyə qatılmayan 16 düzəliş (həmin layihənin başqa düzəlişləri öyrətmədə işlənib; 1243 fayl, orta hesabla 52 575 hüceyrə): sonradan pozulduğu bilinən 51 yer.

| | ilk 10 | ilk 50 | ilk 100 (siyahı) | ilk 200 | siqnal heç çatmır |
|---|---|---|---|---|---|
| dəqiq yer (plan) | 18 % | 27 % | **39 % (20 / 51)** | 49 % | 10 |
| dəqiq yer (yazı) | 18 % | 25 % | 33 % | 39 % | 8 |

Düzgün fayl ilk 20 faylda 65 %, ilk 40 faylda 73 % (yazı anında 82 %). Orada sınaqların izi yazılmamışdı, ona görə «hansı sınaq pozulur» siyahısı böyük layihədə ölçülməyib. Əmr: `node olcu/tok-olc.mjs <qovluq>`.

**Layihəyə uyğunlaşandan sonra (28-Dek).** İki kök düzəldi: siqnal 12 000 hüceyrədən sonra kəsilirdi, indi sabit hədd yoxdur; tor çəkilərini layihənin öz git keçmişindən öyrənir. Hər düzəliş üçün yalnız ondan əvvəlki keçmiş göstərilib. Eyni 51 yer (plan):

| | ilk 10 | ilk 20 | ilk 50 | ilk 100 | ilk 200 | siqnal heç çatmır |
|---|---|---|---|---|---|---|
| uyğunlaşmamış | 18 % | 22 % | 31 % | 39 % (20 / 51) | 47 % | 3 |
| uyğunlaşmış | 24 % | 31 % | 33 % | **41 % (21 / 51)** | **51 % (26 / 51)** | 3 |
| 1.2 (bərabər siqnala bərabər sıra) | 22 % | 29 % | 35 % | **45 % (23 / 51)** | **55 % (28 / 51)** | 3 |

Artım əsasən siyahının başındadır və kiçikdir: 51 yerdə təsadüfün payı təxminən ±7 %-dir, yəni sübut zəifdir. İlk ölçüdə 100-də 45 % çıxmışdı; öyrənmədə hər yazının özündən sonrakı dəyişmə sayı da görünürdü, düzələndən sonra 41 % oldu. 1.2 ilə 1.0-ın fərqi 2 yerdir, təsadüfdən ayırmaq olmur. Bu yerlərə dəfələrlə baxılıb, artıq tam kor sayılmır. Öyrənmənin ayarı bu yerlərə baxmazdan əvvəl, başqa 38 yerdə seçilib. Yalnız bir böyük layihədə ölçülüb; başqa layihədə nə verdiyini tor özü ölçüb deyir (`uygun`). Əmr: `node olcu/uygun-olc.mjs`.

**Orada əsas qoruma sınaqlardır.** Həmin layihədə (təxminən 590 sınaq faylı) pozuntunu göstərən sınaq faylı sıralanmış siyahının ilk 10 %-ində 15 haldan 13-də, ilk 30 %-ində 14-də idi. Bu, sıralamanın ayrıca sınağıdır, `yoxla`-nın öz siyahısı deyil.

Birinci və ikinci imtahanın layihələri sonra öyrətməyə qatılıb; ona görə onların üstündə alınan sonrakı (daha yüksək) rəqəmlər bura yazılmır. Çəkilər üçüncü imtahandan sonra yenidən öyrədilməyib.

## «Bax, bura qırıldı» xəbəri (bütün 10 imtahan layihəsi, indiki kod)

Uzaq yeri pozan 140 dəyişiklikdən 42-sində dəqiq xəbər verir, 41-ində yeri də düzdür. Yaxını (elə həmin funksiyanın öz işini) pozan 50 dəyişiklikdən 1-ində. Zərərsiz 70 dəyişiklikdə səhv xəbər 0. Bu, kor ölçü deyil: kod həmin layihələrə baxıla-baxıla düzəldilib. Əmr — `node olcu/xeber.mjs <layihə>…`.

## «Güclü» sözü nə deməkdir (3-cü imtahan)

«Güclü» yazılan 400 yerdən 37-si həqiqətən pozulmuşdu; yalnız pozan dəyişikliklərdə 283-dən 37-si. Yəni «güclü» — əvvəl bura baxın deməkdir, «pozulacaq» yox.

## Qarmaq (3-cü imtahanın dəyişiklikləri fayl-fayl yazılanda)

57 pozan dəyişiklikdən 22-sini, 21 zərərsizdən 8-ini bir dəfə dayandırdı; orta vaxt 0,47 s. Dəyişiklik bir neçə fayla toxunanda birinci faylın yazısı yarımçıq haldır və qırıq kimi görünür. Canlı Claude Code sessiyasında ölçülməyib.

## Böyük layihədə ölçüsü və vaxtı

Həmin böyük layihə (27-Dek, sınaqsız qoşulma): 1243 fayl, 51 875 hüceyrə, 94 996 açıq və 424 959 gizli sinir (cəmi ≈ 520 min); `qos` 9,4 s, `bax` 2,7 s. Özünü yoxlayıb uyğunlaşması təxminən 30 s çəkir və hər dəfə yox, layihə böyüyəndə təkrarlanır.

Süni layihələr (28-Dek, git keçmişi yoxdur): 3000 fayl — ilk `qos` 9 s, sonra hər əmr ≈ 2 s; 12 000 fayl (108 min hüceyrə, 1,4 mln sinir) — ilk `qos` 32 s, sonra hər əmr 6–8 s.

## Torun öz imtahanı (`imtahan --razi`)

Kodu nüsxədə özü qəsdən pozub öz siyahısı ilə tutuşdurur (27-Dek, indiki kod):
- `numune/` proqramı: 13 pozuntu, sınaqlar 11-ni gördü; uğursuz sınaqların 100 %-i siyahıda idi, siyahı sınaqların 45 %-i;
- `etoml` nümunəsi: 26 pozuntu, 20-si göründü; 98 %, siyahı 3 %.

Fayla yazan və bazaya, şəbəkəyə çıxan yerlər pozulmur. Ona görə belə işi çox olan layihədə imtahan demək olar ki, mümkün deyil: iki nümunə layihədə (`kuryer`, `jurnal`) yerlərin 98 %-i kənarda qalır.

## 1.2 ilə təkrar (28-Dek)

Eyni 10 layihə, 1.0 və 1.2 yan-yana: düşən sınaqlar yol yazılandan sonra hər ikisində 406 / 406, pozulan yerlər (plan) 285 / 312 və 284 / 312. Yəni dəqiqlik eynidir; fərq səhvi qəbul etməməkdədir.

Həll olunan üç səhv, hər biri 1.0-da təkrarlanıb:
- hesab səhv, sınaq isə ötürülmüş (`skip`) idi: 1.0 «hamısı keçdi» yazırdı, 1.2 qəbul etmir (çıxış kodu 3);
- faylın ölçüsü və tarixi eyni qalanda `bax` dəyişikliyi görmürdü;
- zəif birbaşa əlaqə güclü dolayı yolu gizlədirdi: 101 haldan 3-də lazımi sınaq itirdi, indi 0.

Sürət (süni 3000 fayl, bir fayl dəyişib, `bax`): 1.0 — 2,0–2,8 s, 1.2 — 2,0–2,5 s.

## Dürüst qeydlər

- 26 dilin oxunma yoxlaması (726 / 726) kod düzəldilə-düzəldilə aparılıb. Əvvəl görünməyən ikinci dəstdə ilk qaçış 538-dən 460 idi (86 %), düzəlişdən sonra 516 / 516.
- İkinci imtahandan əvvəl bütöv yoxlama skripti onun bir layihəsini bir dəfə işlətmişdi: yalnız cəm rəqəm göründü, ona görə heç nə dəyişdirilmədi.
- Layihələri AI köməkçiləri yazıb. Onlar gizli bağları qəsdən qoyub; əsl layihədə pay başqa ola bilər.
- «Pozulan yer» siyahısı uzundur: orta hesabla 88 yer, pozulanların 63 %-i ilk 10-dadır. Dəqiq hökm sınaqdadır.
