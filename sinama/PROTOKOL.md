# Yöntem sınaması: önceden sabitlenen kurallar

Bu dosya, fiyat verisi indirilmeden **önce** yazıldı (31.12.2026). Sonuç görüldükten sonra varsayım değiştirilmez;
değişiklik gerekirse aşağıya tarihli not olarak eklenir ve eski sonuç silinmez.

## Neyi sınıyoruz
Motorun (`value_v2`) kural tabanlı hâlini. Raporlardaki analist kabulleri (ileri kâr tahmini, emsal seçimi) geçmiş için
yeniden kurulamaz; bu yüzden sınanan şey tek tek raporlar değil, **aynı ağırlık ve görüş kuralının mekanik girdilerle çalışmasıdır**.

## Tarihler
Karar günleri: 2021, 2022, 2023, 2024 ve 2025 yıl sonları. Sonuç günü: 12 ay sonrası.
Yalnız karar gününe kadar SEC'e **verilmiş** (filed ≤ karar günü) rakam kullanılır.

## Şirketler
- **Arşiv grubu:** sitede raporu olan ve SEC'e ABD GAAP ile rapor veren şirketler. 2026'da seçildikleri için sonuçları iyimser yanlıdır.
- **Kontrol grubu:** 31.12.2021'deki Dow Jones 30 üyelerinden finans dışı olanlar. Bugünkü başarıya göre seçilmediler.
Asıl hüküm kontrol grubuyla birlikte verilir.

## Girdiler (hepsi analist kabulü, her şirkette aynı)
- İleri F/K ve FD/Satış: şirketin kendi son 12 çeyrek sonu çarpanının alt çeyrek / medyan / üst çeyreği; 3 katı aşan uç atılır, en az 3 gözlem.
- DCF: 10 yıl; başlangıç nakdi = faaliyet nakdi − yatırım − hisse bazlı ödeme; ilk yıl büyüme = son yıllık gelir büyümesi (−%5 ile %25 arası),
  10. yılda %3'e doğrusal iner. İskonto %9,5, uzun vade büyüme %3. Kötümser: büyüme × 0,5 ve %10,5. İyimser: büyüme × 1,3 ve %8,5.
- Senaryo ağırlığı 30/40/30, getiri eşiği %10: motorun varsayılanı.

## Beş yöntem testi ve geçme ölçütü
1. **Geleceğe bakmama:** kullanılan hiçbir rakamın veriliş tarihi karar gününden sonra olamaz.
2. **Hata:** hedefin medyan mutlak hatası, "fiyat hiç değişmez" tahmininden düşük olmalı.
3. **Yön:** isabet oranı, "hepsi yükselir" demekten yüksek olmalı.
4. **Sıralama:** beklenen getiri ile gerçekleşen getiri arasındaki yıl içi sıra korelasyonu ortalaması > 0 ve permütasyon p < 0,05.
5. **Tutarlılık:** iskonto oranı ±1 puan oynayınca görüşlerin en az %80'i aynı kalmalı.

## Rapor başına beş test
1. **Spot:** raporun fiyatı, rapor gününden önceki 5 işlem gününün en düşük–en yüksek bandında (±%1).
2. **Görüş uyumu:** olumlu görüşte hedef fiyatın üstünde, temkinlide en çok %10 üstünde, nötrde ±%25 içinde.
3. **Hedef oynaklığa göre makul:** |ln(hedef/spot)| ≤ 1,28 × yıllık oynaklık.
4. **Dayanıklılık:** fiyat ±%5 oynayınca 2. test hâlâ geçiyor.
5. **Bugüne kadarki yön:** son fiyat, rapordan bu yana hedef yönünde. 20 işlem gününden kısa süre "ölçülemez"; 12 ay dolmadan kesin hüküm değildir.
Eksik veri "kaldı" değil "ölçülemez" sayılır.

## Risk
Son 3 yılın günlük getirileri (temettü dahil): yıllık oynaklık, 1 günlük %95 riske maruz değer ve beklenen kayıp, en büyük düşüş, SPY'ye beta.
12 aylık dağılım: 21 günlük bloklarla 5.000 yeniden örnekleme (tohum 42); ortalama getiri sıfıra çekilir, yani geçmiş yükseliş geleceğe taşınmaz.

## Notlar (31.12.2026, sonuçlar hesaplanmadan önce)
- Çarpan yöntemleri motorun `anchor_from_history` işleviyle kurulur: şirketin son 12 aylık kârı ve satışı × kendi geçmiş çarpanı.
  Geçmişe ait analist tahmini elde olmadığı için ileri kâr kullanılmaz.
