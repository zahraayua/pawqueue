# PawQueue v2 (Salinan Penyempurnaan)

**PawQueue** adalah aplikasi layanan *Pet Sitting* & *Mobile Grooming* panggilan dengan sistem **Smart Slot Queue** — tanpa *live maps*, rute searah dari kelurahan terjauh menuju kantor, dan proteksi pembayaran **Escrow (Rekening Bersama Aman)**.

---

## Desain Prototipe

[Lihat prototipe PawQueue di Figma](https://www.figma.com/design/f3BcFWwZIDisgpXW1l9FLv/Untitled?node-id=0-1&t=onRI2USRbcdeVfw6-1)

---

## Anggota Tim dan Peran

| Anggota | NIM | Peran Scrum | Peran Uji Pengguna (P1–P5) |
|---|---|---|---|
| Zahra Ayu Adinda | 24.0504.0022 | Product Owner | Pencatat |
| Dhika Wahyu Permadi | 24.0504.0013 | Scrum Master | Fasilitator |
| Raditya Eka Nugraha | 24.0504.0032 | Developer | Pengamat |

---

## Bentuk MVP & Fitur Utama (6 Halaman)

1. **Beranda Pemilik (`index.html`)**
   - Toggle **Slot Hari Ini** vs **Booking Terjadwal**.
   - Dua kartu layanan utama (**Mobile Grooming — Van AC** & **Pet Sitting — Jaga di Rumah**) langsung di bagian atas.
   - Status antrean *live* (atau *empty state* bersih bagi pelanggan baru) + klaim voucher `PAWBARU` (-Rp 25.000).
   - Edukasi alur *Smart Slot Queue* searah Kota Bandung (`Sarijadi → Gegerkalong → Sukajadi → Kantor`) & jaminan keamanan Escrow.
2. **Pesan Layanan & Escrow 3 Langkah (`pesan.html`)**
   - **Langkah 1:** Pemilih layanan dengan pembeda jelas (*Van Grooming AC* vs *Jaga di Rumah*), pemilih anabul, dan kartu paket lengkap dengan harga, durasi, serta daftar manfaat.
   - **Langkah 2:** Data pemilik & anabul (termasuk unggah foto opsional), pilihan kelurahan Bandung dengan info jarak, kalender 5 hari, serta jendela waktu dengan **sisa slot live** & label rekomendasi.
   - **Langkah 3:** Banner **Proteksi Escrow (Rekening Bersama Aman)** berbahasa sehari-hari, rincian biaya transparan, toggle voucher `PAWBARU`, pilihan metode bayar (QRIS/VA/Dompet Digital), serta modal transisi *Menunggu Konfirmasi Admin*.
3. **Antrean Layanan Smart Slot Queue (`antrean.html`)**
   - Kartu hero **Urutan ke-N** secara *real-time* dari Firestore + keterangan *"Tanpa Live Maps — Rute Searah Otomatis"* dan rentang estimasi tiba.
   - Bagian **Antrean Sebelum Giliran Anda** diletakkan tepat di bawah kartu hero dengan penanda khusus **GILIRAN ANDA** agar tidak tertukar dengan Stop 1/2.
   - Profil petugas terverifikasi (**Budi Pratama**, ★ 4.9, Van Steril #02), tombol **Hubungi (WA)** & **Panggilan Darurat**, serta laporan foto & pencairan Escrow otomatis saat layanan tuntas.
4. **Admin Layanan (`admin.html`)**
   - Ringkasan KPI (Menunggu ACC, Rute Aktif, Escrow Ditahan, Komisi 20%).
   - Validasi pesanan (per satuan atau *ACC Semua & Urutkan Rute Searah* dari terjauh ke terdekat: `Sarijadi → Gegerkalong → Sukajadi`).
   - Rekap bagi hasil otomatis **80% Upah Petugas / 20% Komisi Aplikasi**.
5. **Petugas Lapangan (`petugas.html`)**
   - Tampilan tugas aktif teratas (Stop #1) dengan form catatan perawatan, template cepat, dan unggah foto laporan opsional.
   - Klik **Selesai Dilayani & Kirim Laporan** otomatis menggeser urutan antrean pemilik berikutnya secara *real-time* dan mencairkan dana Escrow.
6. **Login & Daftar (`login.html`)**
   - Satu halaman login untuk semua peran, diarahkan otomatis sesuai akun.
   - Pendaftaran mandiri hanya untuk pemilik hewan.

---

## Login & Hak Akses

| Peran | Halaman | Cara mendapat akun |
|---|---|---|
| User (pemilik hewan) | Beranda, Pesan, Antrean | Daftar sendiri |
| Admin | Admin | Dibuat lewat Firebase Console |
| Petugas | Petugas | Dibuat lewat Firebase Console |

- Peran disimpan di Firestore: `users/{UID}` dengan field `role` (`admin` atau `petugas`). Akun tanpa dokumen dianggap user.
- Setiap pesanan terhubung ke akun pemesan.
- Firestore Rules membatasi akses data `orders` sesuai peran.

**Keterbatasan MVP:** pembayaran dan escrow masih simulasi, dan user yang login masih dapat membaca data antrean pengguna lain.

---

## Ringkasan Perbaikan Berdasarkan Observasi P1–P5 & Audit Figma

- **I1 (P3, P4):** Menambahkan pembeda mencolok (*Van Grooming AC* vs *Jaga di Rumah*), durasi, dan daftar manfaat di setiap paket.
- **I2 (P2, P5):** Menampilkan indikator ketersediaan sisa slot *live* serta badge `REKOMENDASI` pada jendela waktu kedatangan.
- **I3 (P2, P5):** Menjelaskan istilah Escrow dalam bahasa sehari-hari: **Proteksi Escrow (Rekening Bersama Aman)**.
- **I4 (P2, P5):** Menaikkan posisi daftar rute tepat di bawah kartu Hero dengan judul **Antrean Sebelum Giliran Anda** dan penanda khusus **GILIRAN ANDA**.
- **I5 (P3, P4):** Menambahkan sub-label *"Tanpa Live Maps — Rute Searah Otomatis"* tepat di bawah angka urutan dan memperjelas *Rentang Perkiraan Tiba*.
- **P1:** Memperjelas status voucher `PAWBARU` aktif/nonaktif pada rincian biaya serta mempertegas label *"Posisi Antrean Kunjungan Rumah Anda"*.
- **Audit Konsistensi (A1–A6):** Menyeragamkan lokasi ke **Kota Bandung**, menyeragamkan profil petugas (**Budi Pratama**), mencegah teks/harga terpotong (`white-space: nowrap`), merapikan stepper 3 langkah, dan menambahkan modal status *Menunggu Konfirmasi Admin*.

---

## Cara Menjalankan

```bash
cd pawqueue-v2
npm install
npm run dev
```

Lalu buka alamat lokal Vite (mis. `http://localhost:5173`) di browser laptop atau HP.
Pastikan berkas `.env` berisi konfigurasi `VITE_FIREBASE_*` (jangan commit `.env` ke repositori publik).
Di Firebase Console, aktifkan **Authentication → Email/Password**, buat akun admin dan petugas, lalu tambahkan dokumen perannya di koleksi `users`.

Untuk membuat build produksi seluruh halaman:
```bash
npm run build
```
