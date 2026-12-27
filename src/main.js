import { db } from "./firebase.js";
import { collection, onSnapshot } from "firebase/firestore";
import {
  renderAppChrome,
  normalizeOrder,
  computeEtaRange,
  formatRupiah,
  escapeHtml,
  getLastOrderId,
  getModeJadwal,
  setModeJadwal,
  PETUGAS_UTAMA,
} from "./data.js";
import { requireRole, auth } from "./auth.js";

renderAppChrome("beranda");
requireRole("user");

const btnHariIni = document.getElementById("mode-hari-ini");
const btnTerjadwal = document.getElementById("mode-terjadwal");
const modeHint = document.getElementById("mode-hint");
const ctaGrooming = document.getElementById("cta-grooming");
const ctaSitting = document.getElementById("cta-sitting");
const ctaVoucher = document.getElementById("cta-voucher");
const activeOrderSlot = document.getElementById("active-order-slot");

let currentMode = getModeJadwal();

function applyModeUI(mode) {
  currentMode = mode;
  setModeJadwal(mode);
  const isToday = mode === "hari-ini";
  btnHariIni.classList.toggle("is-active", isToday);
  btnTerjadwal.classList.toggle("is-active", !isToday);
  modeHint.textContent = isToday
    ? "Rute aktif hari ini • Instant Slot Queue"
    : "Pilih tanggal besok, lusa, atau akhir pekan";

  const q = `mode=${encodeURIComponent(mode)}`;
  ctaGrooming.href = `/pesan.html?layanan=grooming&${q}`;
  ctaSitting.href = `/pesan.html?layanan=sitting&${q}`;
  ctaVoucher.href = `/pesan.html?layanan=grooming&voucher=PAWBARU&${q}`;
}

btnHariIni.addEventListener("click", () => applyModeUI("hari-ini"));
btnTerjadwal.addEventListener("click", () => applyModeUI("terjadwal"));
applyModeUI(currentMode);

function renderEmptyState(totalAktifLain) {
  const extraHint =
    totalAktifLain > 0
      ? `<p class="text-xs text-teal fw-bold" style="margin: 8px 0 0;">Saat ini ada ${totalAktifLain} antrean aktif di rute Bandung — <a href="/antrean.html" style="text-decoration: underline;">lihat daftar antrean</a>.</p>`
      : "";

  activeOrderSlot.className = "card card--dashed";
  activeOrderSlot.innerHTML = `
    <div class="empty-box">
      <div class="empty-icon">🚐</div>
      <span class="pill pill--slate" style="margin-bottom: 8px;">STATUS: BELUM ADA ANTREAN AKTIF</span>
      <h3 style="margin: 4px 0 6px; font-size: 16px; font-weight: 800;">Belum Ada Pesanan Berjalan</h3>
      <p class="text-sm text-muted" style="margin: 0 auto 14px; max-width: 380px;">
        Baru pertama kali menggunakan PawQueue? Pilih layanan Mobile Grooming atau Pet Sitting di atas untuk memulai jadwal perdana anabul Anda.
      </p>
      <a href="/pesan.html?layanan=grooming&mode=${encodeURIComponent(currentMode)}" class="btn btn--orange">
        Mulai Pesan Layanan Pertama →
      </a>
      ${extraHint}
    </div>
  `;
}

