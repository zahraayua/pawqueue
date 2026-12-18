import { db } from "./firebase.js";
import { collection, onSnapshot } from "firebase/firestore";
import {
  renderAppChrome,
  normalizeOrder,
  computeEtaRange,
  formatRupiah,
  escapeHtml,
  showToast,
  getLastOrderId,
  saveLastOrderId,
  PETUGAS_UTAMA,
  ZONA_KELURAHAN,
  KOMISI_RATE,
} from "./data.js";

renderAppChrome("antrean");

const pilih = document.getElementById("pilih-pesanan");
const container = document.getElementById("queue-content");
const emergencyModal = document.getElementById("emergency-modal");
const closeEmergency = document.getElementById("close-emergency");

closeEmergency.addEventListener("click", () => {
  emergencyModal.hidden = true;
});

const urlParams = new URLSearchParams(window.location.search);
const urlId = urlParams.get("id") || "";
const demoMode = urlParams.get("demo") || "";
let semua = [];
let selectedId = urlId || getLastOrderId() || "";
let alarmAktif = true;
let lastKnownPos = null;
let lastKnownStatus = null;

function openEmergencyModal() {
  emergencyModal.hidden = false;
}

function renderEmptyNoOrder() {
  container.innerHTML = `
    <section class="card card--dashed empty-box">
      <div class="empty-icon">🎟️</div>
      <span class="pill pill--slate" style="margin-bottom: 8px;">BELUM ADA PESANAN DIPILIH</span>
      <h2 style="margin: 4px 0 6px; font-size: 17px; font-weight: 800;">Belum Ada Antrean Aktif</h2>
      <p class="text-sm text-muted" style="margin: 0 auto 14px; max-width: 380px;">
        Buat pesanan layanan terlebih dahulu, atau pilih salah satu pesanan yang tersedia pada dropdown di atas.
      </p>
      <div class="flex-row" style="justify-content: center; flex-wrap: wrap;">
        <a href="/pesan.html" class="btn btn--orange">Pesan Layanan Sekarang →</a>
        <a href="/admin.html" class="btn btn--soft-teal">Buka Admin (Isi Demo)</a>
      </div>
    </section>
  `;
}

function renderPetugasCard(order, stopAktif) {
  const statusPetugas =
    order.status === "selesai"
      ? "Layanan Anda telah selesai • Petugas melanjutkan rute ke kantor"
      : order.status === "menunggu"
        ? "Siap bertugas setelah Admin mengonfirmasi & mengurutkan rute"
        : stopAktif && stopAktif.id === order.id
          ? `Sedang menuju & melayani rumah Anda di Kel. ${order.kelurahan}`
          : stopAktif
            ? `Sedang melayani ${stopAktif.namaHewan} (${stopAktif.namaPemilik}) di Kel. ${stopAktif.kelurahan}`
            : "Sedang bersiap menuju rute kunjungan berikutnya";

  const waText = encodeURIComponent(
    `Halo Kak ${PETUGAS_UTAMA.nama} (PawQueue), saya ${order.namaPemilik} pemilik ${order.namaHewan} (${order.kodePesanan}) di Kel. ${order.kelurahan}.`
  );

  return `
    <section class="card stack-sm">
      <div class="flex-between flex-wrap" style="padding-bottom: 8px; border-bottom: 1px solid var(--border-soft);">
        <span class="text-xs fw-extra text-muted" style="letter-spacing: 0.04em;">PETUGAS LAPANGAN</span>
        <span class="pill pill--teal">✓ Terverifikasi & Tersertifikasi</span>
      </div>
      <div class="flex-row">
        <div class="avatar-circle">BP</div>
        <div style="flex: 1; min-width: 0;">
          <div class="flex-between">
            <strong style="font-size: 15px;">${PETUGAS_UTAMA.nama}</strong>
            <span class="pill pill--orange">★ ${PETUGAS_UTAMA.rating}</span>
          </div>
          <div class="text-xs text-muted">${PETUGAS_UTAMA.gelar} • ${PETUGAS_UTAMA.kunjungan} kunjungan • ${PETUGAS_UTAMA.van}</div>
          <div class="text-xs text-orange fw-bold" style="margin-top: 4px;">• ${escapeHtml(statusPetugas)}</div>
        </div>
      </div>
      <div class="grid-2">
        <a href="https://wa.me/${PETUGAS_UTAMA.wa}?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn btn--teal btn--sm">
          💬 Hubungi (WA)
        </a>
        <button type="button" id="btn-emergency" class="btn btn--danger-outline btn--sm">
          📞 Panggilan Darurat
        </button>
      </div>
    </section>
  `;
}

