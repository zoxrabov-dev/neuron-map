# Neyron Xəritə — texniki quruluş

Bu sənəd torun kodunu dəyişmək istəyən üçündür: hər hissə nə alır, nə verir. Sadə izah — `../NEURON-MAP.html`, işlətmək — `../README.md`.

Məqsəd: istənilən layihəyə qoşulanda papkaları özü gəzir, proqramın əlaqə şəbəkəsini qurur və kod yazılmazdan əvvəl «bu dəyişiklik nəyi poza bilər?» sualına cavab verir; yazılan kimi qırılan əlaqəni deyir; sonra yalnız dəyən yolları sınayıb nəticədən öyrənir.

Node (24-də yoxlanıb), kənar kitabxana yoxdur. Python faylları üçün — kompüterin Python-u (başqası lazımdırsa, `TOR_PYTHON` mühit dəyişəni; `.tor/ayar.json`-dakı `python` yalnız layihənin öz sınaqlarını işlədəndə götürülür, çünki o fayl yad layihə ilə gələ bilər). Python yoxdursa, ümumi oxuyucu. Heç bir oxuyucu layihənin kodunu İŞLƏTMİR, yalnız oxuyur. Gizli fayl (`.env`, açar, sertifikat, `secrets/`, `sexsi/`, `.runtime/`) açılmır; `.env.example` kimi nümunədən yalnız adlar götürülür.

## Hansı fayl nə edir
| Qat | Kodu |
|---|---|
| 1 Quruluş — papkaları gəzir, xəritəni yazır | `lib/gez.mjs`, `lib/xerite.mjs`, `lib/layihe.mjs` |
| 2 Hüceyrələr — faylları öz dilində oxuyur | `lib/oxu-js.mjs`, `lib/oxu-py.mjs` + `lib/oxu_py.py`, qalan dillər `lib/oxu-umumi.mjs` → `lib/oxu-html.mjs`, `lib/oxu-kod.mjs`, `lib/oxu-rb.mjs`, `lib/oxu-data.mjs`, `lib/oxu-emr.mjs`; ortaq hissə `lib/oxu-leks.mjs`, `lib/ortaq.mjs`; parol süzgəci `lib/oxu-gizlet.mjs` |
| 3 Sinirlər — hüceyrələri bağlayır | `lib/sebeke.mjs` |
| 4 Yollar — sınağın keçdiyi yeri yazır | `lib/yol.mjs`, `lib/yol-js.mjs`, `lib/yol_py.py`, `lib/sinaq.mjs`, `lib/muxbir.mjs`, `lib/sinaq_py.py` |
| 5 Yaddaş — git keçmişi, pozulmalar | `lib/yaddas.mjs`, `lib/yerli.mjs`; hansı yazıda hansı hüceyrə dəyişib — `lib/gecmis.mjs` |
| 6 Qaydalar | `lib/qayda.mjs` |
| 7 Beyin — siqnal və ehtimal | `lib/siqnal.mjs`, `lib/beyin.mjs`, `lib/neyron.mjs`, `lib/ceki.json`; sözlə axtarış `lib/soz.mjs`; layihəyə uyğunlaşma — `lib/uygun-bax.mjs` (hesab), `lib/uygun.mjs` (öyrənmə və özünü yoxlama) |
| Yoxlama — nə qırıldı | `lib/qiriq.mjs`, `lib/adlar.mjs`, `lib/ferq.mjs`, `lib/yazi.mjs`, `lib/oxu-pozuq.mjs` |
| Öz imtahanı | `lib/imtahan.mjs`, `lib/mutant.mjs`, `lib/tehluke.mjs` |
| Əmrlər və cavabın yazısı | `tor.mjs`, `lib/emr-*.mjs`, `lib/cap.mjs`; AI yazanda özü işə düşən hissə `qarmaq/qarmaq.mjs` |

## 1. Oxuyucu
`oxu(yol, metn) → Oxu` — bir fayl, sinxron, xətada atmır (yarımçıq kodu da oxumağa çalışır).

