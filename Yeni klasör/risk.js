/* Bina risk puanlama (artçı özelliği YOK).
   Tarayıcıda: <script src="risk.js"></script>  ->  riskHesapla({...})
   Node'da:    const { riskHesapla } = require("./risk.js");
   Puanlar ve eşikler ÖRNEKTİR, ekibin modeline göre değiştir.

   Girdi alanları: buyukluk (zorunlu), yapim_yili, zemin, kat, guvenlik_kaydi
   ZEMİN GİRİLMEDİYSE: tek sonuç yerine, zeminin en iyi ve en kötü durumuna göre bir RİSK ARALIĞI döner. */
(function (kok) {
  "use strict";

  const SEVIYELER = ["dusuk", "orta", "yuksek", "cok_yuksek"];
  const ETIKET = { dusuk: "Düşük risk", orta: "Orta risk", yuksek: "Yüksek risk", cok_yuksek: "Çok yüksek risk" };
  const GUVEN_ETIKET = { yuksek: "yüksek", orta: "orta", dusuk: "düşük" };
  const ZEMIN = { saglam: 0, orta: 1, yumusak: 2 };
  const KAYIT = { guclendirilmis: -2, riskli_degil_raporlu: -1, kayit_yok: 0, riskli_raporlu: 2 };
  const BILINMIYOR = { yapim_yili: 2, kat: 1 }; // ihtiyatlı varsayım (zemin için YOK: aralık hesaplanır)
  const UYARI_METNI = "Bu bir risk tahminidir, mühendislik değerlendirmesinin yerini tutmaz.";

  const puanBuyukluk = (m) => (m < 3 ? 0 : m < 5 ? 1 : m < 6 ? 2 : m < 7 ? 3 : 4);
  const puanYil = (y) => (y < 1975 ? 3 : y < 1998 ? 2 : y < 2018 ? 1 : 0);
  const var_ = (nesne, anahtar) => Object.prototype.hasOwnProperty.call(nesne, anahtar);

  function sayiyaCevir(x, virgulKabul) {
    if (typeof x === "number" && Number.isFinite(x)) return x;
    if (typeof x === "string") {
      const s = virgulKabul ? x.trim().replace(",", ".") : x.trim();
      if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
    }
    return null;
  }

  function seviyeUygula(toplam, m) {
    let i = toplam < 3 ? 0 : toplam < 6 ? 1 : toplam < 9 ? 2 : 3;
    let kapi = null;
    if (m < 3) { i = 0; kapi = "uyari_yok_kapisi"; }           // küçük deprem kapısı
    else if (m < 5 && i > 1) { i = 1; kapi = "bilgi_siniri"; }  // M3-5 arası en fazla 'orta'
    return { seviye: SEVIYELER[i], kapi };
  }

  function zeminNormallestir(z) {
    if (typeof z !== "string") return null;
    const s = z.trim().toLowerCase().replace(/ş/g, "s").replace(/ğ/g, "g");
    return var_(ZEMIN, s) ? s : null;
  }

  function riskHesapla(g) {
    g = g || {};
    const m = sayiyaCevir(g.buyukluk, true);
    if (m === null || m < 0 || m > 10) {
      return { gecerli: false, hata: "buyukluk_gecersiz", mesaj: "Deprem büyüklüğü 0 ile 10 arasında bir sayı olmalı." };
    }
    const uyarilar = [];
    let bilinen = 0;
    const bos = (x) => x === undefined || x === null || x === "";

    // Yapım yılı
    const y = sayiyaCevir(g.yapim_yili, false);
    let pY;
    if (y !== null && Number.isInteger(y) && y >= 1900 && y <= 2026) { pY = puanYil(y); bilinen++; }
    else { pY = BILINMIYOR.yapim_yili; uyarilar.push(bos(g.yapim_yili) ? "yapim_yili_yok" : "yapim_yili_gecersiz"); }

    // Kat sayısı
    const k = sayiyaCevir(g.kat, false);
    let pK;
    if (k !== null && Number.isInteger(k) && k >= 1 && k <= 199) { pK = k >= 5 ? 1 : 0; bilinen++; }
    else { pK = BILINMIYOR.kat; uyarilar.push(bos(g.kat) ? "kat_yok" : "kat_gecersiz"); }

    // Bina güvenlik kaydı
    let kayitAdi = bos(g.guvenlik_kaydi) ? "kayit_yok" : g.guvenlik_kaydi;
    if (!var_(KAYIT, kayitAdi)) { uyarilar.push("guvenlik_kaydi_gecersiz"); kayitAdi = "kayit_yok"; }
    else if (kayitAdi === "kayit_yok") uyarilar.push("guvenlik_kaydi_yok");
    else bilinen++;
    const pG = KAYIT[kayitAdi];

    const pB = puanBuyukluk(m);
    const taban = pB + pY + pK + pG;
    const zemin = zeminNormallestir(g.zemin);
    const sonuc = { gecerli: true, uyari_metni: UYARI_METNI };

    if (zemin !== null) {
      // --- Zemin GİRİLDİ: tek sonuç ---
      bilinen++;
      const toplam = Math.max(0, taban + ZEMIN[zemin]);
      const { seviye, kapi } = seviyeUygula(toplam, m);
      sonuc.zemin_durumu = "girildi";
      sonuc.puan_detay = { buyukluk: pB, yapim_yili: pY, zemin: ZEMIN[zemin], kat: pK, guvenlik_kaydi: pG };
      sonuc.toplam_puan = toplam;
      sonuc.risk_seviyesi = seviye;
      if (kapi) sonuc.uygulanan_kapi = kapi;
      sonuc.guven = bilinen === 4 ? "yuksek" : bilinen === 3 ? "orta" : "dusuk";
      sonuc.uyarilar = uyarilar;
      sonuc.mesaj = ETIKET[seviye] + ". Güven: " + GUVEN_ETIKET[sonuc.guven] + ". " + UYARI_METNI;
    } else {
      // --- Zemin GİRİLMEDİ: en iyi / en kötü zemine göre ARALIK ---
      uyarilar.push("zemin_girilmedi");
      const enIyi = Math.max(0, taban + ZEMIN.saglam);
      const enKotu = Math.max(0, taban + ZEMIN.yumusak);
      const a = seviyeUygula(enIyi, m), b = seviyeUygula(enKotu, m);
      sonuc.zemin_durumu = "girilmedi";
      sonuc.puan_detay = { buyukluk: pB, yapim_yili: pY, kat: pK, guvenlik_kaydi: pG };
      sonuc.puan_araligi = [enIyi, enKotu];
      sonuc.seviye_araligi = [a.seviye, b.seviye];
      sonuc.risk_seviyesi_en_kotu = b.seviye;
      const kapi = a.kapi || b.kapi;
      if (kapi) sonuc.uygulanan_kapi = kapi;
      sonuc.guven = bilinen === 4 ? "yuksek" : bilinen === 3 ? "orta" : "dusuk";
      sonuc.uyarilar = uyarilar;
      const aralikMetni = a.seviye === b.seviye
        ? ETIKET[a.seviye] + " (zemin bilgisi girilmedi; sonuç zemine göre değişmiyor)"
        : ETIKET[a.seviye] + " ile " + ETIKET[b.seviye] + " arası (zemin bilgisi girilmedi)";
      sonuc.mesaj = aralikMetni + ". Güven: " + GUVEN_ETIKET[sonuc.guven] + ". " + UYARI_METNI;
    }
    return sonuc;
  }

  const disari = { riskHesapla, ETIKET };
  if (typeof module !== "undefined" && module.exports) module.exports = disari;
  else Object.assign(kok, disari);
})(typeof window !== "undefined" ? window : this);
