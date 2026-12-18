# Nisyə Dəftəri

Canlı: https://abiyevnurlan.github.io/nisye-defteri/

**Kimə lazımdır:** nisyə (borca) satış edən mağaza, usta və kiçik biznes sahiblərinə.

## Nə edir
- Borc və ödənişi 2 toxunuşla yazır; ödəniş ən köhnə borcdan başlayaraq bağlanır.
- Kimin gecikdiyini və kimin riskli olduğunu göstərir.
- Gələn 4 həftədə nə qədər pul gələcəyini təxmin edir (müştərinin əvvəlki gecikməsinə görə).
- WhatsApp üçün hazır xatırlatma mətni açır. Mesajı özünüz göndərirsiniz.
- Ehtiyat nüsxə: JSON faylı endirmək və geri yükləmək.

## Məlumat
Yalnız brauzerin `localStorage` yaddaşında saxlanır, serverə göndərilmir. Vergi və mühasibat uçotunu əvəz etmir. Proqnoz təxmindir.

## İşə salmaq və test
    python -m http.server 8765
    node --test ledger.test.mjs