```
Oxu = {
  dil,                       // 'js' | 'py' | 'html' | 'css' | 'sql' | 'json' | 'yaml' | 'md' | 'go' | 'java' | 'cs' | 'php' | …
  h: Hisse[],                // hüceyrələr; h[0] həmişə faylın özü (nov 'fayl'; faylın üst səviyyə kodu ona aiddir)
  r: Istinad[],              // istinadlar
  i: [yerliAd, menbe, xariciAd, setir][],   // idxal; xariciAd: 'default' | '*' | ad; yerliAd '*' — hamısı açılır (from x import *)
  x: [xariciAd, hisse | -1, menbe | null, menbedekiAd | null][],  // ixrac; başqa fayldan ötürmə: hisse -1, menbe dolu; xariciAd '*' — hamısı
  kor: [setir, sebeb][]      // koddan oxunmayan dinamik yer: obj[ad](), eval, dəyişən adlı import, getattr…
}
Hisse = { ad, nov, a, b, ata, p?, q?, hes, say }
  ad   — sadə ad ('createOrder'); metod üçün yalnız metodun adı; adsız funksiya qeydiyyatla verilibsə: "test: sifariş yaradılır", "get /orders", "on:saved"
  nov  — 'fayl' | 'fn' | 'sinif' | 'metod' | 'deyer' (üst səviyyə sabit / obyekt) | 'cagri' (qeydiyyatla verilən funksiya: test, ünvan, hadisə, əmr) |
         'tip' (TypeScript tipi) | 'cedvel' (SQL) | 'element' (HTML id/name) | 'qayda' (CSS seçici) | 'acar' (JSON / YAML / .env adı) | 'bolme' (sənəd başlığı)
  a, b — birinci və sonuncu sətir (1-dən)
  ata  — onu saxlayan hissənin nömrəsi (h içində); h[0]-ın atası -1
  p    — parametrlər: ['a', 'b=', '...c', '{x,y}'] (susmaya görəsi olan '=' ilə, qalan '...' ilə, obyekt açılışı mötərizə ilə)
  q    — qaytarılan obyektin açarları (return { a, b }) — bilinirsə
  hes  — gövdənin şərhsiz, boşluqsuz sözlərindən 8 işarəlik heş (şərh dəyişəndə dəyişmir)
  say  — gövdədəki söz (token) sayı
  mense? — yalnız 'deyer' üçün: dəyərin mənşəyi ('new Store', 'createStore()')
  qeyd?  — hissədən dərhal əvvəlki (və ya docstring) şərhin ilk 200 işarəsi; h[0] üçün faylın başlıq şərhi
Alıcı (elave-də, 'm' və 'u' / 'y' üçün) — nöqtədən əvvəl nə durur:
  'cart' sadə ad (parametr, idxal, qlobal) · 'this' / 'self' / 'cls' / 'super' · 'new Store' — yerli dəyişən new Store()-dan (Python-da Store(...)) yaranıb, adı yox, mənşəyi yazılır ·
  'calcCart()' — yerli dəyişən calcCart(...) nəticəsidir (await də) · '.query()' — hansısa obyektin query() metodunun nəticəsi · 'orders[]' — orders-in elementi (dövrə dəyişəni) · '.items' — zəncirin son adı (a.b.items.push → '.items') · '^3' — ortaq hal: 3-cü hissənin dəyişəni (qapanan funksiyaların bölüşdüyü ad) · '' — bilinmir
Istinad = [hisse, nov, ad, setir, elave]
  'c'  f(…)            elave: arqument sayı (… varsa -1)
  'm'  o.f(…)          elave: [alıcının sadə adı və ya '' , arqument sayı]
  'o'  sadə adın oxunması (çağırış deyil; yerli dəyişən və parametr YAZILMIR)
  'u'  .ad, ['ad'], { ad } = … oxunan sahə      elave: alıcının sadə adı və ya ''
  'y'  .ad = …, { ad: … } yazılan sahə          elave: alıcı; obyekt üçün onun nə olduğu: 'order' (dəyişən), 'return', 'emit(' (çağırışa verilir), '.items' (iç obyekt), ''
  'q'  qoşma: f('ad', X) və { ad: X } — ad mətndir, X funksiya / metod; elave: [X, alıcı | null, rol ('on(' | 'açar')]
  's'  mətn sabiti (2–120 işarə); şablonda dəyişən yer '*' ilə: `/api/${id}` → '/api/*'; elave: HTML / CSS-də 'class' | 'id' | atributun adı; kodda — mətnin rolu: 'emit(' (çağırışın arqumenti), '==' (tutuşdurulur, case, in [...]), 'status:' (sahəyə yazılır), '[' (siyahı); bilinmirsə ''. Ayırıcı işarə ‹;› şəklində yazılır (bir tərəf onunla yapışdırır, o biri tərəf onunla ayırır)
       Xüsusi rollar: 're' — axtarış qəlibi (regex; 3000 işarəyədək), şəbəkə onun içindəki adları açır · 'yol' — iç-içə açar { sale: { returned } } → 'sale.returned' ('sale:returned' ilə tutuşdurulur) · 'yer' — şablondakı doldurma yeri: $ad, {ad}, {{ad}}, %(ad)s · 'baş' — ünvanın sabit başı ('/api/' + ad) · 'ad[]' — kodda yığılan üzv adı: o['on' + növ]
       Hissə-hissə yığılan ad bir addır: 'budget.' + hal → 'budget.*', '/api/orders/' + id + '/items' → '/api/orders/*/items'
       Şəbəkənin özünün verdiyi rollar (oxuyucu yazmır): 'mətn' — uzun yazının içindəki ünvan · 'əmr sətri' — «--fayla» kimi açar, əmr adı · 'iş adı' — mətnlə seçilən iş (data-action="next" ↔ { next() })
  'w'  dəyərin axını: { at: vaxt(x) }, o.at = vaxt(x), const at = vaxt(x) … { at } — ad: sahə; elave: [çağırılan, alıcı | null]. Formatı dəyişən iş sahənin oxucularına bununla bağlanır
  'k'  adlı arqument (Python): f(zay=1) — f(**sahələr) alırsa, şəbəkə bunu yazılan sahə sayır; elave: çağırılanın adı
  'e'  varis / dekorator / tip kimi istinad (extends, implements, class A(B), @app.route)
```
Qaydalar:
- İstinad onu ehtiva edən ən kiçik hissəyə yazılır. Eyni hissədə eyni [nov, ad, elave] təkrarı bir dəfə (birinci sətirlə).
- Dilin öz açar sözləri və qlobalları (console, Math, print, len…) yazılmır. Metod adı `push`, `map`, `get` kimi ümumi olsa da YAZILIR (süzgəc şəbəkədədir).
- ≥ 25 sözlük iç funksiya və metod ayrıca hissədir; kiçik iç funksiya atasına qatılır. Adlı iç funksiya ölçüsündən asılı olmayaraq ayrıca hissədir.
- Çağırışın birinci arqumenti mətndirsə və arqumentlərdən biri funksiyadırsa: ayrıca 'cagri' hissəsi: ad = `<metod və ya funksiya adı> <mətn>`. (test('x', fn) → 'test x'; app.get('/a', fn) → 'get /a'; on('saved', fn) → 'on saved'.)
- TypeScript iki keçidlə oxunur (`lib/oxu-js.mjs`): birinci keçid tiplərin yerini tapıb örtür, ikinci keçid tipsiz sözləri adi JavaScript kimi oxuyur; tiplərdəki adlar, sahələr və mətnlər sonda əlavə olunur. Yoxlaması — `node sinaq/js/ts-tutusdur.mjs <fayl | qovluq>`: Node-un özünün tipini çıxardığı kodla tutuşdurur.
- Python: `def test_x` — 'fn', dekoratorun mətni ilə ünvan: `@app.get('/x')` → əlavə 'cagri' yaranmır, amma 's' istinadı '/x' və 'e' istinadı 'get' o funksiyaya yazılır.

