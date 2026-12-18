"""6 Şubat 2023 tekrar oynatımı (replay) + artçı etkisi.
Bağımsız çalışır: python ornek_6_subat_artci.py

UYARI:
- Ana şok ve ikinci büyük deprem GERÇEK olaylardır ama saat/büyüklük/konum YAKLAŞIKTIR,
  AFAD kataloğundan doğrulayıp değiştir.
- 'ornek_artci' etiketli olaylar UYDURMADIR, sadece mantığı göstermek içindir.
  Gerçek artçıları AFAD kataloğundan çekip OLAYLAR listesine koy.
- Tüm puanlar/eşikler ÖRNEKTİR, ekibin modeliyle değiştir.
"""
from datetime import datetime, timedelta, timezone

def t(s):  # "2023-02-06 01:17" -> UTC datetime
    return datetime.strptime(s, "%Y-%m-%d %H:%M").replace(tzinfo=timezone.utc)

OLAYLAR = [  # (zaman_utc, buyukluk, etiket)
    (t("2023-02-06 01:17"), 7.7, "gercek_yaklasik: ana sok (Kahramanmaras/Pazarcik)"),
    (t("2023-02-06 01:30"), 6.2, "ornek_artci"),
    (t("2023-02-06 02:15"), 5.1, "ornek_artci"),
    (t("2023-02-06 04:00"), 4.7, "ornek_artci"),
    (t("2023-02-06 04:20"), 3.4, "ornek_artci"),
    (t("2023-02-06 06:30"), 4.2, "ornek_artci"),
    (t("2023-02-06 09:10"), 5.3, "ornek_artci"),
    (t("2023-02-06 10:24"), 7.6, "gercek_yaklasik: ikinci buyuk deprem (Elbistan)"),
    (t("2023-02-06 12:00"), 4.9, "ornek_artci"),
]

BINA = {"yapim_yili": 1986, "kat": 6, "zemin": "yumusak", "guvenlik_kaydi": "kayit_yok"}

# ---- Puanlama (önceki JSON ile aynı örnek kurallar) ----
def puan_buyukluk(m):
    return 0 if m < 3 else 1 if m < 5 else 2 if m < 6 else 3 if m < 7 else 4

def puan_yil(y):
    return 3 if y < 1975 else 2 if y < 1998 else 1 if y < 2018 else 0

ZEMIN = {"saglam": 0, "orta": 1, "yumusak": 2}
GUVENLIK = {"guclendirilmis": -2, "riskli_degil_raporlu": -1, "kayit_yok": 0, "riskli_raporlu": 2}

# ---- Artçı etkisi (YENİ) ----
ARTCI_PENCERE = timedelta(hours=24)
ARTCI_ESIK_M = 4.0
def puan_artci(olaylar, simdi):
    """Son 24 saatte (kendisi hariç, ana şok dahil) M>=4 kaç deprem oldu?  0 -> 0, 1-4 -> 1, 5+ -> 2"""
    n = sum(1 for z, m, _ in olaylar
            if simdi - ARTCI_PENCERE <= z < simdi and m >= ARTCI_ESIK_M)
    return n, (0 if n == 0 else 1 if n <= 4 else 2)

def seviye(toplam):
    return "dusuk" if toplam < 3 else "orta" if toplam < 6 else "yuksek" if toplam < 9 else "cok_yuksek"

SIRA = ["dusuk", "orta", "yuksek", "cok_yuksek"]

def risk(bina, m, artci_puani):
    toplam = max(0, puan_buyukluk(m) + puan_yil(bina["yapim_yili"])
                 + ZEMIN[bina["zemin"]] + (1 if bina["kat"] >= 5 else 0)
                 + GUVENLIK[bina["guvenlik_kaydi"]] + artci_puani)
    s = seviye(toplam)
    if m < 3:                                   # küçük deprem kapısı
        s = "dusuk"
    elif m < 5 and SIRA.index(s) > SIRA.index("orta"):   # bilgi sınırı
        s = "orta"
    return toplam, s

# ---- Alarm kuralı: artçı spam'ini engelle ----
def alarm_ver(m, yeni_seviye, onceki_seviye):
    """Yeni alarm: seviye yükseldiyse VEYA M>=6.0 ise. Aksi halde mevcut olaya gruplanır."""
    if onceki_seviye is None:
        return yeni_seviye in ("yuksek", "cok_yuksek")
    return SIRA.index(yeni_seviye) > SIRA.index(onceki_seviye) or m >= 6.0

if __name__ == "__main__":
    print(f"Bina: {BINA}\n")
    print(f"{'saat(UTC)':<10}{'M':<5}{'artçı(24s)':<12}{'artçı p.':<9}{'toplam':<8}{'seviye':<12}{'alarm':<8}etiket")
    onceki = None
    for z, m, etiket in OLAYLAR:
        n, pa = puan_artci(OLAYLAR, z)
        toplam, s = risk(BINA, m, pa)
        alarm = alarm_ver(m, s, onceki)
        print(f"{z:%H:%M}     {m:<5}{n:<12}{pa:<9}{toplam:<8}{s:<12}{'ALARM' if alarm else 'grup':<8}{etiket}")
        if alarm or onceki is None:
            onceki = s

    # --- Basit kendi kendine testler ---
    ana, ikinci = OLAYLAR[0][0], OLAYLAR[7][0]
    assert puan_artci(OLAYLAR, ana) == (0, 0), "ana şokta önceki deprem olmamalı"
    assert puan_artci(OLAYLAR, ikinci)[1] == 2, "ikinci depremden önce çok sayıda deprem vardı"
    # Artçı puanı aynı depremde riski ARTIRMALI (diğer her şey sabit)
    assert risk(BINA, 7.6, 2)[0] > risk(BINA, 7.6, 0)[0], "artçı etkisi risk puanını artırmalı"
    # M3.4: bilgi sınırı nedeniyle en fazla 'orta' olmalı (eski bina + artçı olsa bile)
    assert risk(BINA, 3.4, 2)[1] == "orta", "M3-5 arası en fazla 'orta'"
    # M2.5: küçük deprem kapısı, her zaman 'dusuk'
    assert risk(BINA, 2.5, 2)[1] == "dusuk", "M<3 her zaman 'dusuk'"
    # Alarm spam kontrolü: aynı seviyede küçük artçı yeni alarm üretmemeli
    assert alarm_ver(4.9, "orta", "orta") is False, "aynı seviye + küçük artçı = alarm yok"
    assert alarm_ver(6.2, "orta", "orta") is True, "M>=6 her zaman alarm"
    print("\nKendi testleri geçti.")