- Bütün şirketlerde sektör "genel"; çevrim düzeltmesi yok.
- Gelir büyümesi negatifse kötümser çarpanı 1,3, iyimser 0,5 olur (sıra bozulmasın diye).
- Yatırım harcaması veya hisse bazlı ödeme verisi yoksa DCF kurulmaz; başlangıç nakdi negatifse yine kurulmaz.
- Son 400 günde hiç borç etiketi yoksa şirket borçsuz sayılır; önceden varsa ve son bilançoda yoksa firma değeri yöntemleri atlanır.
- 2025 kararının sonucu 30.12.2026 kapanışıyla ölçülür (31.12 seansı bitmedi).
- WBA (Walgreens) borsadan çıktı, fiyatı bulunamadı; kontrol grubunda "ölçülemeyen" olarak yazılır. Kötü giden bir hissenin eksikliği sonucu iyimser etkiler.

## Düzeltme (31.12.2026, ilk sonuçtan sonra)
- İlk çalıştırmada MCD, SYNA, UCTT ve TER'in bazı pay sayıları SEC dosyasında bin veya milyon biriminde çıktı ve hedefler anlamsızlaştı.
  Kural: pay başına satış 10.000 USD'yi aşıyorsa pay sayısı 1.000 ile çarpılır. Fiyata ve sonuca bakmaz; başka varsayım değişmedi.
- İlk sonuç (kayıt için): arşiv 373 karar, medyan hata %40, yön %51, sıra korelasyonu −0,08; kontrol 113 karar, %27, %46, 0,04.
  Geçen ve kalan testler düzeltmeden sonra da aynı.
- Spot testinin bandına rapor günü ve ondan önceki 5 seans girer.
- 12 aylık risk dağılımında günlük logaritmik getirilerin ortalaması sıfıra çekilir; dağılımın ortası yaklaşık sıfırdır.

# Hesap denetimi (31.12.2026, 8 raporluk deneme)

Her rapora bir veri kartı: `sinama/kart/<HİSSE>_<tarih>.json`. Kart yalnız raporda basılı sayıları, basıldıkları gibi ve sayfasıyla tutar.
Raporda basılı olmayan değer "olculemez" listesine yazılır; tahmin edilmez. Kartta ilk ve son hedef birlikte durur, ikisi ayrı ölçülür.

## Sekiz hesap testi
1. **Kart:** karttaki her sayı PDF'in gösterilen sayfasında aynen geçer.
2. **Hedef:** hedef, raporun kendi formülünden çıkar (sapma en çok %0,5).
3. **DCF:** basılı nakit akışı, iskonto, uç büyüme, net borç ve paydan hisse değeri çıkar (en çok %0,5).
4. **Duyarlılık:** baz hücre baz DCF'ye, bütün hücreler yeniden hesaba uyar (en çok 1 birim veya %1).
5. **Emsal:** basılı medyanlar basılı emsallerin medyanıdır (son basamağın yarısı kadar yuvarlama payı).
6. **SEC:** beş yıllık gelir, kâr ve nakit rakamları rapor gününe kadar SEC'e verilmiş bir değerle tutar (en çok %1 veya son basamağın yarısı).
   Yan yana iki yıl arasında 50 kattan büyük fark birim hatası sayılır.
7. **Yan hesaplar:** metindeki oran ve köprüler (en çok %1 veya son basamağın yarısı).
8. **Görüş:** rapor testindeki görüş–hedef uyumu.

Yayın kuralı: hesap testinden kalan rapor, nedeni raporda açıklanmadıkça yayınlanmaz. Tahmin testleri yayını engellemez.
**Testlerin sınanması:** aynı testler ilk raporun rakamlarıyla da çalışır; elle bulunan hataları yakalamazsa test yetersizdir.

# Karne
Her rapor 1, 3, 6 ve 12 ay sonunda ölçülür (ilk işlem günü): fiyat değişimi, S&P 500 fonuna ve sektör fonuna göre fark, hedef yönü.
Vadesi gelmeyen boş kalır. BIST raporlarında ABD fonlarıyla karşılaştırma yapılmaz. Aynı günün son revizyonu bir kez sayılır.
Aralık testi: 12. ay sonundaki fiyat kötümser ile iyimser değer arasında mı; o güne kadar yalnız ara durum gösterilir.

Not (31.12.2026): Bozma sınamasının ilk turunda (2.109 bozma, %74 yakalama) nakit akışı hatalarının yalnız %43'ü yakalandı.
DCF testine yıl yıl bugünkü değer kontrolü eklendi. Borç satırı SEC ile karşılaştırılmaz (şirket tanımları farklı); yalnız birim hatası aranır.

## 28 eski revizyon için ek kurallar (31.12.2026, sonuçlar hesaplanmadan önce)
- Sekiz test ve sınırları değişmedi. Duyarlılık tablosu artık her boyutta olabilir; baz hücre, tablodaki WACC ve uç büyümeden bulunur.
- Yıllık nakit akışı basılı değilse DCF ve Duyarlılık, hedefin formülü basılı değilse Hedef testi "ölçülemez" yazar; geçmiş sayılmaz.
- Rapor hedefi yuvarladığını yazıyorsa karta adım girilir (5 veya 10 USD). Formül o adıma yuvarlanınca basılı hedefi vermelidir.
- SEC testinde yıllar karttaki ilk mali yıldan başlar. Şirketin farklı tanımladığı satır (net CapEx, kira veya yazılım dahil CapEx) SEC ile karşılaştırılmaz, listeye yazılır.
- Yan hesaplara dört kontrol eklendi: olasılık ağırlıklı hedef (en çok %0,1), her yıl için FCF = CFO − CapEx, her yıl için faaliyet marjı
  (ikisinde de basamak payları toplanır) ve üç senaryonun fiyata farkı.
