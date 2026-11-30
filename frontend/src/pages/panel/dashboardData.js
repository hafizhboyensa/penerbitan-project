/**
 * Data contoh untuk panel admin & super admin.
 * TODO: ganti dengan hasil API saat endpoint statistik tersedia di backend.
 */

/* ------------------------------------------------------------------ */
/* Data bersama                                                        */
/* ------------------------------------------------------------------ */

export const naskahPerBulan = [
  { bulan: "Jun", nilai: 12 },
  { bulan: "Jul", nilai: 10 },
  { bulan: "Agu", nilai: 16 },
  { bulan: "Sep", nilai: 12 },
  { bulan: "Okt", nilai: 18 },
  { bulan: "Nov", nilai: 7, aktif: true },
];

export const distribusiStatus = [
  { label: "Naskah Diterima", value: 4, color: "#2563EB" },
  { label: "Proses Editing", value: 2, color: "#7C3AED" },
  { label: "Pengajuan ISBN", value: 1, color: "#EA580C" },
  { label: "Proses Cetak", value: 1, color: "#0D9488" },
  { label: "Terbit", value: 2, color: "#16A34A" },
  { label: "Perlu Revisi", value: 1, color: "#DC2626" },
];

/* ------------------------------------------------------------------ */
/* Dashboard admin                                                     */
/* ------------------------------------------------------------------ */

export const adminStats = [
  { label: "Naskah Masuk Baru", value: 5, hint: "7 hari terakhir", icon: "inbox", tone: "blue" },
  { label: "Perlu Verifikasi", value: 4, hint: "Status Naskah Diterima", icon: "clipboard", tone: "slate" },
  { label: "Pembayaran Menunggu", value: 2, hint: "Perlu dikonfirmasi", icon: "wallet", tone: "amber" },
  { label: "Dalam Proses", value: 4, hint: "Editing, ISBN, Cetak", icon: "clock", tone: "violet" },
  { label: "Terbit Bulan Ini", value: 1, hint: "Nov 2026", icon: "book", tone: "green" },
];

export const distribusiPaket = [
  { label: "Paket Hemat", value: 2, color: "#F59E0B" },
  { label: "Paket Standar", value: 2, color: "#0284C7" },
  { label: "Paket Komplit", value: 1, color: "#059669" },
  { label: "Paket Konversi Buku", value: 2, color: "#C026D3" },
  { label: "Buku Kolaborasi", value: 3, color: "#0891B2" },
  { label: "Paket Profesional", value: 1, color: "#1E3A5F" },
];

/* ------------------------------------------------------------------ */
/* Data naskah seluruh panel                                           */
/* ------------------------------------------------------------------ */

