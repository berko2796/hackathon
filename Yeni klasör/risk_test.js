// Çalıştır:  node risk_test.js
const { riskHesapla } = require("./risk.js");
const d = require("./bina_risk_puanlama.json");
const esit = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let gecti = 0, kaldi = 0;
function kontrol(ad, ok, detay) { if (ok) gecti++; else { kaldi++; console.log("KALDI:", ad, detay || ""); } }

for (const v of d.test_vakalari) {
  const s = riskHesapla(v.girdi), b = v.beklenen;
  const alanlar = b.zemin_durumu === "girilmedi"
    ? { zemin_durumu: 1, puan_detay: 1, puan_araligi: 1, seviye_araligi: 1, risk_seviyesi_en_kotu: 1, guven: 1, uygulanan_kapi: 1 }
    : { zemin_durumu: 1, puan_detay: 1, toplam_puan: 1, risk_seviyesi: 1, guven: 1, uygulanan_kapi: 1 };
  for (const a of Object.keys(alanlar)) kontrol(v.id + "." + a, esit(s[a], b[a]), `beklenen ${JSON.stringify(b[a])} gelen ${JSON.stringify(s[a])}`);
  kontrol(v.id + ".uyarilar", esit([...s.uyarilar].sort(), [...b.uyarilar].sort()), `${s.uyarilar} / ${b.uyarilar}`);
}

// Monotonluk: yıl büyüdükçe puan artmamalı
const mon = d.monotonluk_testi;
const puanlar = mon.yillar.map((y) => riskHesapla({ ...mon.sabit, yapim_yili: y }).toplam_puan);
kontrol("monotonluk", esit(puanlar, mon.beklenen_puanlar), puanlar);

// Dayanıklılık: bozuk girdiler çökmemeli, NaN üretmemeli, 'tahmin' uyarısı olmalı
const bozuk = [undefined, null, {}, { buyukluk: 6.5 }, { buyukluk: "6,5", zemin: "Yumuşak", yapim_yili: "1986", kat: "6" },
  { buyukluk: 6.5, zemin: "kaya", yapim_yili: {}, kat: [], guvenlik_kaydi: "bilinmeyen" }, { buyukluk: "abc" }, { buyukluk: 11 }, { buyukluk: -1 }];
for (const g of bozuk) {
  let s; try { s = riskHesapla(g); } catch (e) { kontrol("coker " + JSON.stringify(g), false, e.message); continue; }
  const nanVar = JSON.stringify(s).includes("null") && s.gecerli && JSON.stringify(s.puan_araligi || s.toplam_puan).includes("null");
  kontrol("nan " + JSON.stringify(g), !nanVar && (s.gecerli === false || (typeof s.mesaj === "string" && s.mesaj.includes("tahmin"))));
}
const ornek = riskHesapla({ buyukluk: "6,5", zemin: "Yumuşak", yapim_yili: "1986", kat: "6" });
kontrol("form metni (virgül/büyük harf/Türkçe karakter)", ornek.zemin_durumu === "girildi" && ornek.toplam_puan === 8, JSON.stringify(ornek));

// Yasak ifade kontrolü: mesajda kesin güvenlik iddiası olmamalı
for (const g of [{ buyukluk: 6.5, yapim_yili: 2022, zemin: "saglam", kat: 2, guvenlik_kaydi: "guclendirilmis" }, { buyukluk: 2, zemin: "saglam" }, { buyukluk: 7 }]) {
  const m = riskHesapla(g).mesaj.toLowerCase();
  kontrol("yasak ifade", !/dayanıklı|güvenli bina|hasar almaz|sorun yok/.test(m), m);
}
console.log(`\nGeçti: ${gecti}, Kaldı: ${kaldi}`);
process.exit(kaldi ? 1 : 0);