function renderActiveOrderCard(order, semuaOrders) {
  const diterima = semuaOrders
    .filter((o) => o.status === "diterima")
    .sort((a, b) => (a.urutan || 999) - (b.urutan || 999));

  if (order.status === "menunggu") {
    activeOrderSlot.className = "card card--orange";
    activeOrderSlot.innerHTML = `
      <div class="stack-sm">
        <div class="flex-between flex-wrap">
          <span class="pill pill--orange"><span class="pulse-dot"></span> MENUNGGU KONFIRMASI ADMIN</span>
          <span class="pill pill--slate">${escapeHtml(order.kodePesanan)}</span>
        </div>
        <div class="flex-row">
          <div class="thumb-square">${order.fotoAnabul ? `<img src="${order.fotoAnabul}" alt="Foto anabul" class="thumb-square" style="border:0">` : "🐾"}</div>
          <div>
            <div class="fw-extra">${escapeHtml(order.namaHewan)} <span class="text-muted" style="font-weight: 500;">(${escapeHtml(order.hewan)})</span></div>
            <div class="text-sm text-muted">${escapeHtml(order.paketNama)} • Kel. ${escapeHtml(order.kelurahan)}</div>
            <div class="text-xs text-teal fw-bold">🔒 Escrow Aktif (${formatRupiah(order.totalBayar)}) • Admin sedang menyusun rute</div>
          </div>
        </div>
        <a href="/antrean.html?id=${encodeURIComponent(order.id)}" class="btn btn--soft-teal btn--full">
          Pantau Status Konfirmasi →
        </a>
      </div>
    `;
    return;
  }

  if (order.status === "diterima") {
    const posisi = diterima.filter((o) => (o.urutan || 999) <= (order.urutan || 999)).length;
    const sisaRumah = Math.max(0, posisi - 1);
    const totalRute = Math.max(diterima.length, posisi);
    const pct = totalRute > 0 ? Math.min(95, Math.max(25, Math.round(((totalRute - sisaRumah) / totalRute) * 100))) : 50;
    const eta = computeEtaRange(order.jendela, posisi);

    activeOrderSlot.className = "card card--orange";
    activeOrderSlot.innerHTML = `
      <div class="stack-sm">
        <div class="flex-between flex-wrap">
          <span class="pill pill--orange-solid"><span class="pulse-dot"></span> ${posisi === 1 ? "GILIRAN ANDA SEKARANG" : "SEDANG MENUJU"}</span>
          <span class="pill pill--slate">Urutan ke-${posisi} • ${escapeHtml(eta)}</span>
        </div>
        <div class="flex-row">
          <div class="thumb-square">${order.fotoAnabul ? `<img src="${order.fotoAnabul}" alt="Foto anabul" class="thumb-square" style="border:0">` : "🐱"}</div>
          <div>
            <div class="fw-extra">${escapeHtml(order.namaHewan)} <span class="text-muted" style="font-weight: 500;">(${escapeHtml(order.hewan)} • ${escapeHtml(order.namaPemilik)})</span></div>
            <div class="text-sm text-muted">${escapeHtml(order.paketNama)} • Kel. ${escapeHtml(order.kelurahan)}</div>
            <div class="text-xs text-teal fw-bold">🚐 ${PETUGAS_UTAMA.van} • ${PETUGAS_UTAMA.nama} (★ ${PETUGAS_UTAMA.rating})</div>
          </div>
        </div>
        <div>
          <div class="flex-between text-xs" style="margin-bottom: 5px;">
            <span class="text-muted fw-bold">Rute Searah Kota Bandung</span>
            <span class="text-orange fw-extra">${sisaRumah === 0 ? "Petugas tiba di rumah Anda!" : `${sisaRumah} Kunjungan Lagi`}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width: ${pct}%;"></div>
          </div>
        </div>
        <a href="/antrean.html?id=${encodeURIComponent(order.id)}" class="btn btn--teal btn--full">
          Lihat Antrean Langsung (Urutan ke-${posisi}) →
        </a>
      </div>
    `;
    return;
  }

  // Selesai
  activeOrderSlot.className = "card card--teal";
  activeOrderSlot.innerHTML = `
    <div class="stack-sm">
      <div class="flex-between flex-wrap">
        <span class="pill pill--emerald">✓ SELESAI DILAYANI</span>
        <span class="pill pill--slate">${escapeHtml(order.kodePesanan)}</span>
      </div>
      <div>
        <div class="fw-extra">${escapeHtml(order.namaHewan)} (${escapeHtml(order.paketNama)})</div>
        <p class="text-xs text-muted" style="margin: 4px 0 0;">Layanan telah tuntas dan laporan petugas tersedia. Dana escrow telah diteruskan otomatis.</p>
      </div>
      <div class="grid-2">
        <a href="/antrean.html?id=${encodeURIComponent(order.id)}" class="btn btn--outline btn--sm">Lihat Laporan Petugas</a>
        <a href="/pesan.html?layanan=${encodeURIComponent(order.layananId)}" class="btn btn--orange btn--sm">Pesan Lagi →</a>
      </div>
    </div>
  `;
}

onSnapshot(
  collection(db, "orders"),
  (snap) => {
    const semua = snap.docs.map((d) => normalizeOrder({ id: d.id, ...d.data() }));
    const aktifSemua = semua.filter((o) => o.status === "menunggu" || o.status === "diterima");

    const dot = document.getElementById("bnav-queue-dot");
    if (dot) dot.hidden = aktifSemua.length === 0;

    const milik = semua
      .filter((o) => o.ownerId === auth.currentUser?.uid)
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    const myOrder =
      milik.find((o) => o.id === getLastOrderId()) ||
      milik.find((o) => o.status !== "selesai");

    if (myOrder) {
      renderActiveOrderCard(myOrder, semua);
    } else {
      renderEmptyState(aktifSemua.length);
    }
  },
  (err) => {
    console.error("Firestore Beranda error:", err);
    renderEmptyState(0);
  }
);