## 2. Şəbəkə (lib/sebeke.mjs)
`qur(oxular: Map<yol, Oxu>, { fayllar, alias, paketler, tarixce, yollar, ceki, oyrenilen }) → S`
```
S = {
  N: Map(açar → hüceyrə)     // açar: 'yol' (fayl) | 'yol#ad' | 'yol#Sinif.metod' | təkrarlanırsa 'yol#ad~2' | '@metn:ad' (ortaq ad düyünü) | 'iş:fayl:ad'
                             // hüceyrədə Hisse-nin sahələri, üstəlik: k, f (fayl), i (nömrəsi; 0 — faylın özü), sinaq, sened, data, giris
  G: Map(a → Map(b → { w, wb, n: [[nov, güc, səbəb]] }))   // a dəyişəndə b-yə keçir; wb — a-nın özü dəyişəndə (sinif → metod da daxil), w — siqnal a-dan yalnız keçəndə
  E: tərsi (b → a-lar) · F: Map(fayl → { o: Oxu, keys, us }) · adla: Map(ad → açarlar) · deqiq: dəqiq bağlı istinadlar · kor: koddan görünməyən yerlər · isler: Map(iş → keçdiyi hüceyrələr)
}
```
Açıq sinirlər: `cagirir`, `oxuyur`, `metod`, `varis`, `idxal`, `ata` / `ustden` (hissə ↔ onu saxlayan).
Gizli sinirlər: `metn` (hadisə, açar, id, üslub adı), `sahe` (biri yazır, biri oxuyur), `cedvel` (baza), `unvan` (ünvan ↔ ünvanı emal edən), `fayl` (fayl adı), `hal` (ortaq dəyişən), `cüt` (yaz ↔ oxu), `forma` (eyni şeyin yazılışı), `ortaq` (nüsxəsi yox, özü verilən obyekt), `axin` (dəyəri quran iş → onu oxuyan), `evez` (törəyən sinif metodu əvəz edir), `sutun` (bazanın sütunu → sahə), `sira` (idxalın sırası → yüklənəndə qeydiyyatdan keçən).
İki hissədən yığılan ünvan ('/api/' + al('az-qalan')) da bir ünvan sayılır. Regex-in, açar yolunun, çoxsözlü üslubun və siyahıdakı adın içi hüceyrələr toplanandan sonra açılır.
Bir ad iki cür yazıla bilər: `created_at` ↔ `createdAt`, `X-Total-Count` ↔ `x-total-count`, `--az-qalan` ↔ `args.az_qalan`, `data-order-id` ↔ `dataset.orderId`. Adı kodda yığılan iş (`getattr(self, 'do_' + ad)`) uyğun gələn işlərin hamısına bağlanır (40-dan çox deyilsə).
`qur(…, { yungul: true })` — sinir qurulmur, yalnız adlar və hüceyrələr: «nə qırılır» sualına kifayətdir (qarmaq yazıdan əvvəl bunu işlədir).
Tərs və zəif sinirlər: `verir` (arqument verir), `qosur`, `qurur` (qurucu iş nəyi qoşur). Təcrübədən: `birlikde` (git), `yol` (işin izi), `öyrənilib`, `sened`.
Qayda: ad nə qədər nadirdirsə, sinir o qədər güclüdür; 40-dan çox yerdə olan ad sinir çəkmir; dilin və brauzerin öz sahələri (`length`, `className` …) sinir çəkmir; data (açar, üslub, şablon) özü dəyişəndə siqnal verir, başqasından gələni demək olar ki, ötürmür.

