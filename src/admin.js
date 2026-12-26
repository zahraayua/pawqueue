import { db } from "./firebase.js";
import { collection, onSnapshot, doc, updateDoc, deleteDoc, addDoc } from "firebase/firestore";
import {
  renderAppChrome,
  normalizeOrder,
  formatRupiah,
  escapeHtml,
  showToast,
  ZONA_KELURAHAN,
  PETUGAS_UTAMA,
  KOMISI_RATE,
  BIAYA_PLATFORM,
} from "./data.js";
import { requireRole } from "./auth.js";
renderAppChrome("admin");
requireRole("admin");

const elKpi = document.getElementById("admin-kpi");
const elMenunggu = document.getElementById("list-menunggu");
const elRute = document.getElementById("list-rute");
const elSelesai = document.getElementById("list-selesai");
const badgeMenunggu = document.getElementById("badge-menunggu");
const badgeRute = document.getElementById("badge-rute");
const badgeSelesai = document.getElementById("badge-selesai");
const btnAccSemua = document.getElementById("btn-acc-semua");
const btnSeedDemo = document.getElementById("btn-seed-demo");

let semua = [];

async function reorderAndAccept(targetOrders) {
  const sudah = semua.filter((o) => o.status === "diterima");
  const gabung = [...sudah, ...targetOrders].sort((a, b) => {
    if (a.rankJarak !== b.rankJarak) return a.rankJarak - b.rankJarak;
    return (a.createdAt || 0) - (b.createdAt || 0);
  });

  for (let i = 0; i < gabung.length; i++) {
    await updateDoc(doc(db, "orders", gabung[i].id), {
      status: "diterima",
      urutan: i + 1,
      petugasNama: PETUGAS_UTAMA.nama,
    });
  }
}