function renderOrderDetailAndTips(order) {
  const escrowBadge =
    order.status === "selesai"
      ? `<span class="pill pill--emerald">CAIR OTOMATIS</span>`
      : `<span class="pill pill--teal">AMAN (DITAHAN)</span>`;

  return `
    <!-- Detail Layanan & Status Escrow -->
    <section class="card stack-sm">
      <div class="flex-between flex-wrap">
        <h2 class="section-title">🐾 Detail Pesanan & Escrow</h2>
        <span class="pill pill--slate">${escapeHtml(order.kodePesanan)}</span>
      </div>
      <div class="flex-between flex-wrap">
        <div class="flex-row">
          <div class="thumb-square">${order.fotoAnabul ? `<img src="${order.fotoAnabul}" alt="Anabul" class="thumb-square" style="border:0">` : order.hewan === "Anjing" ? "🐶" : order.hewan === "Kelinci" ? "🐰" : "🐱"}</div>
          <div>
            <div class="fw-extra text-sm">${escapeHtml(order.namaHewan)} <span class="text-muted" style="font-weight: 500;">(${escapeHtml(order.hewan)} • ${escapeHtml(order.namaPemilik)})</span></div>
            <div class="text-xs text-muted">${escapeHtml(order.layananNama)} — ${escapeHtml(order.paketNama)} (${escapeHtml(order.paketDurasi)})</div>
            <div class="text-xs text-muted">📍 Kel. ${escapeHtml(order.kelurahan)}, ${escapeHtml(order.alamat)}</div>
          </div>
        </div>
        <strong class="price-nowrap text-orange" style="font-size: 16px;">${formatRupiah(order.totalBayar)}</strong>
      </div>
      <div class="flex-between flex-wrap" style="padding-top: 10px; border-top: 1px solid var(--border-soft);">
        <span class="text-xs fw-bold text-teal">🛡️ Rekening Bersama (Escrow) • ${escapeHtml(order.metodeBayar)}</span>
        ${escrowBadge}
      </div>
    </section>

    <!-- Edukasi Singkat Kenapa Tanpa Live Maps -->
    <section class="card card--teal" style="padding: 14px;">
      <div class="fw-extra text-sm text-teal">🧭 Kenapa Tanpa Live Maps?</div>
      <p class="text-xs" style="margin: 4px 0 0; color: var(--text-2);">
        Petugas bergerak <strong>satu arah dari kelurahan terjauh (Sarijadi) menuju kantor (Sukajadi)</strong>. Anda cukup memantau angka urutan yang otomatis turun setiap petugas menekan <em>"Selesai Dilayani"</em> — ringan, hemat kuota, dan akurat tanpa peta liar.
      </p>
    </section>

    <!-- Tips Kesiapan Anabul -->
    <section class="card card--amber" style="padding: 14px;">
      <div class="fw-extra text-sm" style="color: #92400e;">💡 Tips Kesiapan Anabul</div>
      <p class="text-xs" style="margin: 4px 0 0; color: #78350f;">
        Pastikan anabul sudah makan ringan minimal 30 menit sebelumnya, tetap berada di dalam rumah saat giliran tinggal 1 rumah lagi, dan siapkan handuk kering favoritnya agar nyaman saat bertemu petugas.
      </p>
    </section>
  `;
}