## 3. Siqnal (lib/siqnal.mjs)
`yig(S)` → yığcam qraf · `kenar(S, Q, bas, cek)` → dəyişən yerlər · `gezis(Q, bas, { a, it, sf })` → { P } · `enGuc(Q, bas)` → { tek, der, ata, sin, sira } · `ucYol(Q, R)` → i ⇒ güc · `yolu(S, Q, R, i)` → izah zənciri
Üç ölçü: *gəziş* (siqnal sinirlər arasında bölünür, hər addımda dörddə biri mənbəyə qayıdır), *tək* (ən güclü bir yol; izah bununla), *ortaq yol* (yolların bir-birindən asılılığı bilinmir, ona görə cəm yox, ən güclüsü götürülür). Riyaziyyatı və sınanıb rədd edilən fikirlər — `sened/HESAB.md`.

## 4. Beyin (lib/beyin.mjs, neyron.mjs, ceki.json)
`hedefTap(S, sual)` → { bas: [[açar, güc]], ad } · `proqnoz(S, bas, { hedd, tox })` → { yerler, sinaqlar, girisler, deyenIs, bas, kor }
Qərar neyronu: əlamətlər (`ELAMET`) → çəki ilə cəm → ehtimal. Beş neyron: `sinaq`, `sinaqYol` (işin izi varsa), `yer`, `yerYol`, `yerData`. Əlamətlər nisbidir (neçənci yerdədir, ən güclüdən neçə dəfə zəifdir) — kiçik və böyük layihədə eyni mənanı verir. Əlaməti dəyişən kod `ceki.json`-u da təzələməlidir (öyrədən skript imtahan layihələri ilə birlikdə ayrıca saxlanır, paketdə yoxdur); layihənin köhnə uzunluqlu neyronu işlədilmir.
`deyen(S, bas)` — *dəyən işlər*: iş dəyişən yerdən keçmirsə, onu poza bilməz. İzdə görünməyən yer (sabit, açar, üslub, sinif başlığı, bəzəkçi, gec açılan fayl) onu işlədən yerlərin işləri ilə götürülür. İzi olan iş dəyişən yerdən keçmirsə, proqnoz siyahısından da çıxır (izi bilinməyən yer yoxdursa).

