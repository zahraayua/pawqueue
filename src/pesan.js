import { db } from "./firebase.js";
import { collection, addDoc, onSnapshot } from "firebase/firestore";
import {
  renderAppChrome,
  LAYANAN_CATALOG,
  HEWAN_LIST,
  ZONA_KELURAHAN,
  JENDELA_WAKTU,
  METODE_BAYAR,
  BIAYA_PLATFORM,
  VOUCHER_DEFAULT,
  PETUGAS_UTAMA,
  KOTA_OPERASIONAL,
  formatRupiah,
  escapeHtml,
  generateOrderCode,
  getNext5Days,
  compressImageFile,
  showToast,
  saveLastOrderId,
  getModeJadwal,
} from "./data.js";
import { requireRole, auth } from "./auth.js";

renderAppChrome("pesan");
requireRole("user");
const params = new URLSearchParams(window.location.search);
const days = getNext5Days();
const initialMode = params.get("mode") || getModeJadwal();
const initialLayanan = params.get("layanan") === "sitting" ? "sitting" : "grooming";
const initialDateIndex = initialMode === "terjadwal" ? 1 : 0;

const state = {
  step: 1,
  layananId: initialLayanan,
  hewan: "Kucing",
  paketId: initialLayanan === "sitting" ? "Regular Sitting" : "Medicated",
  namaPemilik: "",
  namaHewan: "",
  rasBerat: "",
  alamat: "",
  catatan: "",
  fotoAnabul: "",
  kelurahan: "Sukajadi",
  tanggalIdx: initialDateIndex,
  jendela: "Siang/Sore",
  voucherAktif: true,
  metodeBayar: "QRIS Instant",
};

let activeOrdersCountBySlot = { Pagi: 0, "Siang/Sore": 0, Petang: 0 };

// DOM refs
const stepBadge = document.getElementById("step-badge");
const stepHeading = document.getElementById("step-heading");
const panel1 = document.getElementById("panel-step-1");
const panel2 = document.getElementById("panel-step-2");
const panel3 = document.getElementById("panel-step-3");
const stepNavButtons = document.querySelectorAll("[data-step-nav]");

const tabGrooming = document.getElementById("tab-grooming");
const tabSitting = document.getElementById("tab-sitting");
const layananDiffBanner = document.getElementById("layanan-diff-banner");
const hewanGrid = document.getElementById("hewan-grid");
const paketListTitle = document.getElementById("paket-list-title");
const paketList = document.getElementById("paket-list");
const step1Price = document.getElementById("step1-price");
const step1Summary = document.getElementById("step1-summary");

const inputNama = document.getElementById("input-nama");
const inputNamaHewan = document.getElementById("input-nama-hewan");
const inputRas = document.getElementById("input-ras");
const inputFoto = document.getElementById("input-foto");
const fotoPreviewWrap = document.getElementById("foto-preview-wrap");
const fotoPreviewImg = document.getElementById("foto-preview-img");
const inputAlamat = document.getElementById("input-alamat");
const inputCatatan = document.getElementById("input-catatan");
const kelurahanList = document.getElementById("kelurahan-list");
const dateStrip = document.getElementById("date-strip");
const tanggalSelectedLabel = document.getElementById("tanggal-selected-label");
const slotList = document.getElementById("slot-list");
const step2Error = document.getElementById("step2-error");

const orderSummaryCard = document.getElementById("order-summary-card");
const priceBreakdown = document.getElementById("price-breakdown");
const paymentList = document.getElementById("payment-list");
const btnToggleVoucher = document.getElementById("btn-toggle-voucher");
const voucherStatusText = document.getElementById("voucher-status-text");
const step3Total = document.getElementById("step3-total");
const step3Error = document.getElementById("step3-error");
const btnSubmitOrder = document.getElementById("btn-submit-order");

const confirmModal = document.getElementById("confirm-modal");
const modalOrderMeta = document.getElementById("modal-order-meta");
const modalGoAntrean = document.getElementById("modal-go-antrean");
const modalNewOrder = document.getElementById("modal-new-order");

function getCurrentCatalog() {
  return LAYANAN_CATALOG[state.layananId];
}

function getCurrentPaket() {
  const cat = getCurrentCatalog();
  return cat.paket.find((p) => p.id === state.paketId) || cat.paket[0];
}

