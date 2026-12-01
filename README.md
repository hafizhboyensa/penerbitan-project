# Sistem Informasi Pemesanan dan Penerbitan Naskah Buku Berbasis Website
**Studi Kasus: CV. Literasi Langsung Terbit (Padang)**

Aplikasi berbasis web yang dirancang untuk mendigitalisasi alur pengajuan, verifikasi administrasi, pelacakan status (*tracking*), hingga penerbitan naskah buku. Sistem ini dibangun untuk menggantikan pencatatan manual dan komunikasi yang tercampur di pesan instan (*WhatsApp*), sehingga memberikan transparansi progres bagi penulis serta kemudahan rekapitulasi data bagi tim penerbit.

---

## 🎯 Latar Belakang & Masalah
Sebelumnya, proses penerbitan naskah di CV. Literasi Langsung Terbit menghadapi beberapa kendala operasional:
1. **Naskah Tercampur:** Berkas naskah dari berbagai penulis menumpuk di riwayat obrolan WhatsApp sehingga berisiko tertinggal.
2. **Kurangnya Transparansi:** Penulis tidak dapat memantau progres naskah secara mandiri dan harus bertanya berulang kali kepada admin.
3. **Rekapitulasi Lambat:** Pencatatan manual menyulitkan admin saat menyusun laporan bulanan dan memverifikasi status pembayaran.

---

## 🚀 Fitur Utama Berdasarkan Peran

### 1. Penulis (`Author`)
* **Pemesanan Multi-Step:** Formulir pengajuan naskah terstruktur (Pilih Paket Penerbitan $\rightarrow$ Data Naskah $\rightarrow$ Unggah Berkas PDF/DOCX $\rightarrow$ Unggah Bukti Pembayaran).
* **Real-time Manuscript Tracking:** Halaman utama (*landing after login*) untuk memantau status naskah secara langsung melalui indikator warna (*Menunggu Verifikasi*, *Di-review Editor*, *Perlu Revisi*, *Proses ISBN & Cetak*, hingga *Terbit*).
* **Notifikasi Interaktif:** Pemberitahuan melalui ikon lonceng (*dropdown*) di *navbar* setiap kali terjadi perubahan status atau catatan revisi dari editor.

### 2. Admin Operasional (`Admin`)
* **Dashboard Operasional:** Ringkasan jumlah naskah masuk, antrean verifikasi, dan naskah yang sedang diproses.
* **Kelola Naskah & Revisi:** Memeriksa kelengkapan berkas naskah, memperbarui status penerbitan, dan memberikan catatan revisi kepada penulis.
* **Verifikasi Pembayaran:** Memvalidasi bukti transfer manual yang diunggah penulis sesuai paket penerbitan yang dipilih.

### 3. Super Admin (`Super Admin`)
* **Manajemen Pengguna & Master Data:** Mengelola akun pengguna (Penulis & Admin) serta mengatur daftar layanan/paket penerbitan.
* **Log Aktivitas (Audit Trail):** Memantau riwayat perubahan data krusial (pemesanan, verifikasi pembayaran, perubahan status naskah) secara *read-only*.
* **Rekap & Laporan:** Memfilter dan mencetak laporan penerbitan berdasarkan periode tertentu.

---

## 🛠️ Teknologi yang Digunakan

* **Frontend:**
  * React.js (Create React App / JavaScript)
  * Tailwind CSS v3 (Desain responsif dengan identitas akademis Biru Navy & Putih)
  * React Router DOM (Manajemen rute berbasis peran)
* **Backend:**
  * Node.js & Express.js (RESTful API)
  * Multer (Penanganan unggah berkas naskah & bukti pembayaran)
* **Database:**
  * PostgreSQL

---

## 📌 Batasan Sistem
Proyek ini dikembangkan sebagai tugas individu semester 5 dengan fokus pada manajemen alur kerja (*workflow tracking*):
* Pembayaran dilakukan melalui mekanisme unggah bukti transfer manual yang diverifikasi oleh admin (tidak menggunakan integrasi *payment gateway* otomatis).
* Sistem berfokus pada pelacakan naskah hingga terbit dan tidak mencakup modul penjualan buku (*e-commerce*) maupun kalkulasi royalti penulis.

---

## 👨‍💻 Pengembang
* **Nama:** Muhammad Hafizh Boyensa
* **NIM:** 2411082014
* **Kelas:** 3B - Teknologi Rekayasa Perangkat Lunak (TRPL)
* **Institusi:** Jurusan Teknologi Informasi, Politeknik Negeri Padang (2026)