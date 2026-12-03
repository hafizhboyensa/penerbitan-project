import fs from "node:fs";
import path from "node:path";
import express from "express";
import pool from "../config/db.js";
import env from "../config/env.js";
import { protect, authorize } from "../middleware/auth.js";
import { uploadPesananFields } from "../middleware/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, notFound } from "../utils/AppError.js";
import { buatKodePesanan } from "../utils/nomorPesanan.js";
import { buatNotifikasi } from "../utils/notifikasi.js";
import { catatLog } from "../utils/audit.js";
import {
  hapusFileUpload,
  pathAbsolutUpload,
  pathRelatifUpload,
} from "../utils/file.js";
import { escapeLike, keInteger, teks } from "../utils/validasi.js";

const router = express.Router();

router.use(protect, authorize("penulis"));

const STATUS_AWAL = "Naskah Diterima";

const keBoolean = (nilai) =>
  ["true", "1", "on", "ya"].includes(String(nilai ?? "").toLowerCase());

const hitungTotalBiaya = (layanan, jumlahBab) => {
  const biaya = Number(layanan.biaya ?? 0);

  if (layanan.satuan === "bab") {
    const biayaPertama =
      layanan.biaya_pertama === null ? biaya : Number(layanan.biaya_pertama);
    return biayaPertama + Math.max(0, jumlahBab - 1) * biaya;
  }

  return biaya;
};

const serializeNaskah = (row) => ({
  id_naskah: row.id_naskah,
  kode_pesanan: row.kode_pesanan,
  judul: row.judul,
  institusi_asal: row.institusi_asal,
  tanggal_pesan: row.tanggal_pesan,
  jumlah_penulis: row.jumlah_penulis,
  jumlah_bab: row.jumlah_bab,
  turnitin_lolos: row.turnitin_lolos,
  template_penerbit: row.template_penerbit,
  opsi_haki: row.opsi_haki,
  catatan_penulis: row.catatan_penulis,
  catatan_revisi: row.catatan_revisi,
  berkas_url: row.file
    ? `/api/penulis/naskah/${row.id_naskah}/berkas`
    : null,
  layanan: row.id_layanan
    ? {
        id_layanan: row.id_layanan,
        nama: row.layanan_nama,
        biaya: Number(row.layanan_biaya ?? 0),
        satuan: row.layanan_satuan,
        biaya_pertama:
          row.layanan_biaya_pertama === null
            ? null
            : Number(row.layanan_biaya_pertama),
        maks_penulis: row.layanan_maks_penulis,
        termasuk_haki: row.layanan_termasuk_haki,
      }
    : null,
  status: row.id_status
    ? {
        id_status: row.id_status,
        nama: row.status_nama,
        urutan: row.status_urutan,
      }
    : null,
  pembayaran: row.id_pembayaran
    ? {
        id_pembayaran: row.id_pembayaran,
        status: row.pembayaran_status,
        jumlah: Number(row.pembayaran_jumlah ?? 0),
        bukti_url: row.pembayaran_bukti
          ? `/api/penulis/naskah/${row.id_naskah}/bukti`
          : null,
        tanggal_unggah: row.pembayaran_tanggal_unggah,
      }
    : null,
});

const SELECT_NASKAH = `
  SELECT n.id_naskah, n.kode_pesanan, n.judul, n.institusi_asal, n.file,
         n.catatan_revisi, n.tanggal_pesan, n.jumlah_penulis, n.jumlah_bab,
         n.turnitin_lolos, n.template_penerbit, n.opsi_haki, n.catatan_penulis,
         n.id_layanan, l.nama_layanan AS layanan_nama,
         l.biaya AS layanan_biaya, l.satuan AS layanan_satuan,
         l.biaya_pertama AS layanan_biaya_pertama,
         l.maks_penulis AS layanan_maks_penulis,
         l.termasuk_haki AS layanan_termasuk_haki,
         n.id_status, s.nama_status AS status_nama, s.urutan AS status_urutan,
         p.id_pembayaran, p.status_pembayaran AS pembayaran_status,
         p.jumlah AS pembayaran_jumlah, p.bukti_transfer AS pembayaran_bukti,
         p.tanggal_unggah AS pembayaran_tanggal_unggah
  FROM naskah n
  LEFT JOIN layanan_penerbitan l ON l.id_layanan = n.id_layanan
  LEFT JOIN status_naskah s ON s.id_status = n.id_status
  LEFT JOIN LATERAL (
    SELECT id_pembayaran, status_pembayaran, jumlah, bukti_transfer, tanggal_unggah
    FROM pembayaran
    WHERE id_naskah = n.id_naskah
    ORDER BY id_pembayaran DESC
    LIMIT 1
  ) p ON true
`;