function render() {
  if (!selectedId) {
    renderEmptyNoOrder();
    return;
  }

  const saya = semua.find((o) => o.id === selectedId);
  if (!saya) {
    renderEmptyNoOrder();
    return;
  }

  const diterima = semua
    .filter((o) => o.status === "diterima")
    .sort((a, b) => (a.urutan || 999) - (b.urutan || 999));
  const selesaiList = semua
    .filter((o) => o.status === "selesai")
    .sort((a, b) => (a.urutan || 999) - (b.urutan || 999));

  const stopAktif = diterima[0] || null;

  // Detect live queue shift for Toast notification (Slide 11)
  if (saya.status === "diterima") {
    const posSekarang = diterima.filter((o) => (o.urutan || 999) <= (saya.urutan || 999)).length;
    if (lastKnownPos !== null && posSekarang < lastKnownPos) {
      if (posSekarang === 1) {
        showToast("🎉 Giliran Anda Sekarang!", `${PETUGAS_UTAMA.nama} sedang menuju rumah Anda di Kel. ${saya.kelurahan}!`, "orange");
      } else {
        showToast(`🔔 Antrean Naik: Urutan ke-${posSekarang}!`, `Sisa ${posSekarang - 1} rumah lagi sebelum giliran Anda.`, "orange");
      }
    }
    lastKnownPos = posSekarang;
  } else if (saya.status === "selesai" && lastKnownStatus && lastKnownStatus !== "selesai") {
    showToast("✅ Layanan Selesai & Dana Cair", "Foto & catatan perawatan dari petugas sudah tersedia.", "teal");
    lastKnownPos = 0;
  } else {
    lastKnownPos = null;
  }
  lastKnownStatus = saya.status;

  // ========== STATE 1: MENUNGGU KONFIRMASI ADMIN ==========
  if (saya.status === "menunggu") {
    container.innerHTML = `
      <section class="card card--orange stack-sm" style="text-align: center;">
        <div class="flex-between flex-wrap">
          <span class="pill pill--orange"><span class="pulse-dot"></span> MENUNGGU KONFIRMASI ADMIN</span>
          <span class="pill pill--slate">${escapeHtml(saya.kodePesanan)}</span>
        </div>
        <div class="empty-icon" style="margin-top: 8px;">⏳</div>
        <div class="text-xs fw-extra text-orange" style="letter-spacing: 0.06em;">STATUS PESANAN ANDA</div>
        <div class="hero-queue-number" style="font-size: 28px;">Sedang Diverifikasi</div>
        <p class="text-sm text-muted" style="margin: 0 auto; max-width: 420px;">
          Dana sebesar <strong class="price-nowrap">${formatRupiah(saya.totalBayar)}</strong> sudah aman di <strong>Rekening Bersama (Escrow)</strong>. Begitu Admin ACC & mengurutkan rute searah, angka <strong>Urutan ke-N</strong> akan langsung muncul otomatis di sini.
        </p>
        <div class="flex-row" style="justify-content: center; margin-top: 6px;">
          <a href="/admin.html" class="btn btn--soft-teal btn--sm">Buka Halaman Admin untuk ACC (Demo) →</a>
        </div>
      </section>
      ${renderPetugasCard(saya, stopAktif)}
      ${renderOrderDetailAndTips(saya)}
    `;
    document.getElementById("btn-emergency")?.addEventListener("click", openEmergencyModal);
    return;
  }

  // ========== STATE 2: SELESAI DILAYANI (SLIDE 11 & 12) ==========
  if (saya.status === "selesai") {
    const upahPetugas = Math.round(saya.hargaPaket * (1 - KOMISI_RATE));
    const komisiApp = saya.hargaPaket - upahPetugas;

    container.innerHTML = `
      <section class="card card--teal stack-sm" style="text-align: center;">
        <div class="flex-between flex-wrap">
          <span class="pill pill--emerald">✓ SELESAI DILAYANI</span>
          <span class="pill pill--slate">${escapeHtml(saya.kodePesanan)}</span>
        </div>
        <div class="empty-icon" style="background: var(--emerald-light); border-color: var(--teal-border); margin-top: 6px;">🎉</div>
        <div class="hero-queue-number hero-queue-number--teal" style="font-size: 30px;">Perawatan Tuntas!</div>
        <p class="text-sm" style="margin: 0; color: var(--text-2);">
          Terima kasih, <strong>${escapeHtml(saya.namaPemilik)}</strong>! Layanan untuk <strong>${escapeHtml(saya.namaHewan)}</strong> telah diselesaikan oleh <strong>${PETUGAS_UTAMA.nama}</strong>.
        </p>
      </section>

      <!-- Laporan Foto & Catatan Petugas (Slide 4, 5, 11) -->
      <section class="card stack-sm">
        <div class="flex-between flex-wrap">
          <h2 class="section-title">📸 Laporan Perawatan dari Petugas</h2>
          <span class="pill pill--emerald">Terkirim</span>
        </div>
        ${
          saya.fotoLaporan
            ? `<img src="${saya.fotoLaporan}" alt="Foto laporan perawatan" class="photo-preview" />`
            : `<div class="card card--teal" style="padding: 12px; font-size: 12.5px;">✓ Bukti penyelesaian perawatan telah diverifikasi oleh ${PETUGAS_UTAMA.nama}.</div>`
        }
        <div style="background: var(--surface-soft); padding: 12px; border-radius: 12px; border: 1px solid var(--border);">
          <div class="text-xs fw-bold text-muted" style="margin-bottom: 4px;">Catatan Petugas Lapangan:</div>
          <div class="text-sm">${escapeHtml(saya.catatanPetugas || `${saya.namaHewan} kooperatif selama proses ${saya.paketNama}, kondisi sehat, bersih, dan wangi.`)}</div>
        </div>
      </section>

      <!-- Pencairan Escrow Otomatis (Slide 12) -->
      <section class="card stack-sm">
        <div class="flex-between flex-wrap">
          <h2 class="section-title">💸 Pencairan Dana Escrow Otomatis</h2>
          <span class="pill pill--teal">Transparan</span>
        </div>
        <div class="breakdown-row">
          <span>Total Layanan (${escapeHtml(saya.paketNama)})</span>
          <strong class="price-nowrap">${formatRupiah(saya.hargaPaket)}</strong>
        </div>
        <div class="breakdown-row">
          <span>Upah Petugas Lapangan (80%)</span>
          <strong class="price-nowrap text-teal">${formatRupiah(upahPetugas)}</strong>
        </div>
        <div class="breakdown-row">
          <span>Komisi Platform PawQueue (20%)</span>
          <strong class="price-nowrap">${formatRupiah(komisiApp)}</strong>
        </div>
        <a href="/pesan.html?layanan=${encodeURIComponent(saya.layananId)}" class="btn btn--orange btn--full" style="margin-top: 6px;">
          Pesan Layanan Lagi →
        </a>
      </section>

      ${renderOrderDetailAndTips(saya)}
    `;
    return;
  }

  // ========== STATE 3: DITERIMA / LIVE SMART SLOT QUEUE (SLIDE 10 + FIX I4 & I5!) ==========
  const posisi = diterima.filter((o) => (o.urutan || 999) <= (saya.urutan || 999)).length;
  const sisaRumah = Math.max(0, posisi - 1);
  const etaRange = computeEtaRange(saya.jendela, posisi);
  const totalStopsAll = selesaiList.length + diterima.length;
  const doneCount = selesaiList.length;
  const pct = totalStopsAll > 0 ? Math.min(95, Math.max(20, Math.round(((doneCount + (posisi === 1 ? 0.9 : 0.35)) / totalStopsAll) * 100))) : 40;

  // Build Route Stops List (Fix I4: Raised right below Hero + crystal-clear labels!)
  const stopsBeforeMe = diterima.filter((o) => (o.urutan || 999) < (saya.urutan || 999));
  const stopsAfterMe = diterima.filter((o) => (o.urutan || 999) > (saya.urutan || 999));

  const renderStopCard = (o, kind, idxLabel) => {
    const zona = ZONA_KELURAHAN[o.kelurahan];
    const jarakTag = zona ? zona.kategoriJarak : "Rute";
    let cls = "stop-item";
    let badge = `<span class="pill pill--slate">Menunggu</span>`;

    if (kind === "done") {
      cls += " stop-item--done";
      badge = `<span class="pill pill--emerald">✓ Selesai</span>`;
    } else if (kind === "active") {
      cls += " stop-item--active";
      badge = `<span class="pill pill--orange-solid">⚡ Sedang Dilayani</span>`;
    } else if (kind === "mine") {
      cls += " stop-item--mine";
      badge = `<span class="pill pill--teal-solid">📍 GILIRAN ANDA (Urutan ke-${posisi})</span>`;
    } else if (kind === "before") {
      badge = `<span class="pill pill--orange">⏳ Antrean Sebelum Anda</span>`;
    }

    return `
      <div class="${cls}">
        <div class="flex-row" style="align-items: flex-start;">
          <span class="stop-num">${idxLabel}</span>
          <div>
            <div class="fw-extra text-sm">${escapeHtml(o.namaHewan)} <span class="text-muted" style="font-weight: 500;">(${escapeHtml(o.hewan)} • ${escapeHtml(o.namaPemilik)})</span></div>
            <div class="text-xs text-muted">Kel. ${escapeHtml(o.kelurahan)} (${jarakTag}) • ${escapeHtml(o.paketNama)}</div>
          </div>
        </div>
        ${badge}
      </div>
    `;
  };

  let routeHtml = "";
  let stopCounter = 1;
  selesaiList.forEach((o) => {
    routeHtml += renderStopCard(o, "done", `✓`);
  });
  stopsBeforeMe.forEach((o, i) => {
    const isNow = i === 0;
    routeHtml += renderStopCard(o, isNow ? "active" : "before", `S${stopCounter++}`);
  });
  routeHtml += renderStopCard(saya, "mine", posisi === 1 ? "★" : `S${stopCounter++}`);
  stopsAfterMe.forEach((o) => {
    routeHtml += renderStopCard(o, "after", `S${stopCounter++}`);
  });

  routeHtml += `
    <div class="stop-item" style="background: var(--surface-soft); border-style: dashed;">
      <div class="flex-row">
        <span class="stop-num">🏢</span>
        <div>
          <div class="fw-bold text-sm">Pulang ke Kantor PawQueue</div>
          <div class="text-xs text-muted">Akhir rute searah Kota Bandung (hemat waktu & bebas bolak-balik)</div>
        </div>
      </div>
      <span class="pill pill--slate">Akhir Rute</span>
    </div>
  `;

  container.innerHTML = `
    <!-- HERO SMART SLOT QUEUE CARD (Slide 10 + Fix I5 & P1 & P4) -->
    <section class="card card--orange stack-sm" style="text-align: center;">
      <div class="flex-between flex-wrap">
        <span class="pill pill--orange-solid"><span class="pulse-dot"></span> LIVE DISPATCH</span>
        <div class="flex-row" style="gap: 6px;">
          <span class="pill pill--teal">Satu Arah</span>
          <span class="pill pill--slate">${escapeHtml(saya.kodePesanan)}</span>
        </div>
      </div>

      <div style="padding: 8px 0 2px;">
        <div class="text-xs fw-extra text-orange" style="letter-spacing: 0.06em;">POSISI ANTREAN KUNJUNGAN RUMAH ANDA</div>
        <div class="hero-queue-number">Urutan ke-${posisi} 🐾</div>
        <!-- Fix I5 from P3 & P4: Clear explanation right under queue number -->
        <div class="text-xs fw-bold text-teal" style="margin-bottom: 10px;">
          🧭 Tanpa Live Maps — Rute Searah Otomatis (Terjauh → Terdekat)
        </div>
        <span class="pill ${sisaRumah === 0 ? "pill--emerald" : "pill--orange"}" style="font-size: 12.5px; padding: 6px 14px;">
          <span class="pulse-dot"></span>
          ${sisaRumah === 0 ? "Giliran Anda Sekarang! Petugas menuju lokasi Anda" : `${sisaRumah} rumah lagi sebelum giliran Anda`}
        </span>
      </div>

      <!-- Progress Bar -->
      <div style="text-align: left; margin-top: 6px;">
        <div class="flex-between text-xs" style="margin-bottom: 5px;">
          <span class="text-muted fw-bold">Kemajuan Rute Hari Ini</span>
          <span class="text-teal fw-extra">${doneCount} selesai • ${diterima.length} dalam rute</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${sisaRumah === 0 ? "progress-fill--teal" : ""}" style="width: ${pct}%;"></div>
        </div>
      </div>

      <!-- Rentang Estimasi Tiba & Zona (Fix P4) -->
      <div class="grid-2" style="text-align: left; margin-top: 4px;">
        <div style="background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 11px 12px;">
          <div class="text-xs text-muted">⏰ Rentang Perkiraan Tiba</div>
          <div class="fw-extra text-sm" style="margin-top: 2px;">${escapeHtml(etaRange)}</div>
          <div class="text-xs text-muted">Estimasi jendela ${escapeHtml(saya.jendela)}</div>
        </div>
        <div style="background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 11px 12px;">
          <div class="text-xs text-muted">📍 Zona Antrean Anda</div>
          <div class="fw-extra text-sm text-teal" style="margin-top: 2px;">Kel. ${escapeHtml(saya.kelurahan)}</div>
          <div class="text-xs text-muted">Kota Bandung • ${escapeHtml(saya.tanggalLabel)}</div>
        </div>
      </div>

      <!-- Alarm Slot Toggle -->
      <div class="flex-between flex-wrap" style="padding-top: 10px; border-top: 1px solid var(--orange-border); text-align: left;">
        <span class="text-xs text-muted">🔔 Alarm slot: <strong>${alarmAktif ? "Aktif (berdering saat 1 rumah lagi)" : "Nonaktif"}</strong></span>
        <button type="button" id="btn-toggle-alarm" class="btn btn--outline btn--sm">
          ${alarmAktif ? "Matikan Alarm" : "Aktifkan Alarm"}
        </button>
      </div>
    </section>

    <!-- ANTREAN SEBELUM GILIRAN ANDA — DINAIKKAN TEPAT DI BAWAH HERO (Fix I4 from P2 & P5!) -->
    <section class="card stack-sm">
      <div class="flex-between flex-wrap">
        <div>
          <h2 class="section-title">🚐 Antrean Sebelum Giliran Anda</h2>
          <p class="text-xs text-muted" style="margin: 2px 0 0;">
            ${
              stopsBeforeMe.length > 0
                ? `Ada ${stopsBeforeMe.length} rumah sebelum giliran Anda. Rumah Anda ditandai kotak hijau di bawah.`
                : "Tidak ada antrean sebelum Anda — giliran Anda sedang diproses sekarang!"
            }
          </p>
        </div>
        <span class="pill pill--teal">Update Real-Time</span>
      </div>
      <div class="stack-sm">${routeHtml}</div>
    </section>

    <!-- Petugas Lapangan Terverifikasi -->
    ${renderPetugasCard(saya, stopAktif)}

    <!-- Detail Layanan, Edukasi & Tips -->
    ${renderOrderDetailAndTips(saya)}
  `;

  document.getElementById("btn-toggle-alarm")?.addEventListener("click", () => {
    alarmAktif = !alarmAktif;
    showToast(alarmAktif ? "Alarm slot diaktifkan" : "Alarm slot dimatikan");
    render();
  });

  document.getElementById("btn-emergency")?.addEventListener("click", openEmergencyModal);
}