export const semuaNaskah = [
  {
    kode: "LLT-2026-0011",
    judul: "Senja di Kota Lama: Kumpulan Puisi Mahasiswa",
    penulis: "Siti Nurhaliza Putri",
    institusi: "Universitas Diponegoro",
    paket: "Buku Kolaborasi",
    tanggal: "28 Nov 2026",
    status: "Naskah Diterima",
    pembayaran: "Menunggu",
    tahap: 1,
  },
  {
    kode: "LLT-2026-0010",
    judul: "Asesmen Autentik dalam Kurikulum Merdeka",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    institusi: "Universitas Negeri Yogyakarta",
    paket: "Paket Standar",
    tanggal: "28 Nov 2026",
    status: "Naskah Diterima",
    pembayaran: "Menunggu",
    tahap: 1,
  },
  {
    kode: "LLT-2026-0009",
    judul: "Pemrograman Web dengan JavaScript Modern",
    penulis: "Hendra Gunawan, S.Kom., M.T.",
    institusi: "Politeknik Negeri Semarang",
    paket: "Paket Hemat",
    tanggal: "27 Nov 2026",
    status: "Naskah Diterima",
    pembayaran: "Terkonfirmasi",
    tahap: 1,
  },
  {
    kode: "LLT-2026-0008",
    judul: "Kopi, Kata, dan Kota",
    penulis: "Andi Pratama",
    institusi: "Universitas Sanata Dharma",
    paket: "Buku Kolaborasi",
    tanggal: "26 Nov 2026",
    status: "Naskah Diterima",
    pembayaran: "Ditolak",
    tahap: 1,
  },
  {
    kode: "LLT-2026-0007",
    judul: "Cerita Rakyat Nusantara: Kisah dari Barat hingga Timur",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    institusi: "Universitas Negeri Yogyakarta",
    paket: "Buku Kolaborasi",
    tanggal: "24 Nov 2026",
    status: "Perlu Revisi",
    pembayaran: "Terkonfirmasi",
    tahap: 1,
  },
  {
    kode: "LLT-2026-0006",
    judul: "Literasi Digital untuk Guru Abad 21",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    institusi: "Universitas Negeri Yogyakarta",
    paket: "Paket Profesional",
    tanggal: "17 Nov 2026",
    status: "Proses Editing",
    pembayaran: "Terkonfirmasi",
    tahap: 2,
  },
  {
    kode: "LLT-2026-0005",
    judul: "Statistika Terapan untuk Penelitian Pendidikan",
    penulis: "Yulia Rahmawati, M.Si.",
    institusi: "Universitas Negeri Semarang",
    paket: "Paket Konversi Buku",
    tanggal: "11 Nov 2026",
    status: "Proses Editing",
    pembayaran: "Terkonfirmasi",
    tahap: 2,
  },
  {
    kode: "LLT-2026-0004",
    judul: "Kimia Dasar untuk SMA Kelas X",
    penulis: "Ahmad Fauzi, S.Pd.",
    institusi: "SMA Negeri 3 Semarang",
    paket: "Paket Hemat",
    tanggal: "4 Nov 2026",
    status: "Pengajuan ISBN",
    pembayaran: "Terkonfirmasi",
    tahap: 3,
  },
  {
    kode: "LLT-2026-0003",
    judul: "Strategi Pembelajaran Berdiferensiasi di Sekolah Dasar",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    institusi: "Universitas Negeri Yogyakarta",
    paket: "Paket Komplit",
    tanggal: "20 Okt 2026",
    status: "Proses Cetak",
    pembayaran: "Terkonfirmasi",
    tahap: 4,
  },
  {
    kode: "LLT-2026-0002",
    judul: "Dinamika Sosial Masyarakat Pesisir Jawa",
    penulis: "Prof. Dr. Bambang Wijayanto, M.Si.",
    institusi: "Universitas Gadjah Mada",
    paket: "Paket Konversi Buku",
    tanggal: "12 Sep 2026",
    status: "Terbit",
    pembayaran: "Terkonfirmasi",
    tahap: 5,
  },
  {
    kode: "LLT-2026-0001",
    judul: "Evaluasi Pembelajaran: Teori dan Praktik",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    institusi: "Universitas Negeri Yogyakarta",
    paket: "Paket Standar",
    tanggal: "31 Agu 2026",
    status: "Terbit",
    pembayaran: "Terkonfirmasi",
    tahap: 5,
  },
];

export const naskahTerbaru = semuaNaskah.slice(0, 5);

/* ------------------------------------------------------------------ */
/* Pembayaran                                                          */
/* ------------------------------------------------------------------ */

