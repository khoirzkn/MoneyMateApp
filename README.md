# MoneyMate — Student Finance Tracker

MoneyMate adalah aplikasi catatan keuangan mahasiswa yang berjalan di browser. Aplikasi ini menggunakan HTML, CSS, JavaScript biasa, dan Local Storage; tidak ada server aplikasi, akun, atau integrasi bank.

## Menjalankan di komputer

1. Buka folder proyek ini di Visual Studio Code.
2. Pasang ekstensi **Live Server** dari Microsoft Marketplace jika belum tersedia.
3. Klik kanan `index.html`, lalu pilih **Open with Live Server**.
4. Halaman akan terbuka di browser. Perubahan pada file dapat dilihat dengan memuat ulang halaman.

Live Server hanya menyajikan file proyek saat pengembangan. Website ini tidak memerlukan server backend. Membukanya langsung dengan klik ganda `index.html` juga dapat berfungsi di browser modern, tetapi Live Server lebih konsisten terutama untuk pengujian file backup.

## Susunan berkas

- `index.html` — struktur halaman, formulir, dan navigasi.
- `css/style.css` — tampilan desktop, tablet, ponsel, serta tema gelap.
- `js/storage.js` — struktur data versi 1, validasi, dan penyimpanan lokal.
- `js/app.js` — navigasi, transaksi, anggaran, target, analisis, dan ekspor.

## Fitur yang tersedia

- Dashboard menampilkan saldo saat ini (saldo awal + semua pemasukan − semua pengeluaran), ringkasan bulan pilihan, arus kas, transaksi terbaru, progres anggaran, target, dan insight.
- Tambah, ubah, hapus, cari, serta filter transaksi.
- Anggaran bulanan total atau per kategori; pemakaian 80% dan 100% diberi penanda.
- Target tabungan dengan progres dan kontribusi yang terpisah dari transaksi pengeluaran.
- Analisis enam bulan, perbandingan periode, kategori pengeluaran, dan laporan dengan ekspor CSV.
- Ekspor dan pemulihan backup JSON. Pemulihan mengganti data saat ini setelah konfirmasi.
- Tema terang/gelap, saldo awal, daftar kategori, ruang demonstrasi sintetis, dan reset data.
- Transaksi awal kosong. Gunakan **Muat contoh demonstrasi** di Pengaturan bila ingin mencoba dengan angka sintetis.

## Grafik dan privasi

Grafik menggunakan Chart.js 4 dari CDN jsDelivr, jadi grafik memerlukan koneksi internet. Bila CDN tidak tersedia, aplikasi tetap dapat dipakai untuk mencatat dan mengelola data; grafik menampilkan pemberitahuan. Chart.js hanya dipakai di perangkat untuk menggambar grafik. Data transaksi disimpan di Local Storage dan tidak dikirim ke CDN atau server.

Data hanya berada di browser dan perangkat ini, tidak tersinkron lintas perangkat. Menghapus data situs/browser dapat menghapus catatan. Unduh backup JSON secara berkala. Jangan simpan kata sandi bank atau informasi rahasia di catatan transaksi.

## Uji coba manual

1. Buka **Pengaturan → Ruang kerja demonstrasi & reset → Muat contoh demonstrasi**. Pastikan spanduk demonstrasi muncul.
2. Buka **Transaksi** dan tambah pemasukan Rp1.000.000 serta pengeluaran Rp25.000. Coba cari, filter, ubah, dan hapus transaksi.
3. Atur anggaran kategori lalu periksa progres di **Anggaran**.
4. Buat target tabungan. Tambahkan kontribusi yang lebih kecil dari jumlah sisa; jumlah yang terlalu besar ditolak.
5. Buka **Laporan**, pilih rentang tanggal, unduh CSV dan backup JSON.
6. Ubah tema, muat ulang halaman, lalu pastikan preferensi tetap tersimpan.
7. Di **Pengaturan**, pilih backup untuk memulihkan. Konfirmasi penggantian data hanya bila memang ingin mengganti ruang kerja.

## Menerbitkan dengan GitHub Pages

GitHub Pages dapat menyajikan situs statis ini tanpa backend. Situs ini belum diterbitkan.

1. Buat akun di [github.com](https://github.com/) jika belum memilikinya.
2. Buat repository baru dan pilih **Public** bila ingin situs dapat diakses umum. Jangan masukkan backup JSON, transaksi pribadi, token, atau kata sandi ke repository.
3. Di VS Code, buka folder proyek. Jika Git belum digunakan, pilih **Source Control → Initialize Repository**, lalu stage berkas proyek (`index.html`, `css/`, `js/`, dan `README.md`) dan buat commit. Setelah itu gunakan **Publish to GitHub** atau hubungkan ke repository yang baru dibuat, lalu push perubahan.
4. Di repository GitHub, buka **Settings → Pages**. Pada **Build and deployment**, pilih **Deploy from a branch**, pilih branch `main` dan folder `/(root)`, lalu tekan **Save**.
5. Tunggu proses publikasi selesai. URL biasanya berbentuk `https://nama-akun.github.io/nama-repository/`. Buka URL yang ditampilkan pada bagian Pages untuk memeriksa situs.
6. Untuk pembaruan, simpan perubahan di VS Code, commit, lalu push ke branch yang sama. GitHub Pages akan menerbitkan versi terbaru.

Petunjuk resmi: [GitHub Pages quickstart](https://docs.github.com/en/pages/quickstart) dan [konfigurasi sumber publikasi](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). Jika penerbitan gagal, periksa tab **Actions** pada repository, pastikan `index.html` ada di root, branch dan folder Pages benar, dan semua path file relatif.
