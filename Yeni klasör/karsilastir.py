"""Her senaryoyu sisteme verir, çıktıyı 'beklenen' ile karşılaştırır.
sistemi_calistir fonksiyonunu ekibin gerçek fonksiyonu/API çağrısıyla değiştir."""
import glob
import json


def sistemi_calistir(veri):
    # TODO: ekibin sistemini burada çağır. Örnek dönüş:
    # return {"olay": "gaz_kacagi", "durum": "dogrulandi", "oncelik": "yuksek"}
    raise NotImplementedError("sistemi_calistir fonksiyonunu doldur")


gecti = kaldi = 0
kritik = []  # gerçek kaçağı "doğrulanmadı" diye eleyen durumlar

for dosya in sorted(glob.glob("[0-9][0-9]_*.json")):
    with open(dosya, encoding="utf-8") as f:
        veri = json.load(f)
    beklenen = veri["beklenen"]
    try:
        cikti = sistemi_calistir(veri)
    except Exception as e:
        print(f"{dosya}: ÇÖKTÜ -> {e}")
        kaldi += 1
        continue
    farklar = {k: (v, cikti.get(k)) for k, v in beklenen.items()
               if k in ("olay", "durum", "oncelik") and cikti.get(k) != v}
    if farklar:
        kaldi += 1
        print(f"{dosya}: KALDI (beklenen, gerçekleşen) -> {farklar}")
    else:
        gecti += 1
        print(f"{dosya}: GEÇTİ")
    if veri.get("gercek_durum") == "gercek_kacak" and cikti.get("durum") == "dogrulanmadi":
        kritik.append(dosya)

print(f"\nToplam: {gecti} geçti, {kaldi} kaldı")
if kritik:
    print("KRİTİK: gerçek kaçak 'doğrulanmadı' diye elendi ->", ", ".join(kritik))
