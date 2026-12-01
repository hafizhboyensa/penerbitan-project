/**
 * Membersihkan sisa data uji Fase 5 (logo uji) dan memulihkan pengaturan
 * ke nilai seed. Aman dijalankan berulang.
 */
import fs from "node:fs";
import pool from "../config/db.js";
import { pathAbsolutUpload } from "../utils/file.js";

const SEED = {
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

const jalankan = async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const ada = await client.query(
      "SELECT nilai FROM pengaturan_sistem WHERE kunci = 'umum' LIMIT 1"
    );
    const nilai = ada.rows[0]?.nilai ?? {};

    // Hapus berkas logo uji dari disk.
    if (nilai.logo_file) {
      try {
        const absolut = pathAbsolutUpload(nilai.logo_file);
        fs.unlinkSync(absolut);
        console.log(`logo uji dihapus: ${nilai.logo_file}`);
      } catch (err) {
        console.log(`logo tidak dapat dihapus: ${err.code ?? err.message}`);
      }
    }

    await client.query(
      `UPDATE pengaturan_sistem
       SET nilai = $1::jsonb, updated_at = now()
       WHERE kunci = 'umum'`,
      [JSON.stringify(SEED)]
    );
    console.log("pengaturan dipulihkan ke nilai seed");

    const log = await client.query(
      `DELETE FROM log_aktivitas WHERE detail LIKE '%Perbarui logo%'
         OR detail LIKE '%Perbarui:%' RETURNING id_log`
    );
    console.log(`log uji pengaturan dihapus: ${log.rowCount}`);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
};

jalankan().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