export const pembayaran = [
  {
    kode: "LLT-2026-0011",
    judul: "Senja di Kota Lama: Kumpulan Puisi Mahasiswa",
    penulis: "Siti Nurhaliza Putri",
    paket: "Buku Kolaborasi",
    jumlah: 450000,
    waktu: "28 Nov 2026, 23.29 WIB",
    bank: "Bank BRI",
    tujuan: "0669-01-001435-56-5",
    status: "Menunggu Konfirmasi",
  },
  {
    kode: "LLT-2026-0010",
    judul: "Asesmen Autentik dalam Kurikulum Merdeka",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    paket: "Paket Standar",
    jumlah: 750000,
    waktu: "28 Nov 2026, 15.30 WIB",
    bank: "Bank BRI",
    tujuan: "0669-01-001435-56-5",
    status: "Menunggu Konfirmasi",
  },
  {
    kode: "LLT-2026-0009",
    judul: "Pemrograman Web dengan JavaScript Modern",
    penulis: "Hendra Gunawan, S.Kom., M.T.",
    paket: "Paket Hemat",
    jumlah: 500000,
    waktu: "27 Nov 2026, 10.00 WIB",
    bank: "Bank BCA",
    tujuan: "1234567890",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0008",
    judul: "Kopi, Kata, dan Kota",
    penulis: "Andi Pratama",
    paket: "Buku Kolaborasi",
    jumlah: 150000,
    waktu: "26 Nov 2026, 21.10 WIB",
    bank: "Bank Mandiri",
    tujuan: "1370009876543",
    status: "Ditolak",
    alasan: "Foto bukti transfer buram dan nominal tidak terbaca.",
  },
  {
    kode: "LLT-2026-0007",
    judul: "Cerita Rakyat Nusantara: Kisah dari Barat hingga Timur",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    paket: "Buku Kolaborasi",
    jumlah: 600000,
    waktu: "24 Nov 2026, 09.50 WIB",
    bank: "Bank BNI",
    tujuan: "0987654321",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0006",
    judul: "Literasi Digital untuk Guru Abad 21",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    paket: "Paket Profesional",
    jumlah: 4000000,
    waktu: "17 Nov 2026, 13.15 WIB",
    bank: "Bank BRI",
    tujuan: "0669-01-001435-56-5",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0005",
    judul: "Statistika Terapan untuk Penelitian Pendidikan",
    penulis: "Yulia Rahmawati, M.Si.",
    paket: "Paket Konversi Buku",
    jumlah: 1450000,
    waktu: "11 Nov 2026, 08.40 WIB",
    bank: "Bank BCA",
    tujuan: "1234567890",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0004",
    judul: "Kimia Dasar untuk SMA Kelas X",
    penulis: "Ahmad Fauzi, S.Pd.",
    paket: "Paket Hemat",
    jumlah: 500000,
    waktu: "4 Nov 2026, 16.20 WIB",
    bank: "Bank BNI",
    tujuan: "0987654321",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0003",
    judul: "Strategi Pembelajaran Berdiferensiasi di Sekolah Dasar",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    paket: "Paket Komplit",
    jumlah: 1000000,
    waktu: "20 Okt 2026, 11.05 WIB",
    bank: "Bank BRI",
    tujuan: "0669-01-001435-56-5",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0002",
    judul: "Dinamika Sosial Masyarakat Pesisir Jawa",
    penulis: "Prof. Dr. Bambang Wijayanto, M.Si.",
    paket: "Paket Konversi Buku",
    jumlah: 1250000,
    waktu: "12 Sep 2026, 14.00 WIB",
    bank: "Bank Mandiri",
    tujuan: "1370009876543",
    status: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0001",
    judul: "Evaluasi Pembelajaran: Teori dan Praktik",
    penulis: "Dr. Rina Kartika Sari, M.Pd.",
    paket: "Paket Standar",
    jumlah: 750000,
    waktu: "31 Agu 2026, 09.30 WIB",
    bank: "Bank BCA",
    tujuan: "1234567890",
    status: "Terkonfirmasi",
  },
];

/* ------------------------------------------------------------------ */
/* Master data layanan                                                 */
/* ------------------------------------------------------------------ */