function getPriceTotals() {
  const paket = getCurrentPaket();
  const zona = ZONA_KELURAHAN[state.kelurahan] || ZONA_KELURAHAN.Sukajadi;
  const hargaPaket = paket.harga;
  const biayaTransport = zona.transport;
  const biayaPlatform = BIAYA_PLATFORM;
  const diskonVoucher = state.voucherAktif ? VOUCHER_DEFAULT.nominal : 0;
  const totalBayar = Math.max(0, hargaPaket + biayaTransport + biayaPlatform - diskonVoucher);
  return { hargaPaket, biayaTransport, biayaPlatform, diskonVoucher, totalBayar };
}

function setStep(nextStep) {
  state.step = nextStep;
  panel1.classList.toggle("hidden", nextStep !== 1);
  panel2.classList.toggle("hidden", nextStep !== 2);
  panel3.classList.toggle("hidden", nextStep !== 3);

  const headings = {
    1: "Pilih Layanan & Paket",
    2: "Data Anabul & Jadwal Kunjungan",
    3: "Ringkasan & Pembayaran Aman",
  };
  stepBadge.textContent = `LANGKAH ${nextStep} DARI 3`;
  stepHeading.textContent = headings[nextStep];

  stepNavButtons.forEach((btn) => {
    const n = Number(btn.dataset.stepNav);
    btn.classList.remove("is-active", "is-done");
    if (n === nextStep) btn.classList.add("is-active");
    else if (n < nextStep) btn.classList.add("is-done");
  });

  if (nextStep === 3) renderStep3();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderStep1() {
  const cat = getCurrentCatalog();
  const isGrooming = state.layananId === "grooming";

  tabGrooming.className = `seg-btn ${isGrooming ? "is-active-orange" : ""}`;
  tabSitting.className = `seg-btn ${!isGrooming ? "is-active-teal" : ""}`;

  layananDiffBanner.className = `card ${isGrooming ? "card--orange" : "card--teal"}`;
  layananDiffBanner.innerHTML = isGrooming
    ? `<strong>🚐 Mobile Grooming (Van AC):</strong> Petugas datang membawa mobil salon steril untuk memandikan, potong kuku, & treatment kulit/kutu di depan rumah.`
    : `<strong>🏠 Pet Sitting (Jaga di Rumah):</strong> Sitter masuk/datang ke rumah Anda untuk memberi makan, membersihkan litter box/kandang, dan menemani anabul bermain.`;

  // Render Pet Grid
  hewanGrid.innerHTML = HEWAN_LIST.map((h) => {
    const sel = state.hewan === h.id;
    return `
      <button type="button" class="choice-card pet-tile ${sel ? "is-selected" : ""}" data-hewan="${h.id}">
        <span class="check-badge" style="position: absolute; top: 8px; right: 8px;">✓</span>
        <span class="pet-emoji">${h.emoji}</span>
        <strong>${h.label}</strong>
        <small>${h.sub}</small>
      </button>
    `;
  }).join("");

  hewanGrid.querySelectorAll("[data-hewan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.hewan = btn.dataset.hewan;
      renderStep1();
    });
  });

  // Render Paket List
  paketListTitle.textContent = `3. Pilih Paket ${cat.nama}`;
  paketList.innerHTML = cat.paket
    .map((p) => {
      const sel = state.paketId === p.id;
      return `
        <button type="button" class="choice-card ${sel ? "is-selected" : ""}" data-paket="${p.id}">
          <div class="paket-header">
            <div style="min-width: 0;">
              <div class="flex-row flex-wrap" style="gap: 6px; margin-bottom: 4px;">
                <strong style="font-size: 14.5px; color: var(--text);">${escapeHtml(p.nama)}</strong>
                ${p.populer ? `<span class="pill pill--orange-solid">🔥 PALING POPULER</span>` : ""}
              </div>
              <div class="text-xs text-muted">${escapeHtml(p.tagline)}</div>
            </div>
            <div class="paket-price-wrap">
              <div class="paket-price">
                <strong>${formatRupiah(p.harga)}</strong>
                <small>⏱ ${escapeHtml(p.durasi)}</small>
              </div>
              <span class="check-badge">✓</span>
            </div>
          </div>
          <ul class="benefit-list">
            ${p.manfaat.map((m) => `<li>${escapeHtml(m)}</li>`).join("")}
          </ul>
        </button>
      `;
    })
    .join("");

  paketList.querySelectorAll("[data-paket]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.paketId = btn.dataset.paket;
      renderStep1();
    });
  });

  const activePaket = getCurrentPaket();
  step1Price.textContent = formatRupiah(activePaket.harga);
  step1Summary.textContent = `${activePaket.nama} (${activePaket.durasi}) • ${state.hewan}`;
}

function renderStep2() {
  // Kelurahan cards
  kelurahanList.innerHTML = Object.values(ZONA_KELURAHAN)
    .map((z) => {
      const sel = state.kelurahan === z.nama;
      return `
        <button type="button" class="choice-card ${sel ? "is-selected" : ""}" data-kelurahan="${z.nama}">
          <div class="flex-between">
            <div>
              <div class="flex-row flex-wrap" style="gap: 6px;">
                <strong style="font-size: 14px;">Kel. ${z.nama}</strong>
                <span class="pill ${z.rankJarak === 1 ? "pill--orange" : z.rankJarak === 2 ? "pill--teal" : "pill--emerald"}">${z.kategoriJarak}</span>
              </div>
              <div class="text-xs text-muted" style="margin-top: 3px;">${z.urutanLabel} • ${z.jarakKantor}</div>
            </div>
            <div class="paket-price-wrap">
              <div class="paket-price">
                <strong class="text-teal" style="font-size: 13px;">+${formatRupiah(z.transport)}</strong>
                <small>Transport</small>
              </div>
              <span class="check-badge">✓</span>
            </div>
          </div>
        </button>
      `;
    })
    .join("");

  kelurahanList.querySelectorAll("[data-kelurahan]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.kelurahan = btn.dataset.kelurahan;
      renderStep2();
    });
  });

  // Date strip
  const selectedDay = days[state.tanggalIdx] || days[0];
  tanggalSelectedLabel.textContent = selectedDay.fullLabel;
  dateStrip.innerHTML = days
    .map((d, idx) => {
      const sel = idx === state.tanggalIdx;
      return `
        <button type="button" class="date-chip ${sel ? "is-selected" : ""}" data-day-idx="${idx}">
          <span>${d.tag}</span>
          <strong>${d.tanggal}</strong>
          <small>${d.hari}</small>
        </button>
      `;
    })
    .join("");

  dateStrip.querySelectorAll("[data-day-idx]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tanggalIdx = Number(btn.dataset.dayIdx);
      renderStep2();
    });
  });

  // Time window slots with live availability (Fix I2 from P2 & P5, mobile-safe layout)
  slotList.innerHTML = JENDELA_WAKTU.map((slot) => {
    const sel = state.jendela === slot.id;
    const terisi = activeOrdersCountBySlot[slot.id] || 0;
    const sisa = Math.max(1, slot.kapasitas - terisi);
    const pillClass = sisa <= 1 ? "pill--orange" : "pill--emerald";
    return `
      <button type="button" class="choice-card ${sel ? "is-selected" : ""}" data-slot="${slot.id}">
        <div class="flex-between" style="align-items: flex-start;">
          <div class="flex-row" style="align-items: flex-start; min-width: 0; flex: 1;">
            <div class="thumb-square" style="width: 40px; height: 40px; font-size: 19px; background: var(--surface-soft);">${slot.icon}</div>
            <div style="min-width: 0; flex: 1;">
              <div class="flex-row flex-wrap" style="gap: 6px;">
                <strong style="font-size: 14px;">${slot.label}</strong>
                ${slot.rekomendasi ? `<span class="pill pill--orange-solid">REKOMENDASI</span>` : ""}
              </div>
              <div class="flex-row flex-wrap" style="gap: 6px; margin-top: 5px;">
                <span class="text-xs text-muted price-nowrap">⏰ ${slot.jam}</span>
                <span class="pill ${pillClass}">Tersedia • Sisa ${sisa} Slot</span>
              </div>
            </div>
          </div>
          <span class="check-badge" style="margin-top: 2px;">✓</span>
        </div>
      </button>
    `;
  }).join("");

  slotList.querySelectorAll("[data-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.jendela = btn.dataset.slot;
      renderStep2();
    });
  });
}

