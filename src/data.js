// Shared catalog, route logic, and UI helpers for PawQueue v2
// Konsisten Kota Bandung (Kel. Sarijadi -> Gegerkalong -> Sukajadi -> Kantor)

export const KOTA_OPERASIONAL = "Kota Bandung";

export const PETUGAS_UTAMA = {
  nama: "Budi Pratama",
  gelar: "Certified Master Groomer & Sitter",
  rating: "4.9",
  kunjungan: "320+",
  van: "Van Steril #02",
  wa: "6281234567890",
};

export const ZONA_KELURAHAN = {
  Sarijadi: {
    nama: "Sarijadi",
    rankJarak: 1,
    kategoriJarak: "Jauh",
    urutanLabel: "Zona Terjauh • Prioritas Stop Awal",
    jarakKantor: "~6,5 km dari kantor",
    transport: 20000,
  },
  Gegerkalong: {
    nama: "Gegerkalong",
    rankJarak: 2,
    kategoriJarak: "Sedang",
    urutanLabel: "Zona Tengah • Rute Searah",
    jarakKantor: "~3,8 km dari kantor",
    transport: 15000,
  },
  Sukajadi: {
    nama: "Sukajadi",
    rankJarak: 3,
    kategoriJarak: "Dekat",
    urutanLabel: "Zona Terdekat Kantor",
    jarakKantor: "~1,5 km dari kantor",
    transport: 15000,
  },
};

export const LAYANAN_CATALOG = {
  grooming: {
    id: "grooming",
    nama: "Mobile Grooming",
    badge: "Van Grooming AC",
    sublabel: "Salon mobil steril datang ke depan rumah",
    deskripsi: "Mandi kutu, potong kuku, blow dry steril ozon & styling higienis di dalam van khusus.",
    icon: "🚐",
    accent: "orange",
    paket: [
      {
        id: "Basic",
        nama: "Basic Grooming",
        harga: 95000,
        durasi: "~45 menit",
        tagline: "Perawatan esensial higienis & segar",
        populer: false,
        manfaat: [
          "Mandi bersih & shampoo lembut wangi",
          "Potong kuku, kikir & bersihkan telinga dasar",
          "Pengeringan rendah bising agar anabul tenang",
        ],
      },
      {
        id: "Medicated",
        nama: "Medicated Treatment",
        harga: 140000,
        durasi: "~60 menit",
        tagline: "Solusi kutu, scabies & jamur kulit",
        populer: true,
        manfaat: [
          "Shampoo herbal medikasi anti kutu & jamur",
          "Treatment telinga anti-earmite menyeluruh",
          "Blow dry steril ozon & sisir de-shedding",
        ],
      },
      {
        id: "Full Spa",
        nama: "Full Spa & De-shedding",
        harga: 185000,
        durasi: "~80 menit",
        tagline: "Relaksasi mewah & perawatan bulu lebat",
        populer: false,
        manfaat: [
          "Spa relaksasi & masker conditioning bulu",
          "De-shedding menyeluruh kurangi bulu rontok",
          "Rapikan bulu area sensitif & parfum anabul",
        ],
      },
    ],
  },
  sitting: {
    id: "sitting",
    nama: "Pet Sitting",
    badge: "Jaga di Rumah",
    sublabel: "Sitter terverifikasi merawat langsung di rumah Anda",
    deskripsi: "Pemberian makan, bersihkan litter box/kandang, sesi main & laporan foto tanpa hewan stres di luar.",
    icon: "🏠",
    accent: "teal",
    paket: [
      {
        id: "Trial Sitting",
        nama: "Trial Pet Sitting",
        harga: 65000,
        durasi: "~45 menit",
        tagline: "Sesi adaptasi perdana untuk anabul baru",
        populer: false,
        manfaat: [
          "Perkenalan ramah dengan sitter tersertifikasi",
          "Pemberian makan & penggantian air minum",
          "Cek kondisi kesehatan fisik & laporan foto",
        ],
      },
      {
        id: "Regular Sitting",
        nama: "Regular Home Sitting",
        harga: 95000,
        durasi: "~90 menit",
        tagline: "Perawatan harian lengkap di rumah sendiri",
        populer: true,
        manfaat: [
          "Pemberian makan & pembersihan litter box/kandang",
          "Sesi bermain interaktif bebas cemas",
          "Foto laporan & catatan kondisi real-time",
        ],
      },
      {
        id: "Full Day Drop-in",
        nama: "Full Day Drop-in (2x Kunjungan)",
        harga: 155000,
        durasi: "Pagi & Sore",
        tagline: "Pendampingan penuh saat pemilik bekerja/bepergian",
        populer: false,
        manfaat: [
          "2x kunjungan harian (sesi pagi & sore)",
          "Pantau nutrisi, vitamin/obat & kebersihan area",
          "Video singkat + laporan lengkap setiap sesi",
        ],
      },
    ],
  },
};