export const layananPenerbitan = [
  {
    id: 1,
    nama: "Paket Hemat",
    deskripsi:
      "Untuk penulis tunggal yang menulis 1 buku penuh dan siap menata naskahnya sendiri ke template penerbit. Pilihan paling terjangkau dengan benefit lengkap.",
    biaya: 500000,
    dipakai: 2,
    status: "Aktif",
  },
  {
    id: 2,
    nama: "Paket Standar",
    deskripsi:
      "Untuk penulis tunggal yang menulis 1 buku penuh tanpa perlu menata naskah ke template. Penerbit menyesuaikan naskah Anda ke template.",
    biaya: 750000,
    dipakai: 2,
    status: "Aktif",
  },
  {
    id: 3,
    nama: "Paket Komplit",
    deskripsi:
      "Untuk 1–3 penulis yang ingin terima beres. Tidak perlu memikirkan parafrase, cek Turnitin, maupun template — cukup serahkan naskah.",
    biaya: 1000000,
    dipakai: 1,
    status: "Aktif",
  },
  {
    id: 4,
    nama: "Paket Konversi Buku",
    deskripsi:
      "Ubah karya ilmiah Anda menjadi buku ber-ISBN. Pilih harga tanpa HAKI, atau Special Price yang sudah termasuk HAKI.",
    biaya: 1250000,
    dipakai: 2,
    status: "Aktif",
  },
  {
    id: 5,
    nama: "Buku Kolaborasi",
    deskripsi:
      "Buku ditulis oleh beberapa penulis. Satu penulis menulis satu bab, dan boleh menulis lebih dari satu bab. Bab pertama Rp 300.000, bab berikutnya Rp 150.000 per bab.",
    biaya: 150000,
    dipakai: 3,
    status: "Aktif",
  },
  {
    id: 6,
    nama: "Paket Profesional",
    deskripsi:
      "Untuk 1–3 penulis yang hanya memiliki ide atau topik. Tim penerbit menyelesaikan penulisan 1 buku penuh, sudah termasuk HAKI, ISBN, dan benefit lainnya.",
    biaya: 4000000,
    dipakai: 1,
    status: "Aktif",
  },
  {
    id: 7,
    nama: "Pengurusan ISBN & HAKI",
    deskripsi:
      "Pengurusan ISBN dan pendaftaran HAKI untuk naskah yang sudah siap terbit dari penerbit lain.",
    biaya: 350000,
    dipakai: 0,
    status: "Nonaktif",
  },
  {
    id: 8,
    nama: "Penerbitan Jurnal",
    deskripsi:
      "Layanan tata letak dan penerbitan jurnal ilmiah berkala untuk program studi dan lembaga penelitian.",
    biaya: 1500000,
    dipakai: 0,
    status: "Aktif",
  },
];

/* ------------------------------------------------------------------ */
/* Master status naskah                                                */
/* ------------------------------------------------------------------ */

export const statusTahapan = [
  {
    id: 1,
    nama: "Naskah Diterima",
    deskripsi: "Pemesanan dan berkas diterima sistem.",
    terhubung: true,
  },
  {
    id: 2,
    nama: "Verifikasi Kelengkapan",
    deskripsi: "Admin memeriksa kelengkapan berkas dan pembayaran.",
    terhubung: false,
  },
  {
    id: 3,
    nama: "Proses Editing",
    deskripsi: "Penyuntingan bahasa, isi, dan tata letak.",
    terhubung: true,
  },
  {
    id: 4,
    nama: "Layout & Desain",
    deskripsi: "Penataan halaman A5 dan desain sampul.",
    terhubung: false,
  },
  {
    id: 5,
    nama: "Pengajuan ISBN",
    deskripsi: "Pengajuan ISBN (dan HAKI bila termasuk paket) ke Perpusnas.",
    terhubung: true,
  },
  {
    id: 6,
    nama: "Proses Cetak",
    deskripsi: "Naskah final dicetak dan dijilid.",
    terhubung: true,
  },
  {
    id: 7,
    nama: "Terbit",
    deskripsi: "Buku telah terbit dan dikirim ke penulis.",
    terhubung: true,
  },
];

/* ------------------------------------------------------------------ */
/* Log aktivitas                                                       */
/* ------------------------------------------------------------------ */