function renderStep3() {
  const cat = getCurrentCatalog();
  const paket = getCurrentPaket();
  const day = days[state.tanggalIdx] || days[0];
  const slotObj = JENDELA_WAKTU.find((s) => s.id === state.jendela) || JENDELA_WAKTU[1];
  const { hargaPaket, biayaTransport, biayaPlatform, diskonVoucher, totalBayar } = getPriceTotals();

  orderSummaryCard.innerHTML = `
    <div class="flex-between flex-wrap" style="padding-bottom: 10px; border-bottom: 1px solid var(--border-soft);">
      <span class="section-title">📋 Rangkuman Pesanan</span>
      <span class="pill ${cat.accent === "orange" ? "pill--orange" : "pill--teal"}">${cat.icon} ${cat.nama}</span>
    </div>
    <div class="flex-row">
      <div class="thumb-square">
        ${state.fotoAnabul ? `<img src="${state.fotoAnabul}" alt="Anabul" class="thumb-square" style="border:0">` : state.hewan === "Anjing" ? "🐶" : state.hewan === "Kelinci" ? "🐰" : "🐱"}
      </div>
      <div>
        <div class="fw-extra" style="font-size: 15px;">${escapeHtml(state.namaHewan)} <span class="pill pill--slate" style="margin-left: 4px;">${escapeHtml(state.hewan)}</span></div>
        <div class="text-xs text-muted">Pemilik: <strong>${escapeHtml(state.namaPemilik)}</strong>${state.rasBerat ? ` • ${escapeHtml(state.rasBerat)}` : ""}</div>
      </div>
    </div>
    <div class="stack-sm text-sm" style="padding-top: 8px; border-top: 1px solid var(--border-soft);">
      <div><strong>Paket Layanan:</strong> ${escapeHtml(paket.nama)} (${escapeHtml(paket.durasi)})</div>
      <div><strong>Jadwal Kunjungan:</strong> ${escapeHtml(day.fullLabel)} • ${escapeHtml(slotObj.label)} (${escapeHtml(slotObj.jam)})</div>
      <div><strong>Lokasi Kunjungan:</strong> Kel. ${escapeHtml(state.kelurahan)}, ${escapeHtml(state.alamat)} (${KOTA_OPERASIONAL})</div>
      ${state.catatan ? `<div><strong>Catatan Khusus:</strong> ${escapeHtml(state.catatan)}</div>` : ""}
    </div>
  `;

  // Voucher UI (Fix P1)
  if (state.voucherAktif) {
    btnToggleVoucher.className = "btn btn--sm btn--teal";
    btnToggleVoucher.textContent = `✓ Terpasang (-${formatRupiah(VOUCHER_DEFAULT.nominal)})`;
    voucherStatusText.textContent = "Voucher aktif dan sudah otomatis memotong total tagihan di bawah.";
  } else {
    btnToggleVoucher.className = "btn btn--sm btn--outline";
    btnToggleVoucher.textContent = "Pakai Voucher";
    voucherStatusText.textContent = "Klik tombol di samping untuk mengaktifkan potongan Rp 25.000.";
  }

  // Price Breakdown (Fix P3 & A5)
  priceBreakdown.innerHTML = `
    <div class="breakdown-row">
      <span>Biaya Layanan (${escapeHtml(paket.nama)})</span>
      <strong class="price-nowrap">${formatRupiah(hargaPaket)}</strong>
    </div>
    <div class="breakdown-row">
      <span>Transport Petugas Zona Kel. ${escapeHtml(state.kelurahan)}</span>
      <strong class="price-nowrap">${formatRupiah(biayaTransport)}</strong>
    </div>
    <div class="breakdown-row">
      <span>Biaya Platform & Asuransi Anabul</span>
      <strong class="price-nowrap">${formatRupiah(biayaPlatform)}</strong>
    </div>
    ${
      state.voucherAktif
        ? `<div class="breakdown-row breakdown-row--discount">
            <span>🏷️ ${VOUCHER_DEFAULT.label} (${VOUCHER_DEFAULT.kode})</span>
            <strong class="price-nowrap">-${formatRupiah(diskonVoucher)}</strong>
          </div>`
        : ""
    }
    <div class="breakdown-total">
      <div>
        <div class="fw-extra">Total Pembayaran</div>
        <div class="text-xs text-muted">Ditahan di rekening bersama (Escrow)</div>
      </div>
      <div class="total-amount">${formatRupiah(totalBayar)}</div>
    </div>
  `;

  step3Total.textContent = formatRupiah(totalBayar);

  // Payment methods
  paymentList.innerHTML = METODE_BAYAR.map((m) => {
    const sel = state.metodeBayar === m.id;
    return `
      <button type="button" class="choice-card ${sel ? "is-selected" : ""}" data-metode="${m.id}">
        <div class="flex-between">
          <div class="flex-row">
            <div class="thumb-square" style="width: 40px; height: 40px; font-size: 19px; background: var(--surface-soft);">${m.icon}</div>
            <div>
              <div class="flex-row flex-wrap" style="gap: 6px;">
                <strong style="font-size: 14px;">${m.nama}</strong>
                ${m.badge ? `<span class="pill pill--orange-solid">${m.badge}</span>` : ""}
              </div>
              <div class="text-xs text-muted">${m.desc}</div>
            </div>
          </div>
          <span class="check-badge">✓</span>
        </div>
      </button>
    `;
  }).join("");

  paymentList.querySelectorAll("[data-metode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.metodeBayar = btn.dataset.metode;
      renderStep3();
    });
  });
}

