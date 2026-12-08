/** Contoh data untuk pratinjau template notifikasi/email. */
export const CONTOH = {
  "{nama_penulis}": "Dr. Rina Kartika Sari, M.Pd.",
  "{judul_naskah}": "Asesmen Autentik dalam Kurikulum Merdeka",
  "{kode_pesanan}": "LLT-2026-0010",
  "{status_baru}": "Proses Editing",
  "{catatan}": "Berkas sudah lengkap, naskah masuk penyuntingan.",
  "{nama_cv}": "CV. Literasi Langsung Terbit",
};

export const gantiContoh = (teks = "") =>
  Object.entries(CONTOH).reduce((hasil, [kunci, nilai]) => hasil.split(kunci).join(nilai), teks);