export const logAktivitas = [
  { id: 1, tanggal: "28 Nov 2026", jam: "23.29 WIB", pengguna: "Siti Nurhaliza Putri", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0011", detail: "Buku Kolaborasi · 2 bab" },
  { id: 2, tanggal: "28 Nov 2026", jam: "15.50 WIB", pengguna: "Dr. Rina Kartika Sari, M.Pd.", role: "penulis", aksi: "Login", objek: "Akun penulis", detail: "Login berhasil" },
  { id: 3, tanggal: "28 Nov 2026", jam: "15.30 WIB", pengguna: "Dr. Rina Kartika Sari, M.Pd.", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0010", detail: "Paket Standar" },
  { id: 4, tanggal: "28 Nov 2026", jam: "10.00 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Konfirmasi Pembayaran", objek: "LLT-2026-0009", detail: "Rp 500.000" },
  { id: 5, tanggal: "28 Nov 2026", jam: "09.30 WIB", pengguna: "Ir. Bayu Setiawan, M.M.", role: "super_admin", aksi: "Ubah Pengaturan", objek: "Pengaturan Sistem", detail: "Batas unggah bukti transfer 5 MB" },
  { id: 6, tanggal: "27 Nov 2026", jam: "08.30 WIB", pengguna: "Hendra Gunawan, S.Kom., M.T.", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0009", detail: "Paket Hemat" },
  { id: 7, tanggal: "26 Nov 2026", jam: "21.10 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Tolak Pembayaran", objek: "LLT-2026-0008", detail: "Foto bukti transfer buram" },
  { id: 8, tanggal: "26 Nov 2026", jam: "14.20 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Perbarui Status", objek: "LLT-2026-0004", detail: "Proses Editing → Pengajuan ISBN" },
  { id: 9, tanggal: "25 Nov 2026", jam: "10.15 WIB", pengguna: "Ir. Bayu Setiawan, M.M.", role: "super_admin", aksi: "Tandai Revisi", objek: "LLT-2026-0007", detail: "Bab belum lengkap, daftar pustaka belum APA 7" },
  { id: 10, tanggal: "25 Nov 2026", jam: "09.50 WIB", pengguna: "Andi Pratama", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0008", detail: "Buku Kolaborasi · 1 bab" },
  { id: 11, tanggal: "24 Nov 2026", jam: "16.40 WIB", pengguna: "Dr. Rina Kartika Sari, M.Pd.", role: "penulis", aksi: "Unggah Revisi", objek: "LLT-2026-0007", detail: "Bab 4 diperbaiki" },
  { id: 12, tanggal: "24 Nov 2026", jam: "11.20 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Konfirmasi Pembayaran", objek: "LLT-2026-0007", detail: "Rp 600.000" },
  { id: 13, tanggal: "23 Nov 2026", jam: "13.05 WIB", pengguna: "Ir. Bayu Setiawan, M.M.", role: "super_admin", aksi: "Tambah Pengguna", objek: "Akun penulis", detail: "Yulia Rahmawati, M.Si." },
  { id: 14, tanggal: "22 Nov 2026", jam: "09.15 WIB", pengguna: "Yulia Rahmawati, M.Si.", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0005", detail: "Paket Konversi Buku" },
  { id: 15, tanggal: "20 Nov 2026", jam: "14.30 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Ubah Layanan", objek: "Layanan Penerbitan", detail: "Biaya Paket Komplit Rp 1.000.000" },
  { id: 16, tanggal: "19 Nov 2026", jam: "10.00 WIB", pengguna: "Ir. Bayu Setiawan, M.M.", role: "super_admin", aksi: "Kirim Notifikasi", objek: "LLT-2026-0006", detail: "Status menjadi Proses Editing" },
  { id: 17, tanggal: "17 Nov 2026", jam: "08.45 WIB", pengguna: "Dr. Rina Kartika Sari, M.Pd.", role: "penulis", aksi: "Login", objek: "Akun penulis", detail: "Login berhasil" },
  { id: 18, tanggal: "15 Nov 2026", jam: "16.20 WIB", pengguna: "Ahmad Fauzi, S.Pd.", role: "penulis", aksi: "Buat Pesanan", objek: "LLT-2026-0004", detail: "Paket Hemat" },
  { id: 19, tanggal: "12 Nov 2026", jam: "11.10 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Konfirmasi Pembayaran", objek: "LLT-2026-0005", detail: "Rp 1.450.000" },
  { id: 20, tanggal: "10 Nov 2026", jam: "09.00 WIB", pengguna: "Ir. Bayu Setiawan, M.M.", role: "super_admin", aksi: "Nonaktifkan Layanan", objek: "Layanan Penerbitan", detail: "Pengurusan ISBN & HAKI" },
  { id: 21, tanggal: "4 Nov 2026", jam: "13.25 WIB", pengguna: "Dewi Anggraini", role: "admin", aksi: "Perbarui Status", objek: "LLT-2026-0003", detail: "Pengajuan ISBN → Proses Cetak" },
];

/* ------------------------------------------------------------------ */
/* Template notifikasi                                                 */
/* ------------------------------------------------------------------ */

export const templateNotifikasi = [
  {
    id: "verifikasi-akun",
    nama: "Verifikasi Akun",
    deskripsi: "Dikirim setelah penulis mendaftar.",
    jenis: "email",
    diperbarui: "30 Okt 2026",
    subjek: "Verifikasi akun {nama_penulis}",
    isi: "Halo {nama_penulis}, terima kasih telah mendaftar di {nama_cv}. Klik tautan verifikasi di email ini untuk mengaktifkan akun Anda. Tim {nama_cv}",
  },
  {
    id: "reset-password",
    nama: "Reset Password",
    deskripsi: "Dikirim saat pengguna meminta tautan reset kata sandi.",
    jenis: "email",
    diperbarui: "30 Okt 2026",
    subjek: "Reset kata sandi akun {nama_penulis}",
    isi: "Halo {nama_penulis}, kami menerima permintaan reset kata sandi. Tautan ini berlaku 30 menit. Abaikan email ini jika Anda tidak meminta reset. Tim {nama_cv}",
  },
  {
    id: "status-naskah",
    nama: "Perubahan Status Naskah",
    deskripsi: "Dikirim setiap kali status naskah diperbarui.",
    jenis: "email",
    diperbarui: "17 Nov 2026",
    subjek: "Status naskah {kode_pesanan} diperbarui menjadi {status_baru}",
    isi: "Halo {nama_penulis}, status naskah \"{judul_naskah}\" ({kode_pesanan}) kini {status_baru}. Catatan admin: {catatan}. Pantau perkembangannya di dashboard penulis. Tim {nama_cv}",
  },
  {
    id: "konfirmasi-pembayaran",
    nama: "Konfirmasi Pembayaran",
    deskripsi: "Dikirim saat pembayaran dikonfirmasi atau ditolak.",
    jenis: "sistem",
    diperbarui: "15 Okt 2026",
    subjek: "Pembayaran {kode_pesanan} telah dikonfirmasi",
    isi: "Halo {nama_penulis}, pembayaran untuk naskah \"{judul_naskah}\" ({kode_pesanan}) telah kami konfirmasi. Terima kasih. Tim {nama_cv}",
  },
];

export const variabelNotifikasi = [
  "{nama_penulis}",
  "{judul_naskah}",
  "{kode_pesanan}",
  "{status_baru}",
  "{catatan}",
  "{nama_cv}",
];

/* ------------------------------------------------------------------ */
/* Pengaturan sistem                                                   */
/* ------------------------------------------------------------------ */

export const pengaturanSistem = {
  namaCV: "CV. Literasi Langsung Terbit",
  logo: "logo-langsung-terbit.png",
  email: "naskah@literasilangsungterbit.id",
  wa1: "0838-9236-3757",
  wa2: "0838-9236-3731",
  alamat: "Jl. Kaliurang Km 7,5 No. 12, Sleman, D.I. Yogyakarta 55581",
  bank: "Bank BRI",
  rekening: "0669-01-001435-56-5",
  atasNama: "CV Literasi Langsung Terbit",
  maxNaskah: 20,
  formatNaskah: ["PDF", "DOC", "DOCX"],
  maxBukti: 5,
  formatBukti: ["JPG", "PNG"],
  tokenReset: 30,
};

/* ------------------------------------------------------------------ */
/* Rekap & laporan                                                     */
/* ------------------------------------------------------------------ */

export const rekapPendapatan = [
  { label: "Paket Hemat", value: 1000000 },
  { label: "Paket Standar", value: 750000 },
  { label: "Paket Komplit", value: 2700000 },
  { label: "Paket Konversi Buku", value: 600000 },
  { label: "Buku Kolaborasi", value: 1000000 },
  { label: "Paket Profesional", value: 4000000 },
];

export const rekapTotalPendapatan = 10050000;

/* ------------------------------------------------------------------ */
/* Dashboard super admin                                               */
/* ------------------------------------------------------------------ */

export const superAdminStats = [
  { label: "Total Naskah", value: 11, hint: "Semua penulis", icon: "book", tone: "blue" },
  { label: "Naskah Masuk Bulan Ini", value: 8, hint: "Nov 2026", icon: "inbox", tone: "blue" },
  { label: "Dalam Proses", value: 9, hint: "Termasuk perlu revisi", icon: "clock", tone: "violet" },
  { label: "Naskah Terbit", value: 2, hint: "Sepanjang waktu", icon: "check", tone: "green" },
  { label: "Total Penulis", value: 9, hint: "8 aktif", icon: "users", tone: "slate" },
  { label: "Total Admin", value: 3, hint: "Termasuk 2 super admin", icon: "user", tone: "amber" },
  { label: "Pembayaran Menunggu", value: 2, hint: "Perlu dikonfirmasi", icon: "wallet", tone: "amber" },
  { label: "Perlu Perhatian", value: 4, hint: "Naskah/pembayaran tertunda", icon: "alert", tone: "red" },
];

export const aktivitasTerbaru = [
  {
    nama: "Ir. Bayu Setiawan, M.M.",
    aksi: "Login akun super admin",
    role: "super_admin",
    waktu: "Baru saja",
  },
  {
    nama: "Siti Nurhaliza Putri",
    aksi: "Buat pesanan LLT-2026-0011",
    detail: "Buku Kolaborasi · 2 bab",
    role: "penulis",
    waktu: "15 jam lalu",
  },
  {
    nama: "Siti Nurhaliza Putri",
    aksi: "Login akun penulis",
    role: "penulis",
    waktu: "15 jam lalu",
  },
  {
    nama: "Dr. Rina Kartika Sari, M.Pd.",
    aksi: "Buat pesanan LLT-2026-0010",
    detail: "Paket Standar",
    role: "penulis",
    waktu: "1 hari lalu",
  },
  {
    nama: "Dewi Anggraini",
    aksi: "Konfirmasi pembayaran LLT-2026-0009",
    detail: "Rp 500.000",
    role: "admin",
    waktu: "1 hari lalu",
  },
  {
    nama: "Ir. Bayu Setiawan, M.M.",
    aksi: "Ubah pengaturan sistem",
    detail: "Batas unggah bukti transfer 5 MB",
    role: "super_admin",
    waktu: "1 hari lalu",
  },
];

export const perluPerhatian = [
  {
    judul: "Proses editing tanpa pembaruan",
    kode: "LLT-2026-0005",
    naskah: "Statistika Terapan untuk Penelitian Pendidikan",
    umur: "16 hari",
    tone: "red",
  },
  {
    judul: "Revisi belum dikirim penulis",
    kode: "LLT-2026-0007",
    naskah: "Cerita Rakyat Nusantara: Kisah dari Barat hingga Timur",
    umur: "4 hari",
    tone: "amber",
  },
  {
    judul: "Bukti ditolak, belum diunggah ulang",
    kode: "LLT-2026-0008",
    naskah: "Kopi, Kata, dan Kota",
    umur: "3 hari",
    tone: "amber",
  },
  {
    judul: "Lunas, menunggu verifikasi naskah",
    kode: "LLT-2026-0009",
    naskah: "Pemrograman Web dengan JavaScript Modern",
    umur: "1 hari",
    tone: "red",
  },
];