const ambilDetailNaskah = async (idNaskah, idPenulis) => {
  const utama = await pool.query(
    `${SELECT_NASKAH}
     WHERE n.id_naskah = $1::integer
       AND n.id_penulis = $2::integer
       AND n.dihapus_pada IS NULL
     LIMIT 1`,
    [idNaskah, idPenulis]
  );

  if (utama.rows.length === 0) return null;

  const [riwayat, pembayaran] = await Promise.all([
    pool.query(
      `SELECT r.id_riwayat, r.id_status, s.nama_status, s.urutan,
              r.catatan, r.waktu_perubahan
       FROM riwayat_status r
       LEFT JOIN status_naskah s ON s.id_status = r.id_status
       WHERE r.id_naskah = $1::integer
       ORDER BY r.waktu_perubahan ASC NULLS FIRST, r.id_riwayat ASC`,
      [idNaskah]
    ),
    pool.query(
      `SELECT id_pembayaran, jumlah, status_pembayaran, bukti_transfer,
              tanggal_unggah, tanggal_konfirmasi, catatan_admin,
              bank_asal, nama_pengirim
       FROM pembayaran
       WHERE id_naskah = $1::integer
       ORDER BY id_pembayaran DESC`,
      [idNaskah]
    ),
  ]);

  return {
    ...serializeNaskah(utama.rows[0]),
    riwayat: riwayat.rows.map((item) => ({
      id_riwayat: item.id_riwayat,
      id_status: item.id_status,
      status: item.nama_status,
      urutan: item.urutan,
      catatan: item.catatan,
      waktu: item.waktu_perubahan,
    })),
    riwayat_pembayaran: pembayaran.rows.map((item) => ({
      id_pembayaran: item.id_pembayaran,
      jumlah: Number(item.jumlah ?? 0),
      status: item.status_pembayaran,
      bukti_url: item.bukti_transfer
        ? `/api/penulis/naskah/${idNaskah}/bukti`
        : null,
      tanggal_unggah: item.tanggal_unggah,
      tanggal_konfirmasi: item.tanggal_konfirmasi,
      catatan_admin: item.catatan_admin,
      bank_asal: item.bank_asal,
      nama_pengirim: item.nama_pengirim,
    })),
  };
};

const uploadPesananAman = (req, res, next) => {
  uploadPesananFields(req, res, (error) => {
    if (!error) return next();

    const berkas = Object.values(req.files ?? {}).flat();
    Promise.all(
      berkas.map((file) => hapusFileUpload(pathRelatifUpload(file)))
    )
      .catch((err) => console.warn("Gagal membersihkan upload:", err.message))
      .finally(() => next(error));
  });
};

// Ringkasan profil penulis ------------------------------------
router.get(
  "/profil",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `SELECT
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE lower(s.nama_status) = 'terbit')::int AS terbit,
         COUNT(*) FILTER (WHERE lower(s.nama_status) = 'perlu revisi')::int AS revisi,
         COUNT(*) FILTER (WHERE lower(s.nama_status) = 'ditolak')::int AS ditolak,
         COUNT(*) FILTER (
           WHERE s.nama_status IS NOT NULL
             AND lower(s.nama_status) NOT IN ('terbit', 'perlu revisi', 'ditolak')
         )::int AS proses
       FROM naskah n
       LEFT JOIN status_naskah s ON s.id_status = n.id_status
       WHERE n.id_penulis = $1::integer AND n.dihapus_pada IS NULL`,
      [req.user.id_pengguna]
    );

    res.json({
      user: req.user,
      statistik: hasil.rows[0] ?? { total: 0, terbit: 0, revisi: 0, ditolak: 0, proses: 0 },
    });
  })
);

// Daftar naskah milik penulis --------------------------------
router.get(
  "/naskah",
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const status = teks(req.query.status);
    const parameter = [req.user.id_pengguna];
    const syarat = [
      "n.id_penulis = $1::integer",
      "n.dihapus_pada IS NULL",
    ];

    if (status && status !== "Semua") {
      parameter.push(status);
      syarat.push(`s.nama_status = $${parameter.length}::character varying`);
    }

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      syarat.push(
        `(n.judul ILIKE $${parameter.length}::text OR n.kode_pesanan ILIKE $${parameter.length}::text)`
      );
    }

    const hasil = await pool.query(
      `${SELECT_NASKAH}
       WHERE ${syarat.join(" AND ")}
       ORDER BY n.tanggal_pesan DESC NULLS LAST, n.id_naskah DESC`,
      parameter
    );

    res.json({ naskah: hasil.rows.map(serializeNaskah) });
  })
);

