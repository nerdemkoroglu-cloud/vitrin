//--eBlok_1 Sepet, sipariş talebi ve özel sipariş formu. Talepler doğrudan tezgâhtara gider.

//--eBlok_2 Sepeti tarayıcıda saklar
function sepetOku() {
  try { const s = JSON.parse(localStorage.getItem("vitrin_sepet")); return Array.isArray(s) ? s : []; } catch (hata) { return []; }
}
function sepetYaz(sepet) {
  try { localStorage.setItem("vitrin_sepet", JSON.stringify(sepet)); } catch (hata) {}
  sepetiCiz();
}
function sepeteEkle(id) { adetDegistir(id, 1); }
function adetDegistir(id, fark) {
  const sepet = sepetOku();
  const kalem = sepet.find(k => k.id === id);
  if (kalem) kalem.adet = Math.min(100, kalem.adet + fark);
  else if (fark > 0) sepet.push({ id: id, adet: fark });
  sepetYaz(sepet.filter(k => k.adet > 0));
}

//--eBlok_3 Sepet panelini çizer
function sepetiCiz() {
  const satirlar = sepetOku().map(k => ({ adet: k.adet, urun: URUNLER.find(u => u.id === k.id) })).filter(s => s.urun);
  bul("sepetSayac").textContent = satirlar.reduce((t, s) => t + s.adet, 0);
  const toplam = satirlar.reduce((t, s) => t + (s.urun.fiyat || 0) * s.adet, 0);
  const etiketsiz = satirlar.some(s => s.urun.fiyat === null);
  bul("sepetToplam").textContent = [toplam ? para(toplam) : "", etiketsiz ? "ETİKETSİZLER" : ""].filter(Boolean).join(" + ") || "———";
  if (!satirlar.length) { bul("sepetIcerik").replaceChildren(oge("p", "cart-item-meta", "Sepetiniz boş.")); return; }
  bul("sepetIcerik").replaceChildren(...satirlar.map(s => {
    const satir = oge("div", "cart-item");
    const sol = oge("div");
    sol.appendChild(oge("div", "cart-item-name", s.urun.isim));
    sol.appendChild(oge("div", "cart-item-fiyat", s.urun.fiyat === null ? "ETİKETSİZ" : "Toplam= " + para(s.urun.fiyat * s.adet)));
    const adet = oge("div", "cart-item-qty");
    const azalt = oge("button", "qty-btn", "−"), artir = oge("button", "qty-btn", "+"), kaldir = oge("button", "cart-item-remove", "Kaldır");
    azalt.setAttribute("aria-label", "Azalt"); artir.setAttribute("aria-label", "Artır");
    azalt.onclick = () => adetDegistir(s.urun.id, -1);
    artir.onclick = () => adetDegistir(s.urun.id, 1);
    kaldir.onclick = () => adetDegistir(s.urun.id, -s.adet);
    adet.append(azalt, oge("span", "", s.adet), artir);
    sol.appendChild(adet);
    satir.append(sol, kaldir);
    return satir;
  }));
}
function sepetPaneli(acik) {
  bul("sepetPanel").classList.toggle("open", acik);
  bul("sepetOverlay").classList.toggle("open", acik);
}

//--eBlok_4 Talebi tezgâhtara gönderir, talep numarasını döndürür
async function talepGonder(talep, durum, dugme) {
  dugme.disabled = true;
  durum.style.color = "var(--ink-dim)";
  durum.textContent = "Gönderiliyor...";
  try {
    const sonuc = await (await fetch(TEZGAHTAR, { method: "POST", body: JSON.stringify(talep) })).json();
    if (!sonuc.siparisNo) throw new Error(sonuc.hata || "");
    durum.textContent = "";
    bul("onayNo").textContent = sonuc.siparisNo;
    bul("onayOverlay").classList.add("acik");
    return true;
  } catch (hata) {
    durum.style.color = "var(--amber)";
    durum.textContent = /[ğüşıöçİ. ]/.test(hata.message) && !/fetch|JSON|token/i.test(hata.message) ? hata.message : "Bağlantı kurulamadı, yeniden deneyin.";
    return false;
  } finally {
    dugme.disabled = false;
  }
}
const deger = id => bul(id).value.trim();

//--eBlok_5 Müşterinin resmini küçültüp talebe ekler
async function resmiHazirla(dosya) {
  if (!dosya) return null;
  const resim = await createImageBitmap(dosya);
  const oran = Math.min(1, 1600 / Math.max(resim.width, resim.height));
  const tuval = oge("canvas");
  tuval.width = Math.round(resim.width * oran); tuval.height = Math.round(resim.height * oran);
  const cizim = tuval.getContext("2d");
  cizim.fillStyle = "#fff"; cizim.fillRect(0, 0, tuval.width, tuval.height);
  cizim.drawImage(resim, 0, 0, tuval.width, tuval.height);
  return { tur: "image/jpeg", veri: tuval.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

//--eBlok_6 Sonuç Bloğu: düğmeleri bağlar
bul("sepetButon").onclick = () => sepetPaneli(true);
bul("sepetKapat").onclick = () => sepetPaneli(false);
bul("sepetOverlay").onclick = () => sepetPaneli(false);
document.addEventListener("keydown", e => { if (e.key === "Escape") sepetPaneli(false); });
bul("onayTamam").onclick = () => bul("onayOverlay").classList.remove("acik");

bul("siparisGonder").onclick = async () => {
  const durum = bul("sepetDurum");
  const eksik = !sepetOku().length ? "Sepetiniz boş." : !deger("sepetAd") ? "Ad Soyad alanını doldurun." : !deger("sepetTelefon") && !deger("sepetEposta") ? "Telefon ya da e-posta yazın." : "";
  if (eksik) { durum.style.color = "var(--amber)"; durum.textContent = eksik; return; }
  const tamam = await talepGonder({ tur: "Sepet", adSoyad: deger("sepetAd"), telefon: deger("sepetTelefon"), eposta: deger("sepetEposta"), not: deger("sepetNot"), web: deger("sepetWeb"), sepet: sepetOku() }, durum, bul("siparisGonder"));
  if (!tamam) return;
  ["sepetAd", "sepetTelefon", "sepetEposta", "sepetNot"].forEach(id => bul(id).value = "");
  sepetYaz([]);
  sepetPaneli(false);
};

bul("ozelSiparisForm").addEventListener("submit", async e => {
  e.preventDefault();
  const durum = bul("ozelSiparisDurum");
  if (!deger("ozelTelefon") && !deger("ozelEposta")) { durum.style.color = "var(--amber)"; durum.textContent = "Telefon ya da e-posta yazın."; return; }
  let resim = null;
  try { resim = await resmiHazirla(bul("ozelGorsel").files[0]); }
  catch (hata) { durum.style.color = "var(--amber)"; durum.textContent = "Bu resim açılamadı, JPG ya da PNG deneyin."; return; }
  const tamam = await talepGonder({ tur: "Özel", adSoyad: deger("ozelAd"), telefon: deger("ozelTelefon"), eposta: deger("ozelEposta"), aciklama: deger("ozelAciklama"), web: deger("ozelWeb"), resim: resim }, durum, bul("ozelGonder"));
  if (tamam) bul("ozelSiparisForm").reset();
});