function loadDemoSnapshot(mode) {
  const mk = (id, kode, pemilik, namaHewan, hewan, kel, rank, paket, harga, status, urutan) =>
    normalizeOrder({
      id,
      kodePesanan: kode,
      namaPemilik: pemilik,
      namaHewan,
      hewan,
      kelurahan: kel,
      rankJarak: rank,
      layananId: "grooming",
      layananNama: "Mobile Grooming",
      paket,
      paketNama: paket === "Medicated" ? "Medicated Treatment" : paket === "Basic" ? "Basic Grooming" : "Full Spa & De-shedding",
      hargaPaket: harga,
      biayaTransport: kel === "Sarijadi" ? 20000 : 15000,
      biayaPlatform: 5000,
      diskonVoucher: kode === "#PQ-8821" ? 25000 : 0,
      totalBayar: kode === "#PQ-8821" ? 135000 : harga + 20000,
      jendela: "Siang/Sore",
      tanggalLabel: "Hari Ini",
      alamat: kel === "Sukajadi" ? "Jl. Surya Sumantri No. 42" : `Komplek ${kel}, Kota Bandung`,
      metodeBayar: "QRIS Instant",
      status,
      urutan,
      catatanPetugas: "Mochi tenang & kooperatif! Mandi herbal medikasi anti-kutu tuntas, telinga bersih, bulu kering ozon & wangi.",
      createdAt: Date.now(),
    });

  if (mode === "3") {
    semua = [
      mk("demo-1", "#PQ-8819", "Kak Rina", "Milo", "Kucing", "Sarijadi", 1, "Basic", 95000, "diterima", 1),
      mk("demo-2", "#PQ-8820", "Kak Dimas", "Choco", "Anjing", "Gegerkalong", 2, "Full Spa", 185000, "diterima", 2),
      mk("demo-3", "#PQ-8821", "Kak Sarah", "Mochi", "Kucing", "Sukajadi", 3, "Medicated", 140000, "diterima", 3),
    ];
  } else if (mode === "2") {
    semua = [
      mk("demo-1", "#PQ-8819", "Kak Rina", "Milo", "Kucing", "Sarijadi", 1, "Basic", 95000, "selesai", 1),
      mk("demo-2", "#PQ-8820", "Kak Dimas", "Choco", "Anjing", "Gegerkalong", 2, "Full Spa", 185000, "diterima", 2),
      mk("demo-3", "#PQ-8821", "Kak Sarah", "Mochi", "Kucing", "Sukajadi", 3, "Medicated", 140000, "diterima", 3),
    ];
  } else if (mode === "1") {
    semua = [
      mk("demo-1", "#PQ-8819", "Kak Rina", "Milo", "Kucing", "Sarijadi", 1, "Basic", 95000, "selesai", 1),
      mk("demo-2", "#PQ-8820", "Kak Dimas", "Choco", "Anjing", "Gegerkalong", 2, "Full Spa", 185000, "selesai", 2),
      mk("demo-3", "#PQ-8821", "Kak Sarah", "Mochi", "Kucing", "Sukajadi", 3, "Medicated", 140000, "diterima", 3),
    ];
  } else {
    semua = [
      mk("demo-1", "#PQ-8819", "Kak Rina", "Milo", "Kucing", "Sarijadi", 1, "Basic", 95000, "selesai", 1),
      mk("demo-2", "#PQ-8820", "Kak Dimas", "Choco", "Anjing", "Gegerkalong", 2, "Full Spa", 185000, "selesai", 2),
      mk("demo-3", "#PQ-8821", "Kak Sarah", "Mochi", "Kucing", "Sukajadi", 3, "Medicated", 140000, "selesai", 3),
    ];
  }
  selectedId = "demo-3";
  pilih.innerHTML = `<option value="demo-3">#PQ-8821 • Kak Sarah (Mochi - Kel. Sukajadi)</option>`;
  pilih.value = "demo-3";
  render();
}

