/**
 * Data contoh untuk area penulis.
 * TODO: ganti dengan hasil API saat endpoint naskah/paket/profil tersedia.
 */

export const TAHAP = [
  "Naskah Diterima",
  "Proses Editing",
  "Pengajuan ISBN",
  "Proses Cetak",
  "Terbit",
];

export const naskahSaya = [
  {
    kode: "LLT-2026-0010",
    judul: "Asesmen Autentik dalam Kurikulum Merdeka",
    tanggal: "26 Nov 2026",
    paket: "Paket Standar",
    tahap: 1,
    status: "Naskah Diterima",
    pembayaran: "Menunggu",
  },
  {
    kode: "LLT-2026-0007",
    judul: "Cerita Rakyat Nusantara: Kisah dari Barat hingga Timur",
    tanggal: "22 Nov 2026",
    paket: "Buku Kolaborasi",
    tahap: 1,
    status: "Perlu Revisi",
    pembayaran: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0006",
    judul: "Literasi Digital untuk Guru Abad 21",
    tanggal: "15 Nov 2026",
    paket: "Paket Profesional",
    tahap: 2,
    status: "Proses Editing",
    pembayaran: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0003",
    judul: "Strategi Pembelajaran Berdiferensiasi di Sekolah Dasar",
    tanggal: "18 Okt 2026",
    paket: "Paket Komplit",
    tahap: 4,
    status: "Proses Cetak",
    pembayaran: "Terkonfirmasi",
  },
  {
    kode: "LLT-2026-0001",
    judul: "Evaluasi Pembelajaran: Teori dan Praktik",
    tanggal: "31 Agu 2026",
    paket: "Paket Standar",
    tahap: 5,
    status: "Terbit",
    pembayaran: "Terkonfirmasi",
  },
];

export const notifikasiPenulis = [
  {
    id: 1,
    jenis: "diterima",
    judul: "Naskah Anda sudah kami terima",
    isi: "Pemesanan LLT-2026-0010 “Asesmen Autentik dalam Kurikulum Merdeka” berhasil dikirim. Pembayaran akan dikonfirmasi maks. 1×24 jam kerja.",
    waktu: "9 jam lalu",
    belumDibaca: true,
  },
  {
    id: 2,
    jenis: "revisi",
    judul: "Naskah Anda perlu revisi",
    isi: "Admin meminta perbaikan pada “Cerita Rakyat Nusantara: Kisah dari Barat hingga Timur”: bab “Kisah Si Pitung dari Betawi” belum ada dan daftar pustaka belum sesuai APA 7.",
    waktu: "3 hari lalu",
    belumDibaca: true,
  },
  {
    id: 3,
    jenis: "pembayaran",
    judul: "Pembayaran terkonfirmasi",
    isi: "Pembayaran Rp 600.000 untuk LLT-2026-0007 telah kami konfirmasi. Terima kasih!",
    waktu: "4 hari lalu",
    belumDibaca: true,
  },
  {
    id: 4,
    jenis: "cetak",
    judul: "Status naskah diperbarui menjadi Proses Cetak",
    isi: "“Strategi Pembelajaran Berdiferensiasi di Sekolah Dasar” kini masuk tahap cetak. Estimasi selesai 10 hari kerja.",
    waktu: "5 hari lalu",
    belumDibaca: false,
  },
  {
    id: 5,
    jenis: "editing",
    judul: "Status naskah diperbarui menjadi Proses Editing",
    isi: "Ide “Literasi Digital untuk Guru Abad 21” disetujui. Tim penulis penerbit mulai menyusun naskah.",
    waktu: "19 Nov 2026",
    belumDibaca: false,
  },
  {
    id: 6,
    jenis: "terbit",
    judul: "Selamat! Naskah Anda telah terbit",
    isi: "“Evaluasi Pembelajaran: Teori dan Praktik” resmi terbit. 2 buku fisik sedang dikirim ke alamat Anda.",
    waktu: "10 Okt 2026",
    belumDibaca: false,
  },
];