function validateStep2() {
  state.namaPemilik = inputNama.value.trim();
  state.namaHewan = inputNamaHewan.value.trim();
  state.rasBerat = inputRas.value.trim();
  state.alamat = inputAlamat.value.trim();
  state.catatan = inputCatatan.value.trim();

  if (!state.namaPemilik) {
    step2Error.textContent = "Mohon isi Nama Pemilik terlebih dahulu.";
    step2Error.classList.remove("hidden");
    inputNama.focus();
    return false;
  }
  if (!state.namaHewan) {
    step2Error.textContent = "Mohon isi Nama Anabul (mis. Mochi) agar petugas mudah mengenali.";
    step2Error.classList.remove("hidden");
    inputNamaHewan.focus();
    return false;
  }
  if (!state.alamat) {
    step2Error.textContent = "Mohon isi Alamat Lengkap kunjungan di Kota Bandung.";
    step2Error.classList.remove("hidden");
    inputAlamat.focus();
    return false;
  }
  step2Error.classList.add("hidden");
  return true;
}

// Event bindings
tabGrooming.addEventListener("click", () => {
  state.layananId = "grooming";
  state.paketId = "Medicated";
  renderStep1();
});

tabSitting.addEventListener("click", () => {
  state.layananId = "sitting";
  state.paketId = "Regular Sitting";
  renderStep1();
});

document.getElementById("btn-to-step-2").addEventListener("click", () => setStep(2));
document.getElementById("btn-back-step-1").addEventListener("click", () => setStep(1));
document.getElementById("btn-to-step-3").addEventListener("click", () => {
  if (validateStep2()) setStep(3);
});
document.getElementById("btn-back-step-2").addEventListener("click", () => setStep(2));

stepNavButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const target = Number(btn.dataset.stepNav);
    if (target === 1) setStep(1);
    else if (target === 2) setStep(2);
    else if (target === 3 && validateStep2()) setStep(3);
  });
});

btnToggleVoucher.addEventListener("click", () => {
  state.voucherAktif = !state.voucherAktif;
  renderStep3();
});

inputFoto.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressImageFile(file, 400, 0.7);
    state.fotoAnabul = dataUrl;
    fotoPreviewImg.src = dataUrl;
    fotoPreviewWrap.classList.remove("hidden");
    showToast("Foto anabul siap", "Foto terkompresi rapi dan akan dilampirkan ke pesanan.");
  } catch (err) {
    console.error(err);
    showToast("Gagal memuat foto", "Coba pilih gambar JPG/PNG lain.", "danger");
  }
});