if (demoMode) {
  loadDemoSnapshot(demoMode);
} else {
onSnapshot(
  collection(db, "orders"),
  (snap) => {
    semua = snap.docs
      .map((d) => normalizeOrder({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

    const aktifSemua = semua.filter((o) => o.status === "menunggu" || o.status === "diterima");
    const dot = document.getElementById("bnav-queue-dot");
    if (dot) dot.hidden = aktifSemua.length === 0;

    // Auto-select sensible default if current selection is empty or removed
    if (!selectedId || !semua.some((o) => o.id === selectedId)) {
      const preferred =
        semua.find((o) => o.status === "diterima") ||
        semua.find((o) => o.status === "menunggu") ||
        semua[0];
      selectedId = preferred ? preferred.id : "";
    }

    pilih.innerHTML = `<option value="">-- Pilih pesanan (${semua.length} tercatat) --</option>`;
    semua.forEach((o) => {
      const opt = document.createElement("option");
      opt.value = o.id;
      const statusBadge = o.status === "diterima" ? "Aktif" : o.status === "menunggu" ? "Menunggu ACC" : "Selesai";
      opt.textContent = `${o.kodePesanan} • ${o.namaPemilik} (${o.namaHewan} - Kel. ${o.kelurahan}) [${statusBadge}]`;
      pilih.appendChild(opt);
    });
    pilih.value = selectedId;
    render();
  },
  (err) => {
    console.error("Firestore Antrean error:", err);
    container.innerHTML = `<div class="card text-sm">Gagal memuat data antrean dari Firestore. Periksa koneksi internet Anda.</div>`;
  }
);
}

pilih.addEventListener("change", () => {
  selectedId = pilih.value;
  lastKnownPos = null;
  lastKnownStatus = null;
  if (selectedId) saveLastOrderId(selectedId);
  render();
});