- SEC farkını raporun kendisi yazıyorsa test "kaldı" görünür ama yayını engellemez.
- Bulunan hata yayımlanmış PDF'te düzeltilmez; önce Ali İzzet KAYA'ya bildirilir.

Sonuç (31.12.2026, 28 kart eklendikten sonra): 36 raporda 288 testin 275'i geçti, 5'i kaldı, 8'i ölçülemedi. Açıklaması raporda yazmayan üç hata:
AMZN ve SBUX nakit tablosundaki yıllık bugünkü değerler, NFLX 2021 serbest nakit akışının tanımı. Hiçbiri hedefi değiştirmiyor; PDF'ler olduğu gibi duruyor.

Ek (31.12.2026, sonuçlar görüldükten sonra): AMZN düzeltilirken basılı iskonto katsayılarının hiç sınanmadığı fark edildi. DCF testine eklendi:
katsayı 1/(1+WACC)^t ile hesaplanıp basılı hanesine yuvarlanır, son hanede en çok bir birim fark kabul edilir. Bu pay ilk denemede SKHY'nin
küsuratla (1,1 birim) kalması üzerine "yuvarlanmış değerler arasında bir birim" diye netleştirildi. 36 raporun 22'sinde katsayı sütunu
okunabildi. AVGO 04.08, BKNG, PEP ve SKHY'de bazı katsayılar son hanede bir birim farklı; bugünkü değerler doğru, düzeltme yapılmadı.
AMZN'de asıl neden katsayının her yıl bir önceki yuvarlanmış katsayıdan türetilmesiydi; AMZN'yi katsayı değil bugünkü değer testi yakaladı.

AMZN, SBUX ve NFLX kartları ikinci revizyona bağlandı. Yeni sonuç: 36 raporda 288 testin 278'i geçti, 2'si kaldı (MELI ve SKHY, raporda açıklamalı), 8'i ölçülemedi.

## Kalan 97 rapor için ek kurallar (31.12.2026, sonuçlar hesaplanmadan önce)
- Bu raporların kartları tablolardan programla çıkarıldı. Hisse değerine köprü (net nakit/borç, pay, g) raporda basılı satırdan elle girildi.
- Sekiz testin sınırları değişmedi. Program bir bölümü okuyamazsa o bölüm "ölçülemez" yazar; geçmiş sayılmaz.
- Basılı WACC yuvarlanmışsa (ör. %9,7) yıllık bugünkü değerlerin tamamını birlikte tutturan tek bir WACC aranır. Bulunan değer basılı WACC'ye
  yuvarlanmalıdır; yuvarlanmıyorsa DCF testi kalır.
- Köprü okunamıyorsa DCF testi yalnız yıllık bugünkü değerleri ve katsayıları ölçer; sonuç satırında bu yazılır.
- Metinde basılı eşitlikler (ör. "12 × 3,5 = 42") yan hesap sayılır (en çok %1 veya son basamağın yarısı).
- 12 aylık hedefi olmayan raporda Hedef ve Görüş testi "ölçülemez" yazar.

### İlk sonuçlar görüldükten sonra eklenen okuma kuralları (31.12.2026)
Bunlar raporu değil, testin raporu yanlış okumasını düzeltir. Hepsi 133 karta aynı biçimde uygulanır.
- Raporda net nakit ayrı basılı değilse köprü "basılı özsermaye − basılı firma değeri" olarak girilir. Bu adımın kendisi sınanmış sayılmaz.
- Terminal değer, raporda basılı olan girdiyle kurulur: terminal nakit akışı, terminal bugünkü değer, terminal payı ya da terminal ROIC.
- Kur ve pay oranı (ör. 1 ADS = 20 pay) ayrı bölen olarak girilir.
- WACC satırı yuvarlanmış basılmışsa duyarlılık satırı, o yuvarlamanın içindeki tek bir WACC ile tutmalıdır.
- Birbirini izleyen iki yıl arasında 50 kattan büyük sıçrama birim hatası sayılır; iki yıl da SEC ile tutuyorsa sıçrama gerçektir.
- Mali yıl değişen şirkette 11 aylık dönem de yıl sayılır (en az 320 gün).
- SEC farkının nedeni SEC dosyasında doğrulandıysa satıra açıklama yazılır; sonuç yine "kaldı" görünür.
- Raporda hedefin yalnız yuvarlanmamış hâli basılıysa Hedef testi yalnız yuvarlamayı sınar; çapaların doğruluğunu göstermez.