## 5. Qırıq (lib/qiriq.mjs, qayda.mjs)
`qiriqlar(K, Y, fayllar)`, `qaydaPozuldu(Q, K, Y, fayllar)` → [{ agir, nov, ad, metn, kim: ['yer:sətir'] }]; agir: 3 — dəqiq qırılıb, 2 — çox ehtimal, 1 — bax. Köhnə halda da olan qırıq yazılmır.
`kohneAdla(K, Y, fayllar)` (lib/adlar.mjs) — adı dəyişən şey köhnə adla harada qalıb. Yazının köhnə və yeni istinadları sıra ilə tutuşdurulur: eyni yerdə duran iki ad → ad dəyişib. Sonra köhnə adı saxlayan, bu yazıda dəyişməyən yerlər tapılır (bütöv ad, `anbar.*` qəlibi, mətnin içi, sütun, sahə). Yeni ad layihədə əvvəldən vardısa, bu, ad dəyişməsi deyil — susur.
`yazilmazdan(P, { fayl: yeni mətn | null })` (lib/yazi.mjs) — fayla düşməmiş yazını yaddaşda sınayır.

## 6. Yol yazan (lib/yol.mjs, yol-js.mjs, yol_py.py)
Hər işin (sınaq, əmr) keçdiyi hüceyrələr: `{ is, fayl, kecdi, ms, h: [yol, sətir, ad][] }`. Node-da V8 örtməsi, Python-da `sys.monitoring` (köhnə Python-da `sys.setprofile`). Mətn kimi yüklənən skript (`vm.runInContext`) layihənin hansı faylı ilə eynidirsə, o fayl sayılır. Layihənin sınaqları burada işləyir — yalnız `yaz`, `yoxla`, `imtahan` əmrində.

## 7. Layihədə saxlanan (.tor/)
`ayar.json` (oxunma: istisna papkalar, python) · `XERITE.md` · `2-huceyre/oxu.json` (oxu keşi) · `3-sinir/dayaq.json` (son düz hal) · `4-yol/yollar.json` · `5-yaddas/{tarixce, oyrenilen, neyron}.json`, `neticeler.jsonl` · `6-qayda/qaydalar.json` · `7-beyin/{heqiqet, imtahan}.json`
`5-yaddas/yerli` — layihənin bu kompüterdə qoşulduğunu göstərən nişan (`lib/yerli.mjs`; açarı `~/.tor/acar`, başqa yer üçün `TOR_EV`). Nişan yoxdursa, qarmaq susur, `qos` isə gələn oxunu və qarmaq yaddaşını işlətmir. Qaydaların mətni oxunanda bir sətrə salınır və «layihənin qeydi» kimi göstərilir.
Kodun özü saxlanmır: ad, sətir, heş, mətn sabitləri və funksiyanın üstündəki şərhin əvvəli. Kodda açıq yazılan açar və parol nişana çevrilir (`lib/oxu-gizlet.mjs`); işin (sınağın) adı və xəta mətni də eyni funksiyadan keçir ki, hüceyrənin adı ilə tutuşsun. Yalnız `6-qayda/qaydalar.json` və `ayar.json` əllə dəyişdirilir; qalanı yenidən qurulur.