// Detail naskah milik penulis --------------------------------
router.get(
  "/naskah/:id",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const naskah = await ambilDetailNaskah(idNaskah, req.user.id_pengguna);

    if (!naskah) throw notFound("Naskah tidak ditemukan");
    res.json({ naskah });
  })
);

// Kirim naskah baru + bukti pembayaran -----------------------
router.post(
  "/naskah",
  uploadPesananAman,
  asyncHandler(async (req, res) => {
    const berkasNaskah = req.files?.naskah?.[0] ?? null;
    const berkasBukti = req.files?.bukti_transfer?.[0] ?? null;
    let commitBerhasil = false;

    try {
      if (!berkasNaskah) throw badRequest("Berkas naskah wajib diunggah");
      if (!berkasBukti) throw badRequest("Bukti pembayaran wajib diunggah");

      const batasBukti = env.batasUpload.buktiMb * 1024 * 1024;
      if (berkasBukti.size > batasBukti) {
        throw badRequest(
          `Ukuran bukti pembayaran maksimal ${env.batasUpload.buktiMb} MB`
        );
      }

      const idLayanan = keInteger(req.body.id_layanan, "Paket penerbitan");
      const judul = teks(req.body.judul);
      const institusi = teks(req.body.institusi_asal);
      const catatan = teks(req.body.catatan_penulis);
      const bankAsal = teks(req.body.bank_asal);
      const namaPengirim = teks(req.body.nama_pengirim);
      const jumlahPenulis =
        req.body.jumlah_penulis === undefined
          ? 1
          : keInteger(req.body.jumlah_penulis, "Jumlah penulis");
      let jumlahBab =
        req.body.jumlah_bab === undefined
          ? 1
          : keInteger(req.body.jumlah_bab, "Jumlah bab");
      const turnitin = keBoolean(req.body.turnitin_lolos);
      const template = keBoolean(req.body.template_penerbit);
      const opsiHaki = keBoolean(req.body.opsi_haki);

      if (!judul) throw badRequest("Judul naskah wajib diisi");
      if (judul.length > 255) {
        throw badRequest("Judul naskah maksimal 255 karakter");
      }
      if (!institusi) throw badRequest("Institusi asal wajib diisi");
      if (institusi.length > 255) {
        throw badRequest("Institusi asal maksimal 255 karakter");
      }
      if (catatan.length > 2000) {
        throw badRequest("Catatan penulis maksimal 2000 karakter");
      }
      if (bankAsal.length > 100) {
        throw badRequest("Bank asal maksimal 100 karakter");
      }
      if (namaPengirim.length > 150) {
        throw badRequest("Nama pengirim maksimal 150 karakter");
      }
      if (jumlahPenulis < 1 || jumlahPenulis > 100) {
        throw badRequest("Jumlah penulis tidak valid");
      }
      if (jumlahBab < 1 || jumlahBab > 100) {
        throw badRequest("Jumlah bab tidak valid");
      }

      const layananHasil = await pool.query(
        `SELECT id_layanan, nama_layanan, biaya, satuan, biaya_pertama,
                maks_penulis, termasuk_haki
         FROM layanan_penerbitan
         WHERE id_layanan = $1::integer AND aktif = true
         LIMIT 1`,
        [idLayanan]
      );

      if (layananHasil.rows.length === 0) {
        throw badRequest("Paket penerbitan tidak tersedia");
      }

      const layanan = layananHasil.rows[0];

      if (layanan.satuan !== "bab") jumlahBab = 1;
      if (layanan.maks_penulis !== null && jumlahPenulis > layanan.maks_penulis) {
        throw badRequest(
          `Paket ${layanan.nama_layanan} maksimal ${layanan.maks_penulis} penulis`
        );
      }

      if (layanan.nama_layanan === "Paket Hemat") {
        if (jumlahPenulis !== 1) {
          throw badRequest("Paket Hemat hanya untuk 1 penulis");
        }
        if (!turnitin || !template) {
          throw badRequest(
            "Paket Hemat mewajibkan pernyataan lolos Turnitin dan penggunaan template penerbit"
          );
        }
      }

      const totalBiaya = hitungTotalBiaya(layanan, jumlahBab);

      const statusHasil = await pool.query(
        `SELECT id_status
         FROM status_naskah
         WHERE lower(nama_status) = lower($1::character varying)
         LIMIT 1`,
        [STATUS_AWAL]
      );

      if (statusHasil.rows.length === 0) {
        throw new Error("Status awal naskah belum tersedia");
      }

      const fileNaskah = pathRelatifUpload(berkasNaskah);
      const fileBukti = pathRelatifUpload(berkasBukti);
      const client = await pool.connect();
      let idNaskah = null;

      try {
        await client.query("BEGIN");
        const kodePesanan = await buatKodePesanan(client);

        const naskahHasil = await client.query(
          `INSERT INTO naskah
             (kode_pesanan, id_penulis, id_layanan, id_status, judul,
              institusi_asal, file, tanggal_pesan, jumlah_penulis, jumlah_bab,
              turnitin_lolos, template_penerbit, opsi_haki, catatan_penulis, updated_at)
           VALUES
             ($1::character varying, $2::integer, $3::integer, $4::integer,
              $5::character varying, $6::character varying, $7::character varying,
              now(), $8::integer, $9::integer, $10::boolean, $11::boolean,
              $12::boolean, $13::text, now())
           RETURNING id_naskah`,
          [
            kodePesanan,
            req.user.id_pengguna,
            layanan.id_layanan,
            statusHasil.rows[0].id_status,
            judul,
            institusi,
            fileNaskah,
            jumlahPenulis,
            jumlahBab,
            turnitin,
            template,
            opsiHaki,
            catatan || null,
          ]
        );

        idNaskah = naskahHasil.rows[0].id_naskah;

        await client.query(
          `INSERT INTO pembayaran
             (id_naskah, bukti_transfer, jumlah, status_pembayaran,
              tanggal_unggah, bank_asal, nama_pengirim, updated_at)
           VALUES
             ($1::integer, $2::character varying, $3::numeric,
              'menunggu', now(), $4::character varying, $5::character varying, now())`,
          [idNaskah, fileBukti, totalBiaya, bankAsal || null, namaPengirim || null]
        );

        await client.query(
          `INSERT INTO riwayat_status
             (id_naskah, id_status, id_admin, catatan, waktu_perubahan)
           VALUES ($1::integer, $2::integer, NULL, $3::text, now())`,
          [
            idNaskah,
            statusHasil.rows[0].id_status,
            "Naskah dan bukti pembayaran diterima sistem",
          ]
        );

        await buatNotifikasi(client, {
          id_pengguna: req.user.id_pengguna,
          id_naskah: idNaskah,
          judul: "Naskah berhasil dikirim",
          pesan: `Pesanan ${kodePesanan} untuk "${judul}" sudah kami terima. Admin akan memverifikasi kelengkapan berkas dan pembayaran.`,
          jenis: "diterima",
          kanal: "sistem",
        });

        await catatLog(
          {
            id_pengguna: req.user.id_pengguna,
            role: req.user.role,
            aksi: "Kirim Naskah",
            objek: "Naskah",
            detail: `${kodePesanan} - ${judul}`,
          },
          client
        );

        await client.query("COMMIT");
        commitBerhasil = true;
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }

      const detail = await ambilDetailNaskah(idNaskah, req.user.id_pengguna);

      res.status(201).json({
        message: "Naskah berhasil dikirim",
        naskah: detail,
      });
    } catch (error) {
      if (!commitBerhasil) {
        await Promise.all([
          hapusFileUpload(pathRelatifUpload(berkasNaskah)),
          hapusFileUpload(pathRelatifUpload(berkasBukti)),
        ]);
      }
      throw error;
    }
  })
);