export const HEWAN_LIST = [
  { id: "Kucing", label: "Kucing", sub: "Semua Ras", emoji: "🐱" },
  { id: "Anjing", label: "Anjing", sub: "Kecil / Besar", emoji: "🐶" },
  { id: "Kelinci", label: "Kelinci / Lain", sub: "Hewan Kecil", emoji: "🐰" },
];

export const JENDELA_WAKTU = [
  {
    id: "Pagi",
    label: "Slot Pagi",
    jam: "09:00 – 12:00 WIB",
    icon: "☀️",
    kapasitas: 4,
    rekomendasi: false,
    startMin: 9 * 60,
  },
  {
    id: "Siang/Sore",
    label: "Slot Siang / Sore",
    jam: "13:00 – 16:00 WIB",
    icon: "🌤️",
    kapasitas: 5,
    rekomendasi: true,
    startMin: 13 * 60,
  },
  {
    id: "Petang",
    label: "Slot Petang",
    jam: "16:30 – 19:00 WIB",
    icon: "🌙",
    kapasitas: 3,
    rekomendasi: false,
    startMin: 16 * 60 + 30,
  },
];

export const METODE_BAYAR = [
  {
    id: "QRIS Instant",
    nama: "QRIS Instant",
    desc: "BCA, GoPay, OVO, Dana, ShopeePay • Konfirmasi instan",
    badge: "Populer & Cepat",
    icon: "📱",
  },
  {
    id: "Virtual Account",
    nama: "Virtual Account Bank",
    desc: "BCA, Mandiri, BRI, BNI • Dicek otomatis",
    badge: "",
    icon: "🏦",
  },
  {
    id: "Dompet Digital",
    nama: "Dompet Digital Langsung",
    desc: "GoPay, ShopeePay Direct Debit",
    badge: "",
    icon: "👛",
  },
];

export const BIAYA_PLATFORM = 5000;
export const VOUCHER_DEFAULT = { kode: "PAWBARU", nominal: 25000, label: "Diskon Voucher Pengguna Baru" };
export const KOMISI_RATE = 0.2; // 20% komisi aplikasi, 80% upah petugas (Slide 12)

export function formatRupiah(num) {
  const n = Number(num) || 0;
  return "Rp\u00A0" + n.toLocaleString("id-ID");
}

export function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function generateOrderCode() {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `#PQ-${rand}`;
}

export function findPaketById(paketId) {
  for (const cat of Object.values(LAYANAN_CATALOG)) {
    const found = cat.paket.find(
      (p) => p.id.toLowerCase() === String(paketId || "").toLowerCase() || p.nama.toLowerCase() === String(paketId || "").toLowerCase()
    );
    if (found) return { kategori: cat, paket: found };
  }
  return {
    kategori: LAYANAN_CATALOG.grooming,
    paket: LAYANAN_CATALOG.grooming.paket[1],
  };
}

