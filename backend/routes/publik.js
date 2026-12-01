import fs from "node:fs";
import express from "express";
import pool from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { pathAbsolutUpload } from "../utils/file.js";

const router = express.Router();

/** Daftar layanan penerbitan yang aktif untuk landing page dan form pesanan. */
router.get(
  "/layanan",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `SELECT id_layanan, nama_layanan, deskripsi, biaya, satuan,
              biaya_pertama, maks_penulis, termasuk_haki, urutan
       FROM layanan_penerbitan
       WHERE aktif = true
       ORDER BY COALESCE(urutan, 999), id_layanan`
    );

    res.json({
      layanan: hasil.rows.map((row) => ({
        id_layanan: row.id_layanan,
        nama_layanan: row.nama_layanan,
        deskripsi: row.deskripsi,
        biaya: Number(row.biaya ?? 0),
        satuan: row.satuan ?? "paket",
        biaya_pertama:
          row.biaya_pertama === null ? null : Number(row.biaya_pertama),
        maks_penulis: row.maks_penulis,
        termasuk_haki: row.termasuk_haki,
        urutan: row.urutan,
      })),
    });
  })
);

/**
 * Semua status naskah. `terhubung=true` dipakai sebagai tahap pipeline utama,
 * sedangkan status lain tetap ditampilkan sebagai status khusus/revisi.
 */
router.get(
  "/status-naskah",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `SELECT id_status, nama_status, urutan, deskripsi, terhubung
       FROM status_naskah
       ORDER BY COALESCE(urutan, 999), id_status`
    );

    res.json({
      status: hasil.rows.map((row) => ({
        id_status: row.id_status,
        nama_status: row.nama_status,
        urutan: row.urutan,
        deskripsi: row.deskripsi,
        terhubung: row.terhubung,
      })),
    });
  })
);

/** Pengaturan publik yang dibutuhkan form pesanan (bank, kontak, batas file). */
router.get(
  "/pengaturan",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      "SELECT nilai FROM pengaturan_sistem WHERE kunci = 'umum' LIMIT 1"
    );

    const nilai = hasil.rows[0]?.nilai ?? {};
    // Jangan bocorkan path internal; cukup tandai apakah logo tersedia.
    const { logo_file: logoFile, logo_diperbarui: logoDiperbarui, ...publik } = nilai;

    // Hanya anggap ada bila berkasnya benar-benar tersedia di disk,
    // agar UI tidak menampilkan gambar rusak.
    let adaLogo = false;
    if (logoFile) {
      try {
        await fs.promises.access(pathAbsolutUpload(logoFile), fs.constants.R_OK);
        adaLogo = true;
      } catch {
        adaLogo = false;
      }
    }

    res.json({
      pengaturan: {
        ...publik,
        logo_diperbarui: adaLogo ? logoDiperbarui ?? null : null,
        logo_url: adaLogo ? "/api/pengaturan/logo" : null,
      },
    });
  })
);

/**
 * Logo penerbit bersifat publik (dipakai navbar & landing page), tetapi
 * tetap disajikan lewat route agar folder upload tidak terbuka langsung.
 */
router.get(
  "/pengaturan/logo",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      "SELECT nilai FROM pengaturan_sistem WHERE kunci = 'umum' LIMIT 1"
    );

    const relatif = hasil.rows[0]?.nilai?.logo_file;
    if (!relatif) return res.status(404).json({ message: "Logo belum diunggah" });

    const absolut = pathAbsolutUpload(relatif);

    try {
      await fs.promises.access(absolut, fs.constants.R_OK);
    } catch {
      return res.status(404).json({ message: "Berkas logo tidak ditemukan" });
    }

    res.setHeader("Cache-Control", "public, max-age=300");
    return res.sendFile(absolut);
  })
);

export default router;
