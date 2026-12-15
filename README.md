# PawQueue

Pet sitting dan grooming panggilan dengan Smart Slot Queue.
Pemilik hewan memantau giliran lewat satu angka ("Urutan ke-3"), tanpa live maps.

Tautan repositori: https://github.com/zahraayua/pawqueue

## Anggota Tim dan Kartu

| Anggota | NIM | Peran Scrum | Kartu |
|---|---|---|---|
| Zahra Ayu Adinda | 24.0504.0022 | Product Owner | Form pesan layanan; Layar pemilik "Urutan ke-N"; Perbaikan tampilan form dan antrean |
| Dhika Wahyu Permadi | 24.0504.0013 | Scrum Master | Admin ACC dan urutkan rute; Halaman petugas "Selesai Dilayani" |
| Raditya Eka Nugraha | 24.0504.0032 | Developers | Perbaikan tampilan halaman admin dan petugas |

### Catatan kondisi tim

- Persiapan awal (repositori, papan Trello, project Firebase, data contoh, kerangka proyek) dikerjakan Zahra karena anggota lain belum dapat terlibat pada tahap awal.
- Raditya berhalangan karena sakit pada awal pengerjaan, lalu mengambil kartu perbaikan tampilan admin dan petugas setelah pulih.
- Setiap kartu dikerjakan di cabang sendiri dan digabung lewat Pull Request yang direview anggota lain.

## Sprint Goal

Pemilik hewan dapat memesan satu layanan dan melihat nomor urutannya turun otomatis saat petugas klik "Selesai Dilayani".

## Bentuk MVP

**Asumsi paling berisiko:** pemilik hewan mau memakai nomor urutan ("Urutan ke-3") sebagai pengganti live tracking untuk tahu kapan petugas tiba.

**Bentuk MVP yang dipilih:** MVP fungsional satu alur utama.

**Alasan:** nilai PawQueue baru terlihat jika angka urutan benar-benar berubah saat petugas menekan "Selesai Dilayani". Prototipe Figma tidak bisa membuktikan itu, jadi kami membangun satu alur utama dengan data contoh yang kecil di Firebase Firestore.

**Alur utama:** pemilik memesan layanan (`pesan.html`) → admin ACC dan mengurutkan rute terjauh ke terdekat (`admin.html`) → pemilik melihat "Urutan ke-N" (`antrean.html`) → petugas klik "Selesai Dilayani" (`petugas.html`) → angka urutan pemilik turun otomatis.

**Aturan hitung urutan:** Urutan ke-N = jumlah pesanan berstatus `diterima` yang nomor `urutan`-nya kurang dari atau sama dengan milik pemilik. Rute diurutkan dari zona terjauh (Sarijadi = 1, Gegerkalong = 2, Sukajadi = 3) tanpa GPS.

## Cara Menjalankan

Syarat: Node.js (LTS) dan Git.

```bash
git clone https://github.com/zahraayua/pawqueue.git
cd pawqueue
npm install
```

Buat file `.env` di folder utama (contoh isi ada di `.env.example`), isi dengan konfigurasi Firebase dari tim. File `.env` tidak ikut ke repositori.

```bash
npm run dev
```

Buka halaman berikut di browser:

| Halaman | Alamat | Pengguna |
|---|---|---|
| Pesan layanan | http://localhost:5173/pesan.html | Pemilik hewan |
| Antrean | http://localhost:5173/antrean.html | Pemilik hewan |
| Admin | http://localhost:5173/admin.html | Admin layanan |
| Petugas | http://localhost:5173/petugas.html | Petugas lapangan |

## Definition of Done

1. Kode sudah di-merge ke `main` lewat Pull Request
2. Pull Request sudah di-review satu anggota lain
3. Sudah dicoba di browser laptop dan di HP
4. Tampilan sesuai prototipe Figma
5. Product Owner (Zahra) sudah melihat hasilnya
6. Tidak ada kunci rahasia di kode

## Catatan Uji Pengguna

Pengujian dilakukan pada **[ISI tanggal]** dengan 3 orang di luar tim. Tugas: memesan satu layanan grooming, lalu melihat urutan antrean saat petugas menyelesaikan pesanan di depannya.

| Pengguna | Tugas | Berhasil? | Hambatan yang terlihat | Perbaikan yang direncanakan |
|---|---|---|---|---|
| P1 | Pesan layanan dan lihat urutan | **[ISI]** | **[ISI]** | **[ISI]** |
| P2 | Pesan layanan dan lihat urutan | **[ISI]** | **[ISI]** | **[ISI]** |
| P3 | Pesan layanan dan lihat urutan | **[ISI]** | **[ISI]** | **[ISI]** |

**Kesimpulan uji:** **[ISI: berapa dari 3 orang yang cukup dengan angka urutan, berapa yang masih butuh peta, dan keluhan yang berulang. Apakah asumsi terbukti?]**

## Sengaja Belum Dibuat

| Fitur | Alasan |
|---|---|
| Pembayaran dan escrow | Di luar alur utama untuk menguji angka urutan, serta butuh integrasi payment gateway |
| Voucher dan kupon | Bukan fitur inti |
| Laporan foto dan catatan petugas | Memerlukan penyimpanan file, ditunda ke sprint berikutnya |
| Tombol hubungi (WhatsApp) dan panggilan darurat | Bukan bagian alur utama |
| Alarm slot | Bukan bagian alur utama |
| Rating petugas | Bukan fitur inti |
| Live GPS tracking | Sengaja tidak dibuat, karena ide PawQueue adalah menggantinya dengan nomor urutan |
| Login dan autentikasi | Pemilik memilih pesanan lewat dropdown untuk MVP |
| Aturan keamanan Firestore | Database memakai aturan terbuka hanya untuk percobaan MVP |

## Papan Kerja

Trello: https://trello.com/invite/b/6b0e7367191ca8a7f232c8e5/ATTIe039e9369b4e8ba35f02b73e0ec65593038D13DF/pawqueue-sprint-1

## Dokumentasi Alur Utama

**[ISI: tempel 3 tangkapan layar, atau tautan rekaman layar]**

1. Form pesan layanan
2. Admin ACC dan rute
3. Layar "Urutan ke-N" sebelum dan sesudah petugas klik Selesai