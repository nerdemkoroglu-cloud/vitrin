//--eBlok_1 Ürünleri gösterir. Önce eldeki listeyi hemen açar, sonra tezgâhtardan yenisini alır.

//--eBlok_2 Değişkenler
  let URUNLER = [];
  let KATEGORILER = [];
  let seciliKategori = "Tümü";
  const bul = id => document.getElementById(id);

//--eBlok_3 Küçük yardımcılar
function oge(etiket, sinif, metin) {
  const o = document.createElement(etiket);
  if (sinif) o.className = sinif;
  if (metin !== undefined) o.textContent = metin;
  return o;
}
const para = tutar => Number(tutar).toLocaleString("tr-TR") + " ₺";
const fiyatYaz = urun => urun.fiyat === null ? "İletişime geçiniz" : para(urun.fiyat);
const dugmeYaz = urun => !urun.stokta ? "Stokta yok" : urun.fiyat === null ? "Bize yazın" : "Sepete ekle";
function dugmeyeBas(urun) {
  if (urun.fiyat !== null) { sepeteEkle(urun.id); return; }
  if (!bul("ozelAciklama").value.trim()) bul("ozelAciklama").value = urun.isim + " (" + urun.id + ") hakkında: ";
  bul("ozel-siparis").scrollIntoView();
  bul("ozelAd").focus({ preventScroll: true });
}
const modelAdresi = urun => urun.hariciModel || (urun.dosyaAdi ? "modeller/" + encodeURIComponent(urun.dosyaAdi) + ".glb" : "");
const suruceResmi = (id, en) => "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w" + en;

//--eBlok_4 Dönen modeli açan parça yalnız gerektiğinde indirilir
function gostericiyiHazirla() {
  if (document.querySelector("script[data-gosterici]")) return;
  const s = oge("script");
  s.type = "module"; s.src = MODEL_GOSTERICI; s.dataset.gosterici = "1";
  document.head.appendChild(s);
}
function modelOlustur(adres, ad) {
  gostericiyiHazirla();
  const m = oge("model-viewer");
  const ayar = { src: adres, alt: ad, "camera-controls": "", "auto-rotate": "", ar: "", "touch-action": "pan-y", "shadow-intensity": "0.8", "environment-image": "neutral" };
  Object.keys(ayar).forEach(k => m.setAttribute(k, ayar[k]));
  return m;
}

//--eBlok_5 Ürün kartı: hafif kapak resmi durur, model basınca açılır
function kartOlustur(urun) {
  const kart = oge("div", "product-card");
  const medya = oge("div", "card-media");
  const resimYeri = oge("button", "kart-resim");
  resimYeri.type = "button";
  resimYeri.setAttribute("aria-label", urun.isim + " ürününü aç");
  const adresler = [];
  if (urun.dosyaAdi) adresler.push("kapak/" + encodeURIComponent(urun.dosyaAdi) + ".webp");
  if (urun.resimler.length) adresler.push(suruceResmi(urun.resimler[0], 600));
  const resim = oge("img");
  resim.alt = urun.isim; resim.loading = "lazy"; resim.referrerPolicy = "no-referrer";
  resim.onerror = () => {
    if (adresler.length) resim.src = adresler.shift();
    else resimYeri.textContent = "Görsel yakında eklenecek";
  };
  resimYeri.appendChild(resim);
  resim.src = adresler.shift() || "";
  if (!resim.getAttribute("src")) resim.onerror();
  medya.appendChild(resimYeri);
  if (modelAdresi(urun)) medya.appendChild(oge("span", "rozet-3b", "3B"));
  if (!urun.stokta) medya.appendChild(oge("div", "stok-etiket", "Stokta yok"));

  const govde = oge("div", "product-card-body");
  govde.appendChild(oge("div", "product-name", urun.isim));
  govde.appendChild(oge("div", "product-meta", urun.olcu + " · " + urun.malzeme));
  if (urun.atif) govde.appendChild(oge("div", "product-atif", urun.atif));
  const satir = oge("div", "product-row");
  satir.appendChild(oge("span", urun.fiyat === null ? "fiyatsiz" : "product-price", fiyatYaz(urun)));
  const ekle = oge("button", "btn-add", dugmeYaz(urun));
  ekle.disabled = !urun.stokta;
  ekle.addEventListener("click", e => { e.stopPropagation(); dugmeyeBas(urun); });
  satir.appendChild(ekle);
  govde.appendChild(satir);
  kart.append(medya, govde);
  kart.addEventListener("click", () => urunuAc(urun));
  return kart;
}