export function getNext5Days() {
  const hariNama = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  const bulanNama = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const list = [];
  const now = new Date();
  for (let i = 0; i < 5; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    let tag = "Reguler";
    if (i === 0) tag = "Hari Ini";
    else if (i === 1) tag = "Besok";
    else if (i === 2) tag = "Lusa";
    else if (d.getDay() === 0 || d.getDay() === 6) tag = "Weekend";

    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    list.push({
      iso,
      tag,
      tanggal: d.getDate(),
      hari: hariNama[d.getDay()],
      bulan: bulanNama[d.getMonth()],
      fullLabel: `${tag}, ${d.getDate()} ${bulanNama[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return list;
}

export function computeEtaRange(jendelaId, posisiUrutan) {
  const slot = JENDELA_WAKTU.find((j) => j.id === jendelaId) || JENDELA_WAKTU[1];
  const pos = Math.max(1, Number(posisiUrutan) || 1);
  // 1st stop at startMin, each subsequent stop +30 min buffer
  const start = slot.startMin + (pos - 1) * 30;
  const end = start + 30;
  const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  return `${fmt(start)} – ${fmt(end)} WIB`;
}

export function normalizeOrder(raw) {
  const { kategori, paket } = findPaketById(raw.paket);
  const zona = ZONA_KELURAHAN[raw.kelurahan] || ZONA_KELURAHAN.Sukajadi;
  const hargaPaket = Number(raw.hargaPaket) || paket.harga;
  const biayaTransport = raw.biayaTransport !== undefined ? Number(raw.biayaTransport) : zona.transport;
  const biayaPlatform = raw.biayaPlatform !== undefined ? Number(raw.biayaPlatform) : BIAYA_PLATFORM;
  const diskonVoucher = raw.diskonVoucher !== undefined ? Number(raw.diskonVoucher) : 0;
  const totalBayar =
    raw.totalBayar !== undefined
      ? Number(raw.totalBayar)
      : Math.max(0, hargaPaket + biayaTransport + biayaPlatform - diskonVoucher);

  return {
    ...raw,
    kodePesanan: raw.kodePesanan || `#PQ-${String(raw.id || "0000").slice(0, 4).toUpperCase()}`,
    namaPemilik: raw.namaPemilik || "Pelanggan",
    namaHewan: raw.namaHewan || raw.hewan || "Anabul",
    hewan: raw.hewan || "Kucing",
    rasBerat: raw.rasBerat || "",
    layananId: raw.layananId || kategori.id,
    layananNama: raw.layananNama || kategori.nama,
    paket: raw.paket || paket.id,
    paketNama: raw.paketNama || paket.nama,
    paketDurasi: raw.paketDurasi || paket.durasi,
    kelurahan: raw.kelurahan || "Sukajadi",
    alamat: raw.alamat || `Kel. ${raw.kelurahan || "Sukajadi"}, ${KOTA_OPERASIONAL}`,
    jendela: raw.jendela || "Siang/Sore",
    tanggalLabel: raw.tanggalLabel || "Hari Ini",
    rankJarak: Number(raw.rankJarak) || zona.rankJarak,
    status: raw.status || "menunggu",
    urutan: raw.urutan ?? null,
    hargaPaket,
    biayaTransport,
    biayaPlatform,
    diskonVoucher,
    totalBayar,
    metodeBayar: raw.metodeBayar || "QRIS Instant",
    escrowStatus: raw.escrowStatus || (raw.status === "selesai" ? "cair" : "ditahan"),
    petugasNama: raw.petugasNama || PETUGAS_UTAMA.nama,
    catatan: raw.catatan || "",
    fotoAnabul: raw.fotoAnabul || "",
    catatanPetugas: raw.catatanPetugas || "",
    fotoLaporan: raw.fotoLaporan || "",
    createdAt: raw.createdAt || 0,
    selesaiAt: raw.selesaiAt || 0,
  };
}

export function compressImageFile(file, maxWidth = 420, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak didukung"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function showToast(title, body = "", tone = "teal") {
  let host = document.getElementById("pq-toast-host");
  if (!host) {
    host = document.createElement("div");
    host.id = "pq-toast-host";
    host.className = "pq-toast-host";
    document.body.appendChild(host);
  }
  const toast = document.createElement("div");
  toast.className = `pq-toast pq-toast--${tone}`;
  const icon = tone === "orange" ? "🔔" : tone === "danger" ? "⚠️" : "✓";
  toast.innerHTML = `
    <span class="pq-toast-icon">${icon}</span>
    <div class="pq-toast-content">
      <div class="pq-toast-title">${escapeHtml(title)}</div>
      ${body ? `<div class="pq-toast-body">${escapeHtml(body)}</div>` : ""}
    </div>
  `;
  host.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  setTimeout(() => {
    toast.classList.remove("is-visible");
    setTimeout(() => toast.remove(), 300);
  }, 3600);
}

export function saveLastOrderId(id) {
  try {
    localStorage.setItem("pawqueue_last_order_id", id);
  } catch (_) {}
}

export function getLastOrderId() {
  try {
    return localStorage.getItem("pawqueue_last_order_id") || "";
  } catch (_) {
    return "";
  }
}

export function getModeJadwal() {
  try {
    return localStorage.getItem("pawqueue_mode_jadwal") || "hari-ini";
  } catch (_) {
    return "hari-ini";
  }
}

export function setModeJadwal(mode) {
  try {
    localStorage.setItem("pawqueue_mode_jadwal", mode);
  } catch (_) {}
}

export function renderAppChrome(activeKey) {
  const topbar = document.getElementById("app-topbar");
  if (topbar) {
    const isStaff = activeKey === "admin" || activeKey === "petugas";
    topbar.innerHTML = `
      <div class="topbar-inner">
        <a href="/index.html" class="brand-link">
          <span class="brand-badge">🐾</span>
          <span class="brand-text">
            <strong>PawQueue</strong>
            <small>${isStaff ? "Portal Operasional • Bandung" : "Smart Slot Queue • Bandung"}</small>
          </span>
        </a>
        <nav class="desktop-nav" aria-label="Navigasi utama">
          <a href="/index.html" class="${activeKey === "beranda" ? "is-active" : ""}">Beranda</a>
          <a href="/pesan.html" class="${activeKey === "pesan" ? "is-active" : ""}">Pesan</a>
          <a href="/antrean.html" class="${activeKey === "antrean" ? "is-active" : ""}">Antrean</a>
          <span class="nav-divider"></span>
          <a href="/admin.html" class="nav-staff ${activeKey === "admin" ? "is-active" : ""}">Admin</a>
          <a href="/petugas.html" class="nav-staff ${activeKey === "petugas" ? "is-active" : ""}">Petugas</a>
        </nav>
      </div>
    `;
  }

  const bottomNav = document.getElementById("app-bottom-nav");
  if (bottomNav) {
    bottomNav.innerHTML = `
      <a href="/index.html" class="bnav-item ${activeKey === "beranda" ? "is-active" : ""}">
        <span class="bnav-ico">🐾</span>
        <span>Beranda</span>
      </a>
      <a href="/pesan.html" class="bnav-item ${activeKey === "pesan" ? "is-active" : ""}">
        <span class="bnav-ico">📅</span>
        <span>Pesan</span>
      </a>
      <a href="/antrean.html" class="bnav-item ${activeKey === "antrean" ? "is-active" : ""}">
        <span class="bnav-ico">🎟️</span>
        <span>Antrean</span>
        <span class="bnav-dot" id="bnav-queue-dot" hidden></span>
      </a>
      <a href="/admin.html" class="bnav-item ${activeKey === "admin" ? "is-active" : ""}">
        <span class="bnav-ico">🗂️</span>
        <span>Admin</span>
      </a>
      <a href="/petugas.html" class="bnav-item ${activeKey === "petugas" ? "is-active" : ""}">
        <span class="bnav-ico">🚐</span>
        <span>Petugas</span>
      </a>
    `;
  }
}
