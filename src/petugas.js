import { db } from "./firebase.js";
import { collection, onSnapshot, doc, updateDoc } from "firebase/firestore";
import {
  renderAppChrome,
  normalizeOrder,
  formatRupiah,
  escapeHtml,
  compressImageFile,
  showToast,
  ZONA_KELURAHAN,
  KOMISI_RATE,
} from "./data.js";

renderAppChrome("petugas");

const elKpi = document.getElementById("petugas-kpi");
const elAktif = document.getElementById("tugas-aktif-slot");
const elBerikutnya = document.getElementById("rute-berikutnya");
const elRiwayat = document.getElementById("riwayat-selesai");

let draftCatatan = "";
let draftFoto = "";
let activeOrderId = "";

function render(semua) {
  const daftar = semua
    .filter((o) => o.status === "diterima")
    .sort((a, b) => (a.urutan || 999) - (b.urutan || 999));

  const selesai = semua
    .filter((o) => o.status === "selesai")
    .sort((a, b) => (b.selesaiAt || 0) - (a.selesaiAt || 0));

  const totalUpahCair = selesai.reduce((acc, o) => acc + Math.round(o.hargaPaket * (1 - KOMISI_RATE)), 0);

  elKpi.innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">Sisa Kunjungan</div>
      <div class="kpi-value text-orange">${daftar.length}</div>
      <div class="kpi-sub">Dalam rute aktif</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Selesai</div>
      <div class="kpi-value text-teal">${selesai.length}</div>
      <div class="kpi-sub">Laporan terkirim</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">Upah Cair (80%)</div>
      <div class="kpi-value text-teal price-nowrap" style="font-size: 16px;">${formatRupiah(totalUpahCair)}</div>
      <div class="kpi-sub">Masuk saldo petugas</div>
    </div>
  `;

  // Tugas Aktif (#1)
  if (!daftar.length) {
    activeOrderId = "";
    elAktif.innerHTML = `
      <div class="card card--dashed empty-box">
        <div class="empty-icon">🚐</div>
        <span class="pill pill--emerald" style="margin-bottom: 8px;">SEMUA RUTE TUNTAS</span>
        <h2 style="margin: 4px 0 6px; font-size: 17px; font-weight: 800;">Tidak Ada Tugas Aktif Saat Ini</h2>
        <p class="text-sm text-muted" style="margin: 0 auto 14px; max-width: 380px;">
          Semua rumah pada rute hari ini sudah selesai dilayani, atau belum ada pesanan yang di-ACC oleh Admin.
        </p>
        <a href="/admin.html" class="btn btn--soft-teal btn--sm">Buka Halaman Admin →</a>
      </div>
    `;
  } else {
    const current = daftar[0];
    if (activeOrderId !== current.id) {
      activeOrderId = current.id;
      draftCatatan = "";
      draftFoto = "";
    }
    const zona = ZONA_KELURAHAN[current.kelurahan];
    const estimasiUpah = Math.round(current.hargaPaket * (1 - KOMISI_RATE));

    elAktif.innerHTML = `
      <article class="card card--orange stack-sm">
        <div class="flex-between flex-wrap">
          <span class="pill pill--orange-solid"><span class="pulse-dot"></span> TUGAS AKTIF SEKARANG (STOP #1)</span>
          <span class="pill pill--slate">${escapeHtml(current.kodePesanan)}</span>
        </div>

        <div class="flex-row">
          <div class="thumb-square">${current.fotoAnabul ? `<img src="${current.fotoAnabul}" alt="Anabul" class="thumb-square" style="border:0">` : current.hewan === "Anjing" ? "🐶" : current.hewan === "Kelinci" ? "🐰" : "🐱"}</div>
          <div>
            <div class="fw-extra" style="font-size: 16px;">${escapeHtml(current.namaHewan)} <span class="text-muted" style="font-weight: 500;">(${escapeHtml(current.hewan)})</span></div>
            <div class="text-sm">Pemilik: <strong>${escapeHtml(current.namaPemilik)}</strong>${current.rasBerat ? ` • ${escapeHtml(current.rasBerat)}` : ""}</div>
            <div class="text-xs text-teal fw-bold">${escapeHtml(current.layananNama)} — ${escapeHtml(current.paketNama)} (${escapeHtml(current.paketDurasi)})</div>
          </div>
        </div>

        <div style="background: #fff; border: 1px solid var(--border); border-radius: 14px; padding: 12px;" class="stack-sm text-sm">
          <div><strong>📍 Lokasi:</strong> Kel. ${escapeHtml(current.kelurahan)} (${zona ? zona.kategoriJarak : "Bandung"}), ${escapeHtml(current.alamat)}</div>
          <div><strong>⏰ Jadwal:</strong> ${escapeHtml(current.tanggalLabel)} • Slot ${escapeHtml(current.jendela)}</div>
          ${current.catatan ? `<div><strong>📝 Catatan Pemilik:</strong> ${escapeHtml(current.catatan)}</div>` : ""}
          <div class="text-xs text-teal fw-bold">💸 Estimasi Upah Cair Usai Selesai: <span class="price-nowrap">${formatRupiah(estimasiUpah)}</span> (80% dari ${formatRupiah(current.hargaPaket)})</div>
        </div>

        <!-- Form Laporan Penyelesaian (Slide 4, 5 & 11) -->
        <div class="stack-sm" style="padding-top: 6px; border-top: 1px solid var(--orange-border);">
          <div class="fw-extra text-sm">📸 Isi Laporan Sebelum Selesai (Dikirim ke Pemilik)</div>

          <div class="flex-row flex-wrap" style="gap: 6px;">
            <button type="button" class="btn btn--outline btn--sm" data-quick-note="Anabul tenang & kooperatif. Mandi medikasi, kuku rapi, bulu kering ozon & wangi.">Template Grooming</button>
            <button type="button" class="btn btn--outline btn--sm" data-quick-note="Makan & minum habis lancar, litter box sudah dibersihkan, anabul aktif bermain.">Template Sitting</button>
          </div>

          <div class="field">
            <label for="petugas-catatan">Catatan Perawatan</label>
            <textarea id="petugas-catatan" class="textarea" placeholder="Tulis kondisi anabul & hasil perawatan...">${escapeHtml(draftCatatan)}</textarea>
          </div>

          <div class="field">
            <label for="petugas-foto">Unggah Foto Hasil Perawatan (Opsional)</label>
            <input id="petugas-foto" class="input" type="file" accept="image/*" style="padding: 8px 10px;" />
          </div>

          <div id="petugas-foto-wrap" class="${draftFoto ? "" : "hidden"}">
            <img id="petugas-foto-img" src="${draftFoto}" class="photo-preview" alt="Pratinjau foto laporan" />
          </div>

          <button type="button" id="btn-selesai-aktif" class="btn btn--orange btn--full">
            ✓ Selesai Dilayani & Kirim Laporan (Geser Antrean)
          </button>
        </div>
      </article>
    `;

    const textarea = document.getElementById("petugas-catatan");
    textarea.addEventListener("input", () => {
      draftCatatan = textarea.value;
    });

    elAktif.querySelectorAll("[data-quick-note]").forEach((btn) => {
      btn.addEventListener("click", () => {
        draftCatatan = btn.dataset.quickNote;
        textarea.value = draftCatatan;
      });
    });

    const fotoInput = document.getElementById("petugas-foto");
    fotoInput.addEventListener("change", async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        draftFoto = await compressImageFile(file, 420, 0.72);
        document.getElementById("petugas-foto-img").src = draftFoto;
        document.getElementById("petugas-foto-wrap").classList.remove("hidden");
        showToast("Foto laporan siap dikirim");
      } catch (err) {
        console.error(err);
        showToast("Gagal memuat foto", "", "danger");
      }
    });

    const btnSelesai = document.getElementById("btn-selesai-aktif");
    btnSelesai.addEventListener("click", async () => {
      btnSelesai.disabled = true;
      btnSelesai.textContent = "Mengirim Laporan & Mencairkan Escrow...";
      const catatanFinal =
        textarea.value.trim() ||
        `${current.namaHewan} telah selesai menjalani ${current.paketNama} dengan lancar, kondisi bersih dan nyaman.`;
      try {
        await updateDoc(doc(db, "orders", current.id), {
          status: "selesai",
          escrowStatus: "cair",
          catatanPetugas: catatanFinal,
          fotoLaporan: draftFoto || "",
          selesaiAt: Date.now(),
        });
        draftCatatan = "";
        draftFoto = "";
        showToast(
          "✅ Layanan Selesai & Antrean Bergeser!",
          `Laporan terkirim ke ${current.namaPemilik}. Upah ${formatRupiah(estimasiUpah)} cair otomatis.`
        );
      } catch (err) {
        console.error(err);
        showToast("Gagal menyelesaikan tugas", "Coba lagi.", "danger");
        btnSelesai.disabled = false;
        btnSelesai.textContent = "✓ Selesai Dilayani & Kirim Laporan (Geser Antrean)";
      }
    });
  }

  // Rute Berikutnya (daftar[1..])
  const nextStops = daftar.slice(1);
  if (!nextStops.length) {
    elBerikutnya.innerHTML = `
      <div class="stop-item" style="background: var(--surface-soft); border-style: dashed;">
        <div class="flex-row">
          <span class="stop-num">🏢</span>
          <div>
            <div class="fw-bold text-sm">Pulang ke Kantor PawQueue</div>
            <div class="text-xs text-muted">${daftar.length ? "Setelah tugas aktif selesai, langsung kembali ke kantor." : "Tidak ada rute lanjutan saat ini."}</div>
          </div>
        </div>
        <span class="pill pill--slate">Akhir Rute</span>
      </div>
    `;
  } else {
    elBerikutnya.innerHTML =
      nextStops
        .map((o, idx) => {
          const z = ZONA_KELURAHAN[o.kelurahan];
          return `
            <div class="stop-item">
              <div class="flex-row" style="align-items: flex-start;">
                <span class="stop-num">#${idx + 2}</span>
                <div>
                  <div class="fw-extra text-sm">${escapeHtml(o.namaPemilik)} — ${escapeHtml(o.namaHewan)} (${escapeHtml(o.hewan)})</div>
                  <div class="text-xs text-muted">Kel. ${escapeHtml(o.kelurahan)} (${z ? z.kategoriJarak : "Bandung"}) • ${escapeHtml(o.paketNama)}</div>
                </div>
              </div>
              <span class="pill pill--teal">Menunggu Giliran</span>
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
              <div class="text-xs text-muted">Akhir rute searah Kota Bandung</div>
            </div>
          </div>
          <span class="pill pill--slate">Akhir Rute</span>
        </div>
      `;
  }

  // Riwayat Selesai
  if (!selesai.length) {
    elRiwayat.innerHTML = `<div class="text-sm text-muted">Belum ada layanan yang diselesaikan hari ini.</div>`;
  } else {
    elRiwayat.innerHTML = selesai
      .map((o) => {
        const upah = Math.round(o.hargaPaket * (1 - KOMISI_RATE));
        return `
          <div class="stop-item stop-item--done">
            <div>
              <div class="fw-bold text-sm">${escapeHtml(o.namaPemilik)} (${escapeHtml(o.namaHewan)} • Kel. ${escapeHtml(o.kelurahan)})</div>
              <div class="text-xs text-muted">${escapeHtml(o.paketNama)} • Laporan terkirim</div>
            </div>
            <span class="pill pill--emerald price-nowrap">+${formatRupiah(upah)}</span>
          </div>
        `;
      })
      .join("");
  }
}

onSnapshot(collection(db, "orders"), (snap) => {
  const semua = snap.docs.map((d) => normalizeOrder({ id: d.id, ...d.data() }));
  const aktif = semua.filter((o) => o.status === "menunggu" || o.status === "diterima").length;
  const dot = document.getElementById("bnav-queue-dot");
  if (dot) dot.hidden = aktif === 0;
  render(semua);
});
