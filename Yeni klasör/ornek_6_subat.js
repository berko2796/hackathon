// 6 Şubat 2023 örneği (artçısız). Çalıştır: node ornek_6_subat.js
// Büyüklükler YAKLAŞIKTIR, AFAD kataloğundan doğrulayıp güncelle. Binalar uydurmadır.
const { riskHesapla } = require("./risk.js");
const depremler = [
  { ad: "Ana şok (Kahramanmaraş/Pazarcık, yaklaşık)", buyukluk: 7.7 },
  { ad: "İkinci büyük deprem (Elbistan, yaklaşık)", buyukluk: 7.6 },
];
const binalar = [
  { ad: "Bina A (1986, 6 kat, yumuşak zemin, kayıt yok)", yapim_yili: 1986, kat: 6, zemin: "yumusak", guvenlik_kaydi: "kayit_yok" },
  { ad: "Bina B (2022, 3 kat, sağlam zemin)", yapim_yili: 2022, kat: 3, zemin: "saglam", guvenlik_kaydi: "kayit_yok" },
  { ad: "Bina C (1986, 6 kat, ZEMİN GİRİLMEDİ)", yapim_yili: 1986, kat: 6, guvenlik_kaydi: "kayit_yok" },
];
for (const dp of depremler) {
  console.log("\n== " + dp.ad + " M" + dp.buyukluk);
  for (const b of binalar) console.log("- " + b.ad + "\n    " + riskHesapla({ ...b, buyukluk: dp.buyukluk }).mesaj);
}