function render() {
  const menunggu = semua
    .filter((o) => o.status === "menunggu")
    .sort((a, b) => a.rankJarak - b.rankJarak);
  const diterima = semua
    .filter((o) => o.status === "diterima")
    .sort((a, b) => (a.urutan || 999) - (b.urutan || 999));
  const selesai = semua
    .filter((o) => o.status === "selesai")
    .sort((a, b) => (b.selesaiAt || 0) - (a.selesaiAt || 0));

  const totalEscrowAktif = [...menunggu, ...diterima].reduce((acc, o) => acc + o.totalBayar, 0);
  const totalKomisiCair = selesai.reduce((acc, o) => acc + Math.round(o.hargaPaket * KOMISI_RATE), 0);

  elKpi.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Menunggu ACC</div>
      <div class="kpi-value text-orange">${menunggu.length}</div>
      <div class="kpi-sub">Perlu validasi rute</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Rute Aktif</div>
      <div class="kpi-value text-teal">${diterima.length}</div>
      <div class="kpi-sub">Terurut terjauh → dekat</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Escrow Ditahan</div>
      <div class="kpi-value price-nowrap" style="font-size: 18px;">${formatRupiah(totalEscrowAktif)}</div>
      <div class="kpi-sub">🔒 Rekening bersama</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Komisi Cair (20%)</div>
      <div class="kpi-value text-teal price-nowrap" style="font-size: 18px;">${formatRupiah(totalKomisiCair)}</div>
      <div class="kpi-sub">${selesai.length} transaksi tuntas</div>
    </div>
  `;

  badgeMenunggu.textContent = `${menunggu.length} Pesanan`;
  badgeRute.textContent = `${diterima.length} Stop`;
  badgeSelesai.textContent = `${selesai.length} Selesai`;
  btnAccSemua.disabled = menunggu.length === 0;

  // Render Menunggu
  if (!menunggu.length) {
    elMenunggu.innerHTML = `<div class="empty-box text-sm text-muted">Belum ada pesanan baru yang menunggu konfirmasi.</div>`;
  } else {
    elMenunggu.innerHTML = menunggu
      .map((o) => {
        const z = ZONA_KELURAHAN[o.kelurahan];
        return `
          <div class="stop-item" style="flex-direction: column; align-items: stretch;">
            <div class="flex-between flex-wrap">
              <div class="flex-row" style="gap: 6px;">
                <strong>${escapeHtml(o.kodePesanan)}</strong>
                <span class="pill ${o.rankJarak === 1 ? "pill--orange" : o.rankJarak === 2 ? "pill--teal" : "pill--emerald"}">
                  Kel. ${escapeHtml(o.kelurahan)} (${z ? z.kategoriJarak : "Bandung"})
                </span>
              </div>
              <strong class="price-nowrap text-orange">${formatRupiah(o.totalBayar)}</strong>
            </div>
            <div class="text-sm">
              <strong>${escapeHtml(o.namaPemilik)}</strong> — ${escapeHtml(o.namaHewan)} (${escapeHtml(o.hewan)})
            </div>
            <div class="text-xs text-muted">
              ${escapeHtml(o.layananNama)}: ${escapeHtml(o.paketNama)} • Slot ${escapeHtml(o.jendela)} (${escapeHtml(o.tanggalLabel)})
            </div>
            <div class="flex-row" style="margin-top: 4px;">
              <button type="button" class="btn btn--teal btn--sm" data-acc-one="${o.id}" style="flex: 1;">✓ ACC & Masukkan Rute</button>
              <button type="button" class="btn btn--danger-outline btn--sm" data-del-one="${o.id}">Hapus</button>
            </div>
          </div>
        `;
      })
      .join("");

    elMenunggu.querySelectorAll("[data-acc-one]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const target = menunggu.find((o) => o.id === btn.dataset.accOne);
        if (!target) return;
        btn.disabled = true;
        try {
          await reorderAndAccept([target]);
          showToast("Pesanan di-ACC!", `${target.namaPemilik} masuk rute searah.`);
        } catch (err) {
          console.error(err);
          showToast("Gagal ACC pesanan", "Coba lagi.", "danger");
          btn.disabled = false;
        }
      });
    });

    elMenunggu.querySelectorAll("[data-del-one]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        if (!confirm("Hapus pesanan ini dari antrean menunggu?")) return;
        try {
          await deleteDoc(doc(db, "orders", btn.dataset.delOne));
          showToast("Pesanan dihapus");
        } catch (err) {
          console.error(err);
          showToast("Gagal menghapus", "", "danger");
        }
      });
    });
  }

  // Render Rute Aktif
  if (!diterima.length) {
    elRute.innerHTML = `<div class="empty-box text-sm text-muted">Belum ada rute aktif hari ini. ACC pesanan menunggu untuk menyusun rute.</div>`;
  } else {
    elRute.innerHTML =
      diterima
        .map((o, i) => {
          const z = ZONA_KELURAHAN[o.kelurahan];
          const isNow = i === 0;
          return `
            <div class="stop-item ${isNow ? "stop-item--active" : ""}">
              <div class="flex-row" style="align-items: flex-start;">
                <span class="stop-num">#${i + 1}</span>
                <div>
                  <div class="fw-extra text-sm">Kel. ${escapeHtml(o.kelurahan)} <span class="text-muted" style="font-weight: 500;">(${z ? z.kategoriJarak : "Rute"})</span></div>
                  <div class="text-xs">${escapeHtml(o.namaPemilik)} • ${escapeHtml(o.namaHewan)} (${escapeHtml(o.hewan)})</div>
                  <div class="text-xs text-muted">${escapeHtml(o.paketNama)} • ${escapeHtml(o.jendela)}</div>
                </div>
              </div>
              <span class="pill ${isNow ? "pill--orange-solid" : "pill--teal"}">${isNow ? "⚡ Stop Aktif" : `Urutan ke-${i + 1}`}</span>
            </div>
          `;
        })
        .join("") +
      `
        <div class="stop-item" style="background: var(--surface-soft); border-style: dashed;">
          <div class="flex-row">
            <span class="stop-num">🏢</span>
            <div>
              <div class="fw-bold text-sm">Pulang ke Kantor PawQueue</div>
              <div class="text-xs text-muted">Rute satu arah selesai tanpa bolak-balik</div>
            </div>
          </div>
          <span class="pill pill--slate">Selesai Rute</span>
        </div>
      `;
  }

  // Render Selesai & Escrow Split
  if (!selesai.length) {
    elSelesai.innerHTML = `<div class="text-sm text-muted" style="padding: 8px 0;">Belum ada layanan selesai hari ini.</div>`;
  } else {
    elSelesai.innerHTML = selesai
      .map((o) => {
        const upah = Math.round(o.hargaPaket * (1 - KOMISI_RATE));
        const komisi = o.hargaPaket - upah;
        return `
          <div class="stop-item stop-item--done" style="flex-wrap: wrap;">
            <div>
              <div class="fw-extra text-sm">${escapeHtml(o.kodePesanan)} • ${escapeHtml(o.namaPemilik)} (${escapeHtml(o.namaHewan)} — Kel. ${escapeHtml(o.kelurahan)})</div>
              <div class="text-xs text-muted">${escapeHtml(o.paketNama)} • Upah Petugas (80%): <strong class="text-teal">${formatRupiah(upah)}</strong> • Komisi App (20%): <strong>${formatRupiah(komisi)}</strong></div>
            </div>
            <div class="flex-row">
              <span class="pill pill--emerald">✓ Escrow Cair</span>
              <button type="button" class="btn btn--outline btn--sm" data-del-done="${o.id}">Hapus</button>
            </div>
          </div>
        `;
      })
      .join("");

    elSelesai.querySelectorAll("[data-del-done]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        try {
          await deleteDoc(doc(db, "orders", btn.dataset.delDone));
          showToast("Riwayat dihapus");
        } catch (err) {
          console.error(err);
        }
      });
    });
  }
}

btnAccSemua.addEventListener("click", async () => {
  const menunggu = semua.filter((o) => o.status === "menunggu");
  if (!menunggu.length) return;
  btnAccSemua.disabled = true;
  btnAccSemua.textContent = "Mengurutkan Rute...";
  try {
    await reorderAndAccept(menunggu);
    showToast("Rute Searah Terbentuk!", `${menunggu.length} pesanan di-ACC dan diurutkan dari terjauh ke terdekat.`);
  } catch (err) {
    console.error(err);
    showToast("Gagal memproses ACC", "Coba lagi.", "danger");
  } finally {
    btnAccSemua.disabled = false;
    btnAccSemua.textContent = "⚡ ACC Semua & Urutkan Rute Searah";
  }
});

// 1-Click Demo Seed matching Slide 6 & Slide 10 (Sarijadi, Gegerkalong, Sukajadi)
btnSeedDemo.addEventListener("click", async () => {
  btnSeedDemo.disabled = true;
  btnSeedDemo.textContent = "Membuat 3 Pesanan Demo...";
  const now = Date.now();
  const demoOrders = [
    {
      kodePesanan: "#PQ-8819",
      namaPemilik: "Kak Rina",
      namaHewan: "Milo",
      hewan: "Kucing",
      rasBerat: "Domestik • 3.8 kg",
      layananId: "grooming",
      layananNama: "Mobile Grooming",
      paket: "Basic",
      paketNama: "Basic Grooming",
      paketDurasi: "~45 menit",
      kelurahan: "Sarijadi",
      alamat: "Jl. Sarimanah Blok 12 No. 8",
      jendela: "Siang/Sore",
      tanggalLabel: "Hari Ini",
      rankJarak: 1,
      status: "menunggu",
      urutan: null,
      hargaPaket: 95000,
      biayaTransport: 20000,
      biayaPlatform: BIAYA_PLATFORM,
      diskonVoucher: 0,
      totalBayar: 120000,
      metodeBayar: "QRIS Instant",
      escrowStatus: "ditahan",
      petugasNama: PETUGAS_UTAMA.nama,
      createdAt: now,
    },
    {
      kodePesanan: "#PQ-8820",
      namaPemilik: "Kak Dimas",
      namaHewan: "Choco",
      hewan: "Anjing",
      rasBerat: "Poodle • 5.4 kg",
      layananId: "grooming",
      layananNama: "Mobile Grooming",
      paket: "Full Spa",
      paketNama: "Full Spa & De-shedding",
      paketDurasi: "~80 menit",
      kelurahan: "Gegerkalong",
      alamat: "Jl. Gegerkalong Hilir No. 19",
      jendela: "Siang/Sore",
      tanggalLabel: "Hari Ini",
      rankJarak: 2,
      status: "menunggu",
      urutan: null,
      hargaPaket: 185000,
      biayaTransport: 15000,
      biayaPlatform: BIAYA_PLATFORM,
      diskonVoucher: 0,
      totalBayar: 205000,
      metodeBayar: "Virtual Account",
      escrowStatus: "ditahan",
      petugasNama: PETUGAS_UTAMA.nama,
      createdAt: now + 1,
    },
    {
      kodePesanan: "#PQ-8821",
      namaPemilik: "Kak Sarah",
      namaHewan: "Mochi",
      hewan: "Kucing",
      rasBerat: "Persia • 2 thn • 4.2 kg",
      layananId: "grooming",
      layananNama: "Mobile Grooming",
      paket: "Medicated",
      paketNama: "Medicated Treatment",
      paketDurasi: "~60 menit",
      kelurahan: "Sukajadi",
      alamat: "Jl. Surya Sumantri No. 42",
      jendela: "Siang/Sore",
      tanggalLabel: "Hari Ini",
      rankJarak: 3,
      status: "menunggu",
      urutan: null,
      hargaPaket: 140000,
      biayaTransport: 15000,
      biayaPlatform: BIAYA_PLATFORM,
      diskonVoucher: 25000,
      kodeVoucher: "PAWBARU",
      totalBayar: 135000,
      metodeBayar: "QRIS Instant",
      escrowStatus: "ditahan",
      petugasNama: PETUGAS_UTAMA.nama,
      createdAt: now + 2,
    },
  ];

  try {
    for (const item of demoOrders) {
      await addDoc(collection(db, "orders"), item);
    }
    showToast("3 Pesanan Demo Ditambahkan!", "Klik 'ACC Semua & Urutkan Rute Searah' untuk melihat rute Sarijadi → Gegerkalong → Sukajadi.");
  } catch (err) {
    console.error(err);
    showToast("Gagal membuat demo", "Cek koneksi Firestore.", "danger");
  } finally {
    btnSeedDemo.disabled = false;
    btnSeedDemo.textContent = "🧪 Isi 3 Pesanan Demo (Bandung)";
  }
});

onSnapshot(collection(db, "orders"), (snap) => {
  semua = snap.docs.map((d) => normalizeOrder({ id: d.id, ...d.data() }));
  const aktif = semua.filter((o) => o.status === "menunggu" || o.status === "diterima").length;
  const dot = document.getElementById("bnav-queue-dot");
  if (dot) dot.hidden = aktif === 0;
  render();
});
