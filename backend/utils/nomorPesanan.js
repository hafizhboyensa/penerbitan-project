import pool from "../config/db.js";

/**
 * Membuat kode pesanan unik: LLT-2026-0001.
 * Sequence dibuat oleh migration dan aman dipakai bersamaan oleh banyak request.
 */
export const buatKodePesanan = async (client = pool) => {
  const hasil = await client.query("SELECT nextval('naskah_kode_seq') AS nomor");
  const tahun = new Date().getFullYear();
  const urutan = String(hasil.rows[0].nomor).padStart(4, "0");
  return `LLT-${tahun}-${urutan}`;
};

export default buatKodePesanan;
