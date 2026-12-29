# Hesab — torun riyaziyyatı, fizikadan nə götürülüb, nə rədd edilib

Qayda birdir: fikir yalnız əsl pozulmalarda nəticəni yaxşılaşdıranda qalır. Gözəl nəzəriyyə səbəb deyil.

## İşləyən hissə

**1. Saxlanma qanunu (Kirxhof, axının balansı).** Dəyişən yerdən vahid siqnal çıxır. Hər addımda siqnal qonşular arasında çəkiyə görə bölünür, 25 %-i mənbəyə qayıdır, çıxışı olmayan yerdə qalan pay da mənbəyə qayıdır:

- bᵢⱼ = wᵢⱼˢ / max(1, Σⱼ wᵢⱼˢ), s = 1 və ya 0,5
- T = Σᵢ xᵢ Σⱼ bᵢⱼ
- x′ⱼ = 0,75 Σᵢ xᵢ bᵢⱼ + (1 − 0,75 T) x₀ⱼ

Cəm hər addımda 1-dir (320 ölçüdə ən böyük sapma 2,2 × 10⁻¹⁶). Səbəb: siqnal bölünməsə, çox yerə bağlı hissə böyük layihədə hər yeri «təhlükəli» göstərir.

**2. Dayanıqlıq (xaosun əksi).** Eyni şəbəkədə iki müxtəlif başlanğıcın fərqi hər addımda ən çox 0,75 mislinə düşür, 8 addımda ≈ 0,10. Yəni sistem kiçik səhvi böyütmür, söndürür. Yol axtarışında əvvəl bu pozulurdu: zəif əlaqənin gücü bir az dəyişəndə lazımi sınaq siyahıdan düşürdü (101 haldan 3-də). İndi hər yerə ən güclü yol saxlanır (0,0005-dən zəif yol davam etdirilmir).

**3. Simmetriya.** Bərabər siqnala bərabər sıra verilir; nəticə faylların oxunma ardıcıllığından asılı deyil.

**4. Asılı sübut iki dəfə sayılmır.** Üst-üstə düşən yollarda və məlumat faylının hissələrində cəm yox, ən güclüsü götürülür. İstisna: neyronun «faylın gücü» əlaməti faylın hissələrinin siqnalını toplayır, yəni çox hissəli fayl bu əlamətdə üstünlük alır.

**5. Yaddaşın sönməsi.** Git keçmişində yazının təsiri 150 yazıda iki dəfə azalır (radioaktiv parçalanma kimi).

**6. Proqnoz və sübut ayrıdır.** Yuxarıdakıların hamısı yalnız sıra verir. «Düz hal» yalnız bütün sınaqlar həqiqətən işləyib keçəndə yazılır, məzmunun izinə bağlanır; yarımçıq sübut qəbul edilmir.

**7. `p` ehtimal deyil.** `sual --json` cavabındakı `p` sıralama balıdır, kalibrlənmiş ehtimal deyil: onu faiz kimi oxumaq olmaz.
Ölçülüb (bir layihə, qəsdən pozuntular): p 0,03–0,06 olanda (orta 0,05) yer həqiqətən 43 % halda pozuldu, p 0,06–0,12 olanda (orta 0,08) 57 %, p 0,12–0,25 olanda (orta 0,17) 68 %.
Yəni kiçik `p` «demək olar, toxunmur» demək deyil; yalnız sıranı müqayisə edin.

## Sınanıb rədd edilən

Seçim 38 yerdə aparılıb, sonra 51 başqa yerdə bir dəfə baxılıb. Rəqəm: pozulan yer ilk 100-də (git keçmişi olmadan əsas 20 / 51).

| Fikir | Haradan | 38 yerdə | 51 yerdə | Qərar |
|---|---|---|---|---|
| Ansambl: çəkilər 6 dəfə təsadüfi titrədilir, orta götürülür | xaos nəzəriyyəsi, hava proqnozu | 26 (əsas 27) | 20 | fayda yox, 6 dəfə artıq hesab |
| Həssaslıq: titrəyişdə yeri çox dəyişən aşağı düşür | Lyapunov dayanıqlığı | 25 (əsas 27); orta sıra yaxşı | 21; orta sıra pis | təsdiqlənmədi |
| Perkolyasiya: əlaqələr ehtimalla qırılır, 60 təkrar | faza keçidi, kaskad | 27 | 20 | fayda yox |
| İstilik tənliyi, t = 1 və 3 | diffuziya | 27 | 20 | seçimdə fayda vermədi |
| Potensial: siqnal ÷ yerin ümumi bağlılığı | elektrik dövrəsi | 27 | 20 | seçimdə fayda vermədi |
| Omori qanunu: təsir güc qanunu ilə sönür, 3 variant (git keçmişi ilə) | zəlzələ təkrarları | 28–29 (indiki 29); orta sıra pis | ölçülmədi | indiki sönmə yaxşıdır |

Niyə: xaos nəzəriyyəsi başlanğıcdakı kiçik fərqin böyüdüyü sistemi təsvir edir. Bu yayılma isə qurluşuna görə fərqi söndürür, ona görə titrətmək yeni məlumat vermir. Pozulan 51 yerdən 48-nə siqnal onsuz da çatır; çətinlik sıradadır: minlərlə yer arasından düzünü yuxarı qaldırmaq. Sınadığımız düsturlar bunu etmədi. Kömək edən yeni məlumat oldu: layihənin öz keçmişi və sınaqların yazılmış yolu.

Bir böyük layihədə ölçülüb, nümunə azdır: 1–2 yerlik fərq təsadüf ola bilər.

## Mənbələr

- Kloster, Gleich — Heat kernel based community detection: https://arxiv.org/abs/1403.3148
- Wang və b. — Network-Based Analysis of Software Change Propagation: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC3984771/
- Power laws in code repositories: A skeptical approach: https://arxiv.org/pdf/1905.11044
- Hawkes Processes: https://arxiv.org/pdf/1507.02822