// Unduh berkas naskah (hanya pemilik) ------------------------
router.get(
  "/naskah/:id/berkas",
  asyncHandler(async (req, res, next) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const hasil = await pool.query(
      `SELECT file FROM naskah
       WHERE id_naskah = $1::integer
         AND id_penulis = $2::integer
         AND dihapus_pada IS NULL
       LIMIT 1`,
      [idNaskah, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw notFound("Naskah tidak ditemukan");
    if (!hasil.rows[0].file) throw notFound("Berkas naskah tidak tersedia");

    const absolut = pathAbsolutUpload(hasil.rows[0].file);
    if (!fs.existsSync(absolut)) throw notFound("Berkas naskah tidak ditemukan");

    res.download(absolut, path.basename(absolut), (error) => {
      if (error && !res.headersSent) next(error);
    });
  })
);

// Pratinjau berkas naskah (inline view)
router.get(
  "/naskah/:id/berkas/view",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const hasil = await pool.query(
      `SELECT file FROM naskah
       WHERE id_naskah = $1::integer
         AND id_penulis = $2::integer
         AND dihapus_pada IS NULL
       LIMIT 1`,
      [idNaskah, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw notFound("Naskah tidak ditemukan");
    if (!hasil.rows[0].file) throw notFound("Berkas naskah tidak tersedia");

    const absolut = pathAbsolutUpload(hasil.rows[0].file);
    if (!fs.existsSync(absolut)) throw notFound("Berkas naskah tidak ditemukan");

    res.sendFile(absolut);
  })
);

// Unduh bukti pembayaran (hanya pemilik) ---------------------
router.get(
  "/naskah/:id/bukti",
  asyncHandler(async (req, res, next) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const hasil = await pool.query(
      `SELECT p.bukti_transfer
       FROM pembayaran p
       JOIN naskah n ON n.id_naskah = p.id_naskah
       WHERE p.id_naskah = $1::integer
         AND n.id_penulis = $2::integer
         AND n.dihapus_pada IS NULL
         AND p.bukti_transfer IS NOT NULL
       ORDER BY p.id_pembayaran DESC
       LIMIT 1`,
      [idNaskah, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) {
      throw notFound("Bukti pembayaran tidak ditemukan");
    }

    const absolut = pathAbsolutUpload(hasil.rows[0].bukti_transfer);
    if (!fs.existsSync(absolut)) {
      throw notFound("Bukti pembayaran tidak ditemukan");
    }

    res.download(absolut, path.basename(absolut), (error) => {
      if (error && !res.headersSent) next(error);
    });
  })
);

// Pratinjau bukti pembayaran (inline view)
router.get(
  "/naskah/:id/bukti/view",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const hasil = await pool.query(
      `SELECT p.bukti_transfer
       FROM pembayaran p
       JOIN naskah n ON n.id_naskah = p.id_naskah
       WHERE p.id_naskah = $1::integer
         AND n.id_penulis = $2::integer
         AND n.dihapus_pada IS NULL
         AND p.bukti_transfer IS NOT NULL
       ORDER BY p.id_pembayaran DESC
       LIMIT 1`,
      [idNaskah, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw notFound("Bukti pembayaran tidak ditemukan");

    const absolut = pathAbsolutUpload(hasil.rows[0].bukti_transfer);
    if (!fs.existsSync(absolut)) throw notFound("Bukti pembayaran tidak ditemukan");

    res.sendFile(absolut);
  })
);

// Notifikasi penulis -----------------------------------------
router.get(
  "/notifikasi",
  asyncHandler(async (req, res) => {
    const hanyaBelum =
      req.query.belum_dibaca === "true" || req.query.belum_dibaca === "1";

    const hasil = await pool.query(
      `SELECT n.id_notifikasi, n.id_naskah, n.judul, n.pesan, n.jenis,
              n.kanal, n.sudah_dibaca, n.tanggal_kirim,
              ns.kode_pesanan, ns.judul AS judul_naskah
       FROM notifikasi n
       LEFT JOIN naskah ns ON ns.id_naskah = n.id_naskah
       WHERE n.id_pengguna = $1::integer
         ${hanyaBelum ? "AND n.sudah_dibaca = false" : ""}
       ORDER BY n.tanggal_kirim DESC NULLS LAST, n.id_notifikasi DESC`,
      [req.user.id_pengguna]
    );

    const belum = await pool.query(
      `SELECT COUNT(*)::int AS jumlah
       FROM notifikasi
       WHERE id_pengguna = $1::integer AND sudah_dibaca = false`,
      [req.user.id_pengguna]
    );

    res.json({
      notifikasi: hasil.rows,
      belum_dibaca: belum.rows[0]?.jumlah ?? 0,
    });
  })
);

router.patch(
  "/notifikasi/dibaca-semua",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `UPDATE notifikasi
       SET sudah_dibaca = true
       WHERE id_pengguna = $1::integer AND sudah_dibaca = false`,
      [req.user.id_pengguna]
    );

    res.json({
      message: "Semua notifikasi ditandai sudah dibaca",
      jumlah: hasil.rowCount,
    });
  })
);

router.patch(
  "/notifikasi/:id/dibaca",
  asyncHandler(async (req, res) => {
    const idNotifikasi = keInteger(req.params.id, "ID notifikasi");
    const hasil = await pool.query(
      `UPDATE notifikasi
       SET sudah_dibaca = true
       WHERE id_notifikasi = $1::integer AND id_pengguna = $2::integer
       RETURNING id_notifikasi`,
      [idNotifikasi, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw notFound("Notifikasi tidak ditemukan");
    res.json({ message: "Notifikasi ditandai sudah dibaca" });
  })
);

export default router;