// Submit Order to Firestore
btnSubmitOrder.addEventListener("click", async () => {
  if (!validateStep2()) {
    setStep(2);
    return;
  }

  step3Error.classList.add("hidden");
  btnSubmitOrder.disabled = true;
  btnSubmitOrder.textContent = "Memproses Escrow...";

  const cat = getCurrentCatalog();
  const paket = getCurrentPaket();
  const zona = ZONA_KELURAHAN[state.kelurahan] || ZONA_KELURAHAN.Sukajadi;
  const day = days[state.tanggalIdx] || days[0];
  const totals = getPriceTotals();
  const kodePesanan = generateOrderCode();

  try {
    const docRef = await addDoc(collection(db, "orders"), {
      // Compatible with original PawQueue schema
      ownerId: auth.currentUser.uid,
      namaPemilik: state.namaPemilik,
      hewan: state.hewan,
      paket: paket.id,
      kelurahan: state.kelurahan,
      jendela: state.jendela,
      rankJarak: zona.rankJarak,
      status: "menunggu",
      urutan: null,
      // Enriched PawQueue v2 fields
      kodePesanan,
      namaHewan: state.namaHewan,
      rasBerat: state.rasBerat,
      layananId: cat.id,
      layananNama: cat.nama,
      paketNama: paket.nama,
      paketDurasi: paket.durasi,
      alamat: state.alamat,
      catatan: state.catatan,
      fotoAnabul: state.fotoAnabul,
      tanggalIso: day.iso,
      tanggalLabel: day.fullLabel,
      hargaPaket: totals.hargaPaket,
      biayaTransport: totals.biayaTransport,
      biayaPlatform: totals.biayaPlatform,
      diskonVoucher: totals.diskonVoucher,
      kodeVoucher: state.voucherAktif ? VOUCHER_DEFAULT.kode : "",
      totalBayar: totals.totalBayar,
      metodeBayar: state.metodeBayar,
      escrowStatus: "ditahan",
      petugasNama: PETUGAS_UTAMA.nama,
      createdAt: Date.now(),
    });

    saveLastOrderId(docRef.id);
    modalOrderMeta.innerHTML = `
      <div class="stack-sm text-sm">
        <div class="flex-between">
          <span class="text-muted">Kode Pesanan</span>
          <strong>${escapeHtml(kodePesanan)}</strong>
        </div>
        <div class="flex-between">
          <span class="text-muted">Anabul & Layanan</span>
          <strong>${escapeHtml(state.namaHewan)} • ${escapeHtml(paket.nama)}</strong>
        </div>
        <div class="flex-between">
          <span class="text-muted">Zona & Slot</span>
          <strong>Kel. ${escapeHtml(state.kelurahan)} • ${escapeHtml(state.jendela)}</strong>
        </div>
        <div class="flex-between">
          <span class="text-muted">Escrow (${escapeHtml(state.metodeBayar)})</span>
          <strong class="text-teal price-nowrap">🔒 ${formatRupiah(totals.totalBayar)} Aman</strong>
        </div>
      </div>
    `;
    modalGoAntrean.href = `/antrean.html?id=${encodeURIComponent(docRef.id)}`;
    confirmModal.hidden = false;
    showToast("Pesanan berhasil dikirim!", `Kode ${kodePesanan} menunggu konfirmasi Admin.`);
  } catch (err) {
    console.error("Gagal mengirim pesanan:", err);
    step3Error.textContent = "Gagal mengirim pesanan ke server. Pastikan koneksi internet aktif lalu coba lagi.";
    step3Error.classList.remove("hidden");
  } finally {
    btnSubmitOrder.disabled = false;
    btnSubmitOrder.textContent = "Ajukan & Bayar →";
  }
});

modalNewOrder.addEventListener("click", () => {
  confirmModal.hidden = true;
  inputNama.value = "";
  inputNamaHewan.value = "";
  inputRas.value = "";
  inputAlamat.value = "";
  inputCatatan.value = "";
  inputFoto.value = "";
  state.fotoAnabul = "";
  fotoPreviewWrap.classList.add("hidden");
  setStep(1);
});

// Listen live slot usage from Firestore (Fix I2)
onSnapshot(
  collection(db, "orders"),
  (snap) => {
    const counts = { Pagi: 0, "Siang/Sore": 0, Petang: 0 };
    let aktifTotal = 0;
    snap.docs.forEach((d) => {
      const data = d.data();
      if (data.status === "menunggu" || data.status === "diterima") {
        aktifTotal++;
        if (counts[data.jendela] !== undefined) counts[data.jendela]++;
      }
    });
    activeOrdersCountBySlot = counts;
    const dot = document.getElementById("bnav-queue-dot");
    if (dot) dot.hidden = aktifTotal === 0;
    renderStep2();
  },
  (err) => {
    console.error("Firestore slot listener error:", err);
  }
);

renderStep1();
renderStep2();
