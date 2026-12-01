import pool from "../config/db.js";

/**
 * Mencatat aksi penting ke tabel log_aktivitas.
 * Gunakan client transaksi jika aksi berjalan di dalam transaksi.
 */
export const catatLog = async (
  { id_pengguna = null, role = null, aksi, objek = null, detail = null },
  client = pool
) => {
  if (!aksi) return null;

  const hasil = await client.query(
    `INSERT INTO log_aktivitas (id_pengguna, role, aksi, objek, detail, created_at)
     VALUES ($1, $2, $3, $4, $5, now())
     RETURNING *`,
    [id_pengguna, role, aksi, objek, detail]
  );

  return hasil.rows[0];
};

export default catatLog;