//--eBlok_6 Seçilen ürünü yukarıda büyük gösterir
function urunuAc(urun) {
  const liste = [];
  if (modelAdresi(urun)) liste.push({ tur: "model" });
  urun.resimler.forEach(id => liste.push({ tur: "resim", id: id }));
  const goster = bul("heroViewer");
  goster.replaceChildren();
  const ana = oge("div", "hero-medya-ana");
  goster.appendChild(ana);
  const koy = parca => {
    if (!parca) { ana.replaceChildren(oge("div", "medya-placeholder", "Görsel yakında eklenecek")); return; }
    if (parca.tur === "model") {
      const m = modelOlustur(modelAdresi(urun), urun.isim);
      m.addEventListener("error", () => koy(liste.find(p => p.tur === "resim")), { once: true });
      ana.replaceChildren(m);
    } else {
      const r = oge("img");
      r.alt = urun.isim; r.referrerPolicy = "no-referrer"; r.src = suruceResmi(parca.id, 1000);
      ana.replaceChildren(r);
    }
  };
  koy(liste[0]);
  if (liste.length > 1) {
    const serit = oge("div", "hero-thumb-serit");
    liste.forEach((parca, sira) => {
      const dugme = oge("button", "hero-thumb" + (sira === 0 ? " aktif" : ""));
      dugme.type = "button";
      dugme.setAttribute("aria-label", parca.tur === "model" ? "3B model" : "Fotoğraf " + sira);
      if (parca.tur === "model") dugme.appendChild(oge("span", "hero-thumb-3d", "3B"));
      else { const k = oge("img"); k.alt = ""; k.referrerPolicy = "no-referrer"; k.src = suruceResmi(parca.id, 200); dugme.appendChild(k); }
      dugme.addEventListener("click", () => {
        koy(parca);
        serit.querySelectorAll(".hero-thumb").forEach(d => d.classList.toggle("aktif", d === dugme));
      });
      serit.appendChild(dugme);
    });
    goster.appendChild(serit);
  }
  bul("heroId").textContent = urun.id;
  bul("heroBaslik").textContent = urun.isim;
  bul("heroAciklama").textContent = urun.aciklama;
  bul("heroFiyat").textContent = fiyatYaz(urun);
  bul("heroFiyat").className = urun.fiyat === null ? "fiyatsiz" : "spec-price";
  bul("heroOlcu").textContent = urun.olcu;
  bul("heroMalzeme").textContent = urun.malzeme;
  bul("heroSure").textContent = urun.uretimSuresi;
  bul("heroAtif").textContent = urun.atif;
  bul("heroAtif").style.display = urun.atif ? "block" : "none";
  const ekle = bul("heroSepetEkle");
  ekle.textContent = dugmeYaz(urun);
  ekle.disabled = !urun.stokta;
  ekle.onclick = () => dugmeyeBas(urun);
  bul("hero").style.display = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

//--eBlok_7 Katalog ve kategori düğmeleri
function kataloguCiz() {
  const filtre = bul("kategoriFiltre");
  filtre.replaceChildren(...["Tümü"].concat(KATEGORILER).map(ad => {
    const d = oge("button", "filtre-btn" + (ad === seciliKategori ? " aktif" : ""), ad);
    d.type = "button";
    d.addEventListener("click", () => { seciliKategori = ad; kataloguCiz(); });
    return d;
  }));
  const gorunen = URUNLER.filter(u => seciliKategori === "Tümü" || u.kategori === seciliKategori);
  bul("urunIzgara").replaceChildren(...gorunen.map(kartOlustur));
}

//--eBlok_8 Listeyi yükler
let sonListe = "";
function listeyiKullan(veri) {
  if (!veri || !Array.isArray(veri.urunler) || !veri.urunler.length) return false;
  const metin = JSON.stringify(veri);
  if (metin === sonListe) return true;
  sonListe = metin;
  URUNLER = veri.urunler;
  KATEGORILER = veri.kategoriler;
  bul("surumBilgisi").textContent = [veri.surum.surum, veri.surum.tarih, veri.surum.saat].filter(Boolean).join(" · ");
  kataloguCiz();
  sepetiCiz();
  return true;
}
async function listeyiYukle() {
  let acildi = false;
  try { acildi = listeyiKullan(JSON.parse(localStorage.getItem("vitrin_liste"))); } catch (hata) {}
  if (!acildi) {
    try { acildi = listeyiKullan(await (await fetch("urunler.json")).json()); } catch (hata) {}
  }
  for (let deneme = 0; deneme < 3; deneme++) {
    try {
      const veri = await (await fetch(TEZGAHTAR)).json();
      if (listeyiKullan(veri)) { try { localStorage.setItem("vitrin_liste", JSON.stringify(veri)); } catch (hata) {} return; }
    } catch (hata) {}
    await new Promise(r => setTimeout(r, 1500));
  }
  if (!acildi) bul("urunIzgara").textContent = "Ürünler şu an gelmedi, sayfayı biraz sonra yenileyin.";
}

//--eBlok_9 Sonuç Bloğu: sayfa açılınca çalışır
bul("iletisimMail").href = "mailto:" + ILETISIM_EPOSTA;
bul("iletisimMail").textContent = ILETISIM_EPOSTA;
document.addEventListener("DOMContentLoaded", listeyiYukle);
