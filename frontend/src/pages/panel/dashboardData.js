/**
 * Data statis panel admin & super admin.
 *
 * Seluruh data dinamis (naskah, pembayaran, layanan, status, pengguna, log,
 * template, dan ringkasan dashboard) kini diambil dari API backend melalui
 * helper pada `src/lib/admin.js`. Berkas ini hanya menyisakan konstanta yang
 * memang statis di sisi UI.
 */

/** Variabel yang didukung oleh template notifikasi/email. */
export const variabelNotifikasi = [
  "{nama_penulis}",
  "{judul_naskah}",
  "{kode_pesanan}",
  "{status_baru}",
  "{catatan}",
  "{nama_cv}",
];

/**
 * Nilai awal form Pengaturan Sistem sebelum data dari
 * `GET /api/pengaturan` selesai dimuat.
 */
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