export const paketPenerbitan = [
  {
    id: 1,
    label: "Paket 1",
    nama: "Paket Hemat",
    harga: "Rp 500.000",
    hargaAngka: 500000,
    catatan: "Sudah termasuk ISBN",
    deskripsi:
      "Tulis full 1 buku (maks. 1 penulis). Naskah wajib memakai template penerbit dan lolos Turnitin maks. 30%.",
    penulis: "Maks. 1 penulis",
    haki: false,
    badge: "Terlaris · Hot Sale",
    aksen: "bg-amber-500",
    fitur: ["Full 1 buku", "Wajib template penerbit", "Turnitin maks. 30%", "Sudah termasuk ISBN"],
  },
  {
    id: 2,
    label: "Paket 2",
    nama: "Paket Standar",
    harga: "Rp 750.000",
    hargaAngka: 750000,
    catatan: "Sudah termasuk ISBN",
    deskripsi:
      "Tulis full 1 buku (maks. 1 penulis). Template dikerjakan penerbit; naskah wajib lolos Turnitin maks. 30%.",
    penulis: "Maks. 1 penulis",
    haki: false,
    badge: null,
    aksen: "bg-sky-600",
    fitur: ["Full 1 buku", "Template oleh penerbit", "Turnitin maks. 30%", "Sudah termasuk ISBN"],
  },
  {
    id: 3,
    label: "Paket 3",
    nama: "Paket Komplit",
    harga: "Rp 1.000.000",
    hargaAngka: 1000000,
    catatan: "Sudah termasuk ISBN",
    deskripsi:
      "Tulis full 1 buku (maks. 3 penulis). Terima beres: parafrase, Turnitin, dan template dikerjakan penerbit.",
    penulis: "Maks. 3 penulis",
    haki: false,
    badge: null,
    aksen: "bg-emerald-600",
    fitur: ["Full 1 buku", "Parafrase & Turnitin", "Template oleh penerbit", "Sudah termasuk ISBN"],
  },
  {
    id: 4,
    label: "Paket 4",
    nama: "Paket Konversi Buku",
    harga: "Rp 1.250.000",
    hargaAngka: 1250000,
    catatan: "Special Price + HAKI Rp 1.450.000",
    deskripsi:
      "Konversi skripsi/tesis/disertasi/laporan penelitian (maks. 3 penulis) menjadi buku ber-ISBN.",
    penulis: "Maks. 3 penulis",
    haki: false,
    badge: null,
    aksen: "bg-fuchsia-600",
    fitur: ["Karya ilmiah", "Dikonversi jadi buku", "Buku ber-ISBN", "Opsi HAKI +Rp 200.000"],
  },
  {
    id: 5,
    label: "Paket 5",
    nama: "Buku Kolaborasi",
    harga: "Rp 150.000 / bab",
    hargaAngka: 150000,
    catatan: "Bab 1 Rp 300.000 · bab berikutnya Rp 150.000",
    deskripsi:
      "Buku ditulis bersama. Satu penulis satu bab, dan boleh menulis lebih dari satu bab.",
    penulis: "1 penulis per bab",
    haki: false,
    badge: null,
    aksen: "bg-cyan-600",
    perBab: true,
    fitur: ["1 penulis 1 bab", "Boleh lebih dari 1 bab", "Bab 1 Rp 300.000", "Bab berikutnya Rp 150.000"],
  },
  {
    id: 6,
    label: "Paket 6",
    nama: "Paket Profesional",
    harga: "Rp 4.000.000",
    hargaAngka: 4000000,
    catatan: "Sudah termasuk HAKI & ISBN",
    deskripsi:
      "Cukup berikan ide/topik (maks. 3 penulis). Penerbit menulis full 1 buku, termasuk HAKI & ISBN.",
    penulis: "Maks. 3 penulis",
    haki: true,
    badge: "Terima Beres",
    aksen: "bg-navy-700",
    fitur: ["Cukup ide/topik", "Penerbit menulis full buku", "Termasuk HAKI", "Termasuk ISBN"],
  },
];

export const profilPenulis = {
  institusi: "Universitas Negeri Yogyakarta",
  bergabung: "13 Mei 2026",
};
