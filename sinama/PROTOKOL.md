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
