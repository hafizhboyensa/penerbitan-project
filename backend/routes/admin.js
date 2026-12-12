import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import express from "express";
import pool from "../config/db.js";
import { protect, authorize } from "../middleware/auth.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, notFound } from "../utils/AppError.js";
import { buatNotifikasi } from "../utils/notifikasi.js";
import { catatLog } from "../utils/audit.js";
import {
  pathAbsolutUpload,
  pathRelatifUpload,
  hapusFileUpload,
} from "../utils/file.js";
import { uploadLogo } from "../middleware/upload.js";
import {
  keAngka,
  keInteger,
  escapeLike,
  pilihanValid,
  teks,
  validasiEmail,
  normalisasiNomor,
} from "../utils/validasi.js";

const router = express.Router();

// Semua route di file ini hanya untuk admin.
// authorize("admin") juga membuka akses untuk super_admin (lihat middleware/auth).
router.use(protect, authorize("admin"));

// Statistik pending untuk badge sidebar (Kelola Naskah + Kelola Pembayaran).
router.get(
  "/statistik",
  asyncHandler(async (req, res) => {
    const [pembayaran, naskah] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS jumlah
         FROM pembayaran p
         JOIN naskah n ON n.id_naskah = p.id_naskah
         WHERE n.dihapus_pada IS NULL
           AND p.status_pembayaran = 'menunggu'`
      ),
      pool.query(
        `SELECT COUNT(*)::int AS jumlah
         FROM naskah n
         WHERE n.dihapus_pada IS NULL
           AND n.admin_id IS NULL
           AND n.id_status = (
             SELECT id_status FROM status_naskah
             WHERE lower(nama_status) = lower('Naskah Diterima')
             LIMIT 1
           )
           AND NOT EXISTS (
             SELECT 1 FROM riwayat_status r
             WHERE r.id_naskah = n.id_naskah
               AND r.id_admin IS NOT NULL
           )`
      ),
    ]);

    res.json({
      pembayaran_menunggu: Number(pembayaran.rows[0]?.jumlah ?? 0),
      naskah_baru: Number(naskah.rows[0]?.jumlah ?? 0),
    });
  })
);

const STATUS_PEMBAYARAN = ["menunggu", "terkonfirmasi", "ditolak"];
const ROLE_VALID = ["penulis", "admin", "super_admin"];
const SATUAN_VALID = ["paket", "bab"];

const keBoolean = (nilai, bawaan = false) => {
  if (nilai === undefined || nilai === null || nilai === "") return bawaan;
  return ["true", "1", "on", "ya"].includes(String(nilai).toLowerCase());
};

// Penulis boleh mengelola naskah, tetapi hanya super admin yang boleh
// menghapus naskah dan mengelola akun pengguna.
const hanyaSuperAdmin = (req, res, next) => {
  if (req.user?.role !== "super_admin") {
    return res.status(403).json({ message: "Forbidden: khusus super admin" });
  }
  next();
};

// Serialisasi naskah untuk panel admin -------------------------
const serializeNaskahAdmin = (row) => ({
  id_naskah: row.id_naskah,
  kode_pesanan: row.kode_pesanan,
  judul: row.judul,
  institusi_asal: row.institusi_asal,
  tanggal_pesan: row.tanggal_pesan,
  jumlah_penulis: row.jumlah_penulis,
  jumlah_bab: row.jumlah_bab,
  daftar_penulis: Array.isArray(row.daftar_penulis)
    ? row.daftar_penulis
    : [{ nama: row.penulis_nama ?? "", institusi: row.institusi_asal ?? "" }],
  opsi_haki: row.opsi_haki,
  catatan_penulis: row.catatan_penulis,
  catatan_revisi: row.catatan_revisi,
  berkas_url: row.file ? `/api/admin/naskah/${row.id_naskah}/berkas` : null,
  penulis: row.id_penulis
    ? {
        id_pengguna: row.id_penulis,
        nama: row.penulis_nama,
        email: row.penulis_email,
        no_kontak: row.penulis_kontak,
        institusi: row.penulis_institusi,
      }
    : null,
  layanan: row.id_layanan
    ? {
        id_layanan: row.id_layanan,
        nama: row.layanan_nama,
        biaya: Number(row.layanan_biaya ?? 0),
        satuan: row.layanan_satuan,
        ketentuan: row.layanan_ketentuan ?? "",
        benefit: row.layanan_benefit ?? "",
        bestseller: Boolean(row.layanan_bestseller),
      }
    : null,
  status: row.id_status
    ? {
        id_status: row.id_status,
        nama: row.status_nama,
        urutan: row.status_urutan,
        terhubung: row.status_terhubung,
      }
    : null,
  admin: row.admin_id
    ? {
        id_pengguna: row.admin_id,
        nama: row.admin_nama,
        diklaim_pada: row.diklaim_pada,
      }
    : null,
  pembayaran: row.id_pembayaran
    ? {
        id_pembayaran: row.id_pembayaran,
        status: row.pembayaran_status,
        jumlah: Number(row.pembayaran_jumlah ?? 0),
        bank_asal: row.pembayaran_bank,
        nama_pengirim: row.pembayaran_pengirim,
        bukti_url: row.pembayaran_bukti
          ? `/api/admin/pembayaran/${row.id_pembayaran}/bukti`
          : null,
        tanggal_unggah: row.pembayaran_tanggal_unggah,
        tanggal_konfirmasi: row.pembayaran_tanggal_konfirmasi,
        catatan_admin: row.pembayaran_catatan,
      }
    : null,
});

const serializeRiwayatPembayaran = (row) => ({
  id: row.id_riwayat_pembayaran,
  idPembayaran: row.id_pembayaran,
  kode: row.kode_pesanan,
  judul: row.judul,
  status: row.status_pembayaran,
  jumlah: Number(row.jumlah ?? 0),
  buktiUrl: row.bukti_transfer
    ? `/api/admin/pembayaran/riwayat/${row.id_riwayat_pembayaran}/bukti`
    : null,
  bank: row.bank_asal || "—",
  pengirim: row.nama_pengirim || "—",
  waktu: row.created_at,
  catatan: row.catatan_admin || "",
  tanggalUnggah: row.tanggal_unggah,
});

const SELECT_NASKAH_ADMIN = `
  SELECT n.id_naskah, n.kode_pesanan, n.judul, n.institusi_asal, n.file,
         n.catatan_revisi, n.tanggal_pesan, n.jumlah_penulis, n.jumlah_bab,
         n.daftar_penulis, n.opsi_haki, n.catatan_penulis,
         n.id_penulis, u.nama_lengkap AS penulis_nama, u.email AS penulis_email,
         u.no_kontak AS penulis_kontak, u.institusi AS penulis_institusi,
         n.id_layanan, l.nama_layanan AS layanan_nama, l.biaya AS layanan_biaya,
         l.satuan AS layanan_satuan,
         l.ketentuan AS layanan_ketentuan,
         l.benefit AS layanan_benefit,
         l.bestseller AS layanan_bestseller,
         n.id_status, s.nama_status AS status_nama, s.urutan AS status_urutan,
         s.terhubung AS status_terhubung,
         n.admin_id, n.diklaim_pada, a.nama_lengkap AS admin_nama,
         p.id_pembayaran, p.status_pembayaran AS pembayaran_status,
         p.jumlah AS pembayaran_jumlah, p.bukti_transfer AS pembayaran_bukti,
         p.bank_asal AS pembayaran_bank, p.nama_pengirim AS pembayaran_pengirim,
         p.tanggal_unggah AS pembayaran_tanggal_unggah,
         p.tanggal_konfirmasi AS pembayaran_tanggal_konfirmasi,
         p.catatan_admin AS pembayaran_catatan
  FROM naskah n
  LEFT JOIN pengguna u ON u.id_pengguna = n.id_penulis
  LEFT JOIN pengguna a ON a.id_pengguna = n.admin_id
  LEFT JOIN layanan_penerbitan l ON l.id_layanan = n.id_layanan
  LEFT JOIN status_naskah s ON s.id_status = n.id_status
  LEFT JOIN LATERAL (
    SELECT id_pembayaran, status_pembayaran, jumlah, bukti_transfer, bank_asal,
           nama_pengirim, tanggal_unggah, tanggal_konfirmasi, catatan_admin
    FROM pembayaran
    WHERE id_naskah = n.id_naskah
    ORDER BY id_pembayaran DESC
    LIMIT 1
  ) p ON true
`;

const ambilNaskahAktif = async (idNaskah, client = pool) => {
  const hasil = await client.query(
    `SELECT id_naskah, kode_pesanan, judul, id_penulis, id_status, admin_id
     FROM naskah
     WHERE id_naskah = $1::integer AND dihapus_pada IS NULL
     LIMIT 1`,
    [idNaskah]
  );

  if (hasil.rows.length === 0) throw notFound("Naskah tidak ditemukan");
  return hasil.rows[0];
};

/**
 * Batasi aksi tulis hanya untuk pemilik klaim atau super admin.
 * Naskah tanpa penanggung jawab tetap dapat diproses siapa pun.
 */
const pastikanBolehProses = (naskah, req) => {
  if (!naskah.admin_id) return;
  if (req.user.role === "super_admin") return;
  if (Number(naskah.admin_id) === Number(req.user.id_pengguna)) return;

  throw conflict(
    `Naskah sedang ditangani oleh admin lain. Ambil alih melalui menu klaim sebelum melanjutkan.`
  );
};

// ============================================================
// RINGKASAN DASHBOARD
// ============================================================
router.get(
  "/ringkasan",
  asyncHandler(async (req, res) => {
    const [hitung, perStatus, tren, terbaru] = await Promise.all([
      pool.query(
        `SELECT
           (SELECT COUNT(*)::int FROM pengguna WHERE role = 'penulis') AS total_penulis,
           (SELECT COUNT(*)::int FROM naskah WHERE dihapus_pada IS NULL) AS total_naskah,
           (SELECT COUNT(*)::int FROM naskah
             WHERE dihapus_pada IS NULL
               AND EXISTS (
                 SELECT 1 FROM pembayaran p
                 WHERE p.id_naskah = naskah.id_naskah AND p.status_pembayaran = 'menunggu'
               )) AS pembayaran_menunggu,
           (SELECT COUNT(*)::int FROM naskah n
              JOIN status_naskah s ON s.id_status = n.id_status
             WHERE n.dihapus_pada IS NULL AND lower(s.nama_status) = 'terbit') AS total_terbit`
      ),
      pool.query(
        `SELECT s.id_status, s.nama_status, s.urutan,
                COUNT(n.id_naskah)::int AS jumlah
         FROM status_naskah s
         LEFT JOIN naskah n
           ON n.id_status = s.id_status AND n.dihapus_pada IS NULL
         GROUP BY s.id_status, s.nama_status, s.urutan
         ORDER BY s.urutan ASC, s.id_status ASC`
      ),
      pool.query(
        `SELECT to_char(date_trunc('month', bulan), 'YYYY-MM') AS bulan,
                COUNT(n.id_naskah)::int AS jumlah
         FROM generate_series(
                date_trunc('month', now()) - interval '5 months',
                date_trunc('month', now()),
                interval '1 month'
              ) AS bulan
         LEFT JOIN naskah n
           ON date_trunc('month', n.tanggal_pesan) = bulan
          AND n.dihapus_pada IS NULL
         GROUP BY bulan
         ORDER BY bulan ASC`
      ),
      pool.query(
        `SELECT l.id_log, l.aksi, l.objek, l.detail, l.role, l.created_at,
                u.nama_lengkap
         FROM log_aktivitas l
         LEFT JOIN pengguna u ON u.id_pengguna = l.id_pengguna
         ORDER BY l.created_at DESC NULLS LAST, l.id_log DESC
         LIMIT 6`
      ),
    ]);

    const statistik = hitung.rows[0];

    res.json({
      statistik: {
        total_penulis: Number(statistik.total_penulis ?? 0),
        total_naskah: Number(statistik.total_naskah ?? 0),
        pembayaran_menunggu: Number(statistik.pembayaran_menunggu ?? 0),
        total_terbit: Number(statistik.total_terbit ?? 0),
      },
      distribusi_status: perStatus.rows.map((row) => ({
        id_status: row.id_status,
        nama: row.nama_status,
        urutan: row.urutan,
        jumlah: Number(row.jumlah ?? 0),
      })),
      tren_bulanan: tren.rows.map((row) => ({
        bulan: row.bulan,
        jumlah: Number(row.jumlah ?? 0),
      })),
      aktivitas_terbaru: terbaru.rows.map((row) => ({
        id_log: row.id_log,
        aksi: row.aksi,
        objek: row.objek,
        detail: row.detail,
        role: row.role,
        pengguna: row.nama_lengkap ?? "Sistem",
        created_at: row.created_at,
      })),
    });
  })
);

// ============================================================
// KELOLA NASKAH
// ============================================================
router.get(
  "/naskah",
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const status = teks(req.query.status);
    const layanan = teks(req.query.layanan);
    const parameter = [];
    const syarat = ["n.dihapus_pada IS NULL"];

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      const i = parameter.length;
      syarat.push(
        `(n.judul ILIKE $${i}::text OR n.kode_pesanan ILIKE $${i}::text
          OR u.nama_lengkap ILIKE $${i}::text OR n.institusi_asal ILIKE $${i}::text
          OR n.daftar_penulis::text ILIKE $${i}::text)`
      );
    }

    // Parameter status & layanan dipakai dua kali oleh query berbeda,
    // jadi ditambahkan langsung dengan cast eksplisit.
    if (status && status !== "Semua" && status !== "Semua status") {
      parameter.push(status);
      syarat.push(`s.nama_status = $${parameter.length}::character varying`);
    }

    if (layanan && layanan !== "Semua" && layanan !== "Semua layanan") {
      parameter.push(layanan);
      syarat.push(`l.nama_layanan = $${parameter.length}::character varying`);
    }

    const hasil = await pool.query(
      `${SELECT_NASKAH_ADMIN}
       WHERE ${syarat.join(" AND ")}
       ORDER BY n.tanggal_pesan DESC NULLS LAST, n.id_naskah DESC`,
      parameter
    );

    res.json({ naskah: hasil.rows.map(serializeNaskahAdmin) });
  })
);

router.get(
  "/naskah/:id",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const utama = await pool.query(
      `${SELECT_NASKAH_ADMIN}
       WHERE n.id_naskah = $1::integer AND n.dihapus_pada IS NULL
       LIMIT 1`,
      [idNaskah]
    );

    if (utama.rows.length === 0) throw notFound("Naskah tidak ditemukan");

    const [riwayat, pembayaran] = await Promise.all([
      pool.query(
        `SELECT r.id_riwayat, r.id_status, s.nama_status, r.catatan,
                r.waktu_perubahan, a.nama_lengkap AS admin_nama
         FROM riwayat_status r
         LEFT JOIN status_naskah s ON s.id_status = r.id_status
         LEFT JOIN pengguna a ON a.id_pengguna = r.id_admin
         WHERE r.id_naskah = $1::integer
         ORDER BY r.waktu_perubahan ASC NULLS FIRST, r.id_riwayat ASC`,
        [idNaskah]
      ),
      pool.query(
        `SELECT id_pembayaran, jumlah, status_pembayaran, tanggal_unggah,
                tanggal_konfirmasi, catatan_admin, bank_asal, nama_pengirim
         FROM pembayaran
         WHERE id_naskah = $1::integer
         ORDER BY id_pembayaran DESC`,
        [idNaskah]
      ),
    ]);

    res.json({
      naskah: {
        ...serializeNaskahAdmin(utama.rows[0]),
        riwayat: riwayat.rows.map((item) => ({
          id_riwayat: item.id_riwayat,
          id_status: item.id_status,
          status: item.nama_status,
          catatan: item.catatan,
          admin: item.admin_nama,
          waktu: item.waktu_perubahan,
        })),
        riwayat_pembayaran: pembayaran.rows.map((item) => ({
          id_pembayaran: item.id_pembayaran,
          jumlah: Number(item.jumlah ?? 0),
          status: item.status_pembayaran,
          bukti_url: `/api/admin/pembayaran/${item.id_pembayaran}/bukti`,
          tanggal_unggah: item.tanggal_unggah,
          tanggal_konfirmasi: item.tanggal_konfirmasi,
          catatan_admin: item.catatan_admin,
          bank_asal: item.bank_asal,
          nama_pengirim: item.nama_pengirim,
        })),
      },
    });
  })
);

// Ubah status naskah (override) ------------------------------
router.patch(
  "/naskah/:id/status",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const idStatus = keInteger(req.body.id_status, "Status naskah");
    const catatan = teks(req.body.catatan).slice(0, 2000) || null;

    const naskah = await ambilNaskahAktif(idNaskah);
    pastikanBolehProses(naskah, req);

    const statusBaru = await pool.query(
      `SELECT id_status, nama_status, terhubung
       FROM status_naskah WHERE id_status = $1::integer
       LIMIT 1`,
      [idStatus]
    );

    if (statusBaru.rows.length === 0) throw badRequest("Status naskah tidak valid");
    const status = statusBaru.rows[0];

    if (naskah.id_status === status.id_status) {
      throw conflict("Naskah sudah berada pada status tersebut");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE naskah
         SET id_status = $1::integer,
             catatan_revisi = CASE WHEN $2::boolean THEN $3::text ELSE catatan_revisi END,
             updated_at = now()
         WHERE id_naskah = $4::integer`,
        [
          status.id_status,
          status.nama_status.toLowerCase() === "perlu revisi",
          catatan,
          idNaskah,
        ]
      );

      await client.query(
        `INSERT INTO riwayat_status
           (id_naskah, id_status, id_admin, catatan, waktu_perubahan)
         VALUES ($1::integer, $2::integer, $3::integer, $4::text, now())`,
        [idNaskah, status.id_status, req.user.id_pengguna, catatan]
      );

      await buatNotifikasi(client, {
        id_pengguna: naskah.id_penulis,
        id_naskah: idNaskah,
        judul: "Status naskah diperbarui",
        pesan: `Status naskah ${naskah.kode_pesanan} "${naskah.judul}" kini: ${status.nama_status}.${catatan ? ` Catatan: ${catatan}` : ""}`,
        jenis: status.nama_status.toLowerCase() === "perlu revisi" ? "revisi" : "status",
        kanal: "sistem",
      });

      await catatLog(
        {
          id_pengguna: req.user.id_pengguna,
          role: req.user.role,
          aksi: "Perbarui Status",
          objek: "Naskah",
          detail: `${naskah.kode_pesanan} -> ${status.nama_status}`,
        },
        client
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    res.json({
      message: `Status naskah diubah menjadi ${status.nama_status}`,
      status: {
        id_status: status.id_status,
        nama: status.nama_status,
        terhubung: status.terhubung,
      },
    });
  })
);

// PATCH naskah metadata (admin & super admin) ----------------
router.patch(
  "/naskah/:id",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const naskah = await ambilNaskahAktif(idNaskah);
    pastikanBolehProses(naskah, req);

    const judul = teks(req.body.judul);
    const jumlahBab = keInteger(req.body.jumlah_bab, "Jumlah bab");

    if (!judul) throw badRequest("Judul naskah wajib diisi");
    if (judul.length > 255) throw badRequest("Judul maksimal 255 karakter");
    if (jumlahBab < 1 || jumlahBab > 50) {
      throw badRequest("Jumlah bab harus antara 1 dan 50");
    }

    // Payload baru: daftar_penulis array penuh. Payload lama
    // (institusi_asal + jumlah_penulis) tetap diterima sebagai fallback.
    let institusiAsal;
    let jumlahPenulis;
    let daftarPenulis = null;

    if (Array.isArray(req.body.daftar_penulis)) {
      if (req.body.daftar_penulis.length < 1 || req.body.daftar_penulis.length > 20) {
        throw badRequest("Jumlah penulis harus antara 1 dan 20");
      }
      daftarPenulis = req.body.daftar_penulis.map((item, indeks) => {
        const nama = teks(item?.nama);
        const institusiPenulis = teks(item?.institusi);
        if (!nama) {
          throw badRequest(`Nama penulis ke-${indeks + 1} wajib diisi`);
        }
        if (nama.length > 150) {
          throw badRequest(`Nama penulis ke-${indeks + 1} maksimal 150 karakter`);
        }
        if (institusiPenulis.length > 255) {
          throw badRequest(`Institusi penulis ke-${indeks + 1} maksimal 255 karakter`);
        }
        return { nama, institusi: institusiPenulis };
      });
      institusiAsal = daftarPenulis[0].institusi;
      jumlahPenulis = daftarPenulis.length;
    } else {
      institusiAsal = teks(req.body.institusi_asal);
      jumlahPenulis = keInteger(req.body.jumlah_penulis, "Jumlah penulis");
      if (institusiAsal && institusiAsal.length > 255) {
        throw badRequest("Institusi asal maksimal 255 karakter");
      }
      if (jumlahPenulis < 1 || jumlahPenulis > 20) {
        throw badRequest("Jumlah penulis harus antara 1 dan 20");
      }
    }

    await pool.query(
      `UPDATE naskah
       SET judul = $1::character varying,
           institusi_asal = $2::character varying,
           jumlah_penulis = $3::integer,
           jumlah_bab = $4::integer,
           daftar_penulis = COALESCE($6::jsonb, daftar_penulis),
           updated_at = now()
       WHERE id_naskah = $5::integer`,
      [
        judul,
        institusiAsal || null,
        jumlahPenulis,
        jumlahBab,
        idNaskah,
        daftarPenulis ? JSON.stringify(daftarPenulis) : null,
      ]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Edit Naskah",
      objek: "Naskah",
      detail: `${naskah.kode_pesanan} - ${judul}`,
    });

    res.json({ message: "Data naskah berhasil diperbarui" });
  })
);

// Klaim naskah (ambil tugas) ---------------------------------
// Atomic: UPDATE ... WHERE admin_id IS NULL. Jika rowCount = 0
// berarti naskah sudah diclaim admin lain lebih dulu.
router.patch(
  "/naskah/:id/klaim",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");

    // Cek status pembayaran terlebih dahulu: tidak boleh klaim jika masih menunggu pembayaran
    const cekBayar = await pool.query(
      `SELECT p.status_pembayaran
       FROM naskah n
       LEFT JOIN pembayaran p ON p.id_naskah = n.id_naskah
       WHERE n.id_naskah = $1::integer AND n.dihapus_pada IS NULL
       ORDER BY p.id_pembayaran DESC
       LIMIT 1`,
      [idNaskah]
    );

    const statusBayar = cekBayar.rows[0]?.status_pembayaran;
    if (statusBayar !== "terkonfirmasi") {
      throw conflict("Naskah belum dapat diklaim karena pembayaran belum diverifikasi.");
    }

    const hasil = await pool.query(
      `UPDATE naskah
       SET admin_id = $1::integer,
           diklaim_pada = now(),
           updated_at = now()
       WHERE id_naskah = $2::integer
         AND dihapus_pada IS NULL
         AND (admin_id IS NULL OR admin_id = $1::integer)
       RETURNING id_naskah, kode_pesanan, judul`,
      [req.user.id_pengguna, idNaskah]
    );

    if (hasil.rows.length === 0) {
      const pemegang = await pool.query(
        `SELECT a.nama_lengkap
         FROM naskah n
         LEFT JOIN pengguna a ON a.id_pengguna = n.admin_id
         WHERE n.id_naskah = $1::integer AND n.dihapus_pada IS NULL
         LIMIT 1`,
        [idNaskah]
      );

      if (pemegang.rows.length === 0) throw notFound("Naskah tidak ditemukan");

      const nama = pemegang.rows[0].nama_lengkap;
      throw conflict(
        nama
          ? `Naskah sudah ditangani oleh ${nama}`
          : "Naskah tidak dapat diklaim saat ini"
      );
    }

    const naskah = hasil.rows[0];

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Klaim Naskah",
      objek: "Naskah",
      detail: `${naskah.kode_pesanan} - ${naskah.judul}`,
    });

    res.json({
      message: `Naskah ${naskah.kode_pesanan} berhasil Anda klaim`,
      admin: { id_pengguna: req.user.id_pengguna, diklaim_pada: new Date().toISOString() },
    });
  })
);

// Lepas klaim naskah ------------------------------------------
// Pemilik klaim boleh melepas sendiri. Super admin boleh melepas
// klaim milik siapa pun (ambil alih / realokasi tugas).
router.patch(
  "/naskah/:id/lepas",
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const naskah = await ambilNaskahAktif(idNaskah);

    const pemegang = await pool.query(
      `SELECT n.admin_id, a.nama_lengkap
       FROM naskah n
       LEFT JOIN pengguna a ON a.id_pengguna = n.admin_id
       WHERE n.id_naskah = $1::integer
       LIMIT 1`,
      [idNaskah]
    );

    const adminPemegang = pemegang.rows[0]?.admin_id;
    const namaPemegang = pemegang.rows[0]?.nama_lengkap;

    if (!adminPemegang) {
      throw conflict("Naskah belum ditangani siapa pun");
    }

    const milikSendiri = Number(adminPemegang) === Number(req.user.id_pengguna);
    if (!milikSendiri && req.user.role !== "super_admin") {
      throw conflict(
        `Naskah sedang ditangani oleh ${namaPemegang ?? "admin lain"}. Hanya pemilik klaim atau super admin yang dapat melepas.`
      );
    }

    await pool.query(
      `UPDATE naskah
       SET admin_id = NULL,
           diklaim_pada = NULL,
           updated_at = now()
       WHERE id_naskah = $1::integer`,
      [idNaskah]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Lepas Naskah",
      objek: "Naskah",
      detail: `${naskah.kode_pesanan} - ${naskah.judul}`,
    });

    res.json({ message: `Klaim naskah ${naskah.kode_pesanan} berhasil dilepas` });
  })
);

// Soft delete naskah (khusus super admin) --------------------
router.delete(
  "/naskah/:id",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const naskah = await ambilNaskahAktif(idNaskah);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE naskah
         SET dihapus_pada = now(),
             dihapus_oleh = $1::integer,
             updated_at = now()
         WHERE id_naskah = $2::integer`,
        [req.user.id_pengguna, idNaskah]
      );

      await catatLog(
        {
          id_pengguna: req.user.id_pengguna,
          role: req.user.role,
          aksi: "Hapus Naskah",
          objek: "Naskah",
          detail: `${naskah.kode_pesanan} - ${naskah.judul}`,
        },
        client
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    res.json({ message: "Naskah berhasil dihapus" });
  })
);

// Unduh berkas naskah (admin) --------------------------------
router.get(
  "/naskah/:id/berkas",
  asyncHandler(async (req, res, next) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const hasil = await pool.query(
      `SELECT file FROM naskah
       WHERE id_naskah = $1::integer AND dihapus_pada IS NULL
       LIMIT 1`,
      [idNaskah]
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

// ============================================================
// KELOLA PEMBAYARAN
// ============================================================
router.get(
  "/pembayaran",
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const status = teks(req.query.status).toLowerCase();
    const parameter = [];
    const syarat = ["n.dihapus_pada IS NULL", "p.id_pembayaran IS NOT NULL"];

    if (status && status !== "semua") {
      parameter.push(pilihanValid(status, STATUS_PEMBAYARAN, "Status pembayaran"));
      syarat.push(`p.status_pembayaran = $${parameter.length}::character varying`);
    }

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      const i = parameter.length;
      syarat.push(
        `(n.kode_pesanan ILIKE $${i}::text OR n.judul ILIKE $${i}::text
          OR u.nama_lengkap ILIKE $${i}::text)`
      );
    }

    const hasil = await pool.query(
      `${SELECT_NASKAH_ADMIN}
       WHERE ${syarat.join(" AND ")}
       ORDER BY n.tanggal_pesan DESC NULLS LAST, n.id_naskah DESC`,
      parameter
    );

    const ringkas = await pool.query(
      `SELECT p.status_pembayaran, COUNT(*)::int AS jumlah
       FROM pembayaran p
       JOIN naskah n ON n.id_naskah = p.id_naskah
       WHERE n.dihapus_pada IS NULL
       GROUP BY p.status_pembayaran`
    );

    const jumlah = { semua: 0, menunggu: 0, terkonfirmasi: 0, ditolak: 0 };
    for (const row of ringkas.rows) {
      const angka = Number(row.jumlah ?? 0);
      jumlah[row.status_pembayaran] = angka;
      jumlah.semua += angka;
    }

    res.json({
      pembayaran: hasil.rows.map(serializeNaskahAdmin),
      jumlah,
    });
  })
);

router.get(
  "/pembayaran/:id/bukti",
  asyncHandler(async (req, res, next) => {
    const idPembayaran = keInteger(req.params.id, "ID pembayaran");
    const hasil = await pool.query(
      `SELECT bukti_transfer FROM pembayaran
       WHERE id_pembayaran = $1::integer AND bukti_transfer IS NOT NULL
       LIMIT 1`,
      [idPembayaran]
    );

    if (hasil.rows.length === 0) throw notFound("Bukti pembayaran tidak ditemukan");

    const absolut = pathAbsolutUpload(hasil.rows[0].bukti_transfer);
    if (!fs.existsSync(absolut)) {
      throw notFound("Bukti pembayaran tidak ditemukan");
    }

    res.download(absolut, path.basename(absolut), (error) => {
      if (error && !res.headersSent) next(error);
    });
  })
);

const simpanRiwayatPembayaranSaatIni = async (client, idPembayaran) => {
  await client.query(
    `INSERT INTO riwayat_pembayaran (
       id_naskah, id_pembayaran, kode_pesanan, judul, status_pembayaran,
       jumlah, bukti_transfer, bank_asal, nama_pengirim, catatan_admin,
       tanggal_unggah, tanggal_konfirmasi, id_admin
     )
     SELECT p.id_naskah, p.id_pembayaran, n.kode_pesanan, n.judul,
            p.status_pembayaran, p.jumlah, p.bukti_transfer, p.bank_asal,
            p.nama_pengirim, p.catatan_admin, p.tanggal_unggah,
            p.tanggal_konfirmasi, p.id_admin
     FROM pembayaran p
     JOIN naskah n ON n.id_naskah = p.id_naskah
     WHERE p.id_pembayaran = $1::integer`,
    [idPembayaran]
  );
};

const ubahStatusPembayaran = async (req, statusBaru, catatan) => {
  const idPembayaran = keInteger(req.params.id, "ID pembayaran");

  const hasil = await pool.query(
    `SELECT p.id_pembayaran, p.id_naskah, p.status_pembayaran, p.jumlah,
            p.bukti_transfer, p.bank_asal, p.nama_pengirim, p.catatan_admin,
            p.tanggal_unggah, p.tanggal_konfirmasi, p.id_admin,
            n.kode_pesanan, n.judul, n.id_penulis
     FROM pembayaran p
     JOIN naskah n ON n.id_naskah = p.id_naskah
     WHERE p.id_pembayaran = $1::integer AND n.dihapus_pada IS NULL
     LIMIT 1`,
    [idPembayaran]
  );

  if (hasil.rows.length === 0) throw notFound("Pembayaran tidak ditemukan");
  const pembayaran = hasil.rows[0];

  if (pembayaran.status_pembayaran === statusBaru) {
    throw conflict(`Pembayaran sudah berstatus ${statusBaru}`);
  }

  const naskahLengkap = await ambilNaskahAktif(pembayaran.id_naskah);
  pastikanBolehProses(naskahLengkap, req);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE pembayaran
       SET status_pembayaran = $1::character varying,
           catatan_admin = $2::text,
           tanggal_konfirmasi = CASE WHEN $1::character varying = 'terkonfirmasi'
                                     THEN now() ELSE tanggal_konfirmasi END,
           id_admin = $3::integer,
           updated_at = now()
       WHERE id_pembayaran = $4::integer`,
      [statusBaru, catatan || null, req.user.id_pengguna, idPembayaran]
    );

    await simpanRiwayatPembayaranSaatIni(client, idPembayaran);

    await buatNotifikasi(client, {
      id_pengguna: pembayaran.id_penulis,
      id_naskah: pembayaran.id_naskah,
      judul:
        statusBaru === "terkonfirmasi"
          ? "Pembayaran dikonfirmasi"
          : "Pembayaran ditolak",
      pesan:
        statusBaru === "terkonfirmasi"
          ? `Pembayaran untuk pesanan ${pembayaran.kode_pesanan} telah dikonfirmasi.`
          : `Pembayaran untuk pesanan ${pembayaran.kode_pesanan} ditolak.${catatan ? ` Alasan: ${catatan}` : ""}`,
      jenis: statusBaru === "terkonfirmasi" ? "diterima" : "revisi",
      kanal: "sistem",
    });

    await catatLog(
      {
        id_pengguna: req.user.id_pengguna,
        role: req.user.role,
        aksi:
          statusBaru === "terkonfirmasi"
            ? "Konfirmasi Pembayaran"
            : "Tolak Pembayaran",
        objek: "Pembayaran",
        detail: `${pembayaran.kode_pesanan} - ${pembayaran.judul}`,
      },
      client
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  return pembayaran;
};

router.patch(
  "/pembayaran/:id/konfirmasi",
  asyncHandler(async (req, res) => {
    const pembayaran = await ubahStatusPembayaran(
      req,
      "terkonfirmasi",
      teks(req.body.catatan).slice(0, 2000) || null
    );

    res.json({
      message: `Pembayaran ${pembayaran.kode_pesanan} dikonfirmasi`,
      status: "terkonfirmasi",
    });
  })
);

router.patch(
  "/pembayaran/:id/tolak",
  asyncHandler(async (req, res) => {
    const alasan = teks(req.body.catatan).slice(0, 2000);
    if (!alasan) throw badRequest("Alasan penolakan wajib diisi");

    const pembayaran = await ubahStatusPembayaran(req, "ditolak", alasan);

    res.json({
      message: `Pembayaran ${pembayaran.kode_pesanan} ditolak`,
      status: "ditolak",
    });
  })
);

router.get(
  "/pembayaran/:id/riwayat",
  asyncHandler(async (req, res) => {
    const idPembayaran = keInteger(req.params.id, "ID pembayaran");
    const hasil = await pool.query(
      `SELECT * FROM riwayat_pembayaran
       WHERE id_pembayaran = $1::integer
       ORDER BY created_at DESC, id_riwayat_pembayaran DESC`,
      [idPembayaran]
    );
    res.json({ riwayat: hasil.rows.map(serializeRiwayatPembayaran) });
  })
);

router.get(
  "/pembayaran/riwayat/:id_riwayat/bukti",
  asyncHandler(async (req, res, next) => {
    const idRiwayat = keInteger(
      req.params.id_riwayat,
      "ID riwayat pembayaran"
    );
    const hasil = await pool.query(
      `SELECT bukti_transfer FROM riwayat_pembayaran
       WHERE id_riwayat_pembayaran = $1::integer AND bukti_transfer IS NOT NULL
       LIMIT 1`,
      [idRiwayat]
    );
    if (hasil.rows.length === 0) {
      throw notFound("Bukti riwayat pembayaran tidak ditemukan");
    }

    const absolut = pathAbsolutUpload(hasil.rows[0].bukti_transfer);
    if (!fs.existsSync(absolut)) {
      throw notFound("Bukti riwayat pembayaran tidak ditemukan");
    }

    res.setHeader("Content-Disposition", "inline");
    res.sendFile(absolut);
  })
);

// ============================================================
// KELOLA LAYANAN PENERBITAN
// ============================================================
const serializeLayanan = (row) => ({
  id_layanan: row.id_layanan,
  nama_layanan: row.nama_layanan,
  deskripsi: row.deskripsi,
  biaya: Number(row.biaya ?? 0),
  satuan: row.satuan,
  ketentuan: row.ketentuan ?? "",
  benefit: row.benefit ?? "",
  maks_penulis: row.maks_penulis,
  bestseller: Boolean(row.bestseller),
  aktif: row.aktif,
  urutan: row.urutan,
  dipakai: Number(row.dipakai ?? 0),
  updated_at: row.updated_at,
});

const SELECT_LAYANAN = `
  SELECT l.id_layanan, l.nama_layanan, l.deskripsi, l.ketentuan, l.benefit,
         l.biaya, l.satuan, l.maks_penulis, l.bestseller, l.aktif, l.urutan,
         l.updated_at,
         (SELECT COUNT(*)::int FROM naskah n WHERE n.id_layanan = l.id_layanan) AS dipakai
  FROM layanan_penerbitan l
`;

const bacaPayloadLayanan = (body, { wajibNama = true } = {}) => {
  const nama = teks(body.nama_layanan);
  const deskripsi = teks(body.deskripsi).slice(0, 2000) || null;
  const satuan = pilihanValid(
    teks(body.satuan) || "paket",
    SATUAN_VALID,
    "Satuan"
  );
  const ketentuan = teks(body.ketentuan).slice(0, 5000) || null;
  const benefit = teks(body.benefit).slice(0, 5000) || null;
  const biaya = keAngka(body.biaya, "Biaya layanan");
  const maksPenulis =
    body.maks_penulis === undefined ||
    body.maks_penulis === null ||
    body.maks_penulis === ""
      ? null
      : keInteger(body.maks_penulis, "Maksimal penulis");

  if (wajibNama && !nama) throw badRequest("Nama layanan wajib diisi");
  if (nama.length > 150) throw badRequest("Nama layanan maksimal 150 karakter");
  if (!Number.isFinite(biaya) || biaya < 0) {
    throw badRequest("Biaya layanan tidak valid");
  }
  if (maksPenulis !== null && (maksPenulis < 1 || maksPenulis > 100)) {
    throw badRequest("Maksimal penulis harus antara 1 dan 100");
  }

  return {
    nama,
    deskripsi,
    ketentuan,
    benefit,
    biaya,
    satuan,
    maksPenulis,
    bestseller: keBoolean(body.bestseller),
  };
};

router.get(
  "/layanan",
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const parameter = [];
    let filter = "";

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      filter = `WHERE l.nama_layanan ILIKE $1::text OR l.deskripsi ILIKE $1::text`;
    }

    const hasil = await pool.query(
      `${SELECT_LAYANAN} ${filter} ORDER BY l.urutan ASC NULLS LAST, l.id_layanan ASC`,
      parameter
    );

    res.json({ layanan: hasil.rows.map(serializeLayanan) });
  })
);

router.post(
  "/layanan",
  asyncHandler(async (req, res) => {
    const data = bacaPayloadLayanan(req.body);

    const duplikat = await pool.query(
      `SELECT 1 FROM layanan_penerbitan
       WHERE lower(nama_layanan) = lower($1::character varying) LIMIT 1`,
      [data.nama]
    );
    if (duplikat.rows.length > 0) {
      throw conflict("Nama layanan sudah digunakan");
    }

    const urutan = await pool.query(
      "SELECT COALESCE(MAX(urutan), 0) + 1 AS berikutnya FROM layanan_penerbitan"
    );

    const hasil = await pool.query(
      `INSERT INTO layanan_penerbitan
         (nama_layanan, deskripsi, ketentuan, benefit, biaya, satuan, maks_penulis,
          bestseller, aktif, urutan, updated_at)
       VALUES ($1::character varying, $2::text, $3::text, $4::text, $5::numeric, $6::character varying,
               $7::integer, $8::boolean, $9::boolean, $10::integer, now())
       RETURNING id_layanan`,
      [
        data.nama,
        data.deskripsi,
        data.ketentuan,
        data.benefit,
        data.biaya,
        data.satuan,
        data.maksPenulis,
        data.bestseller,
        keBoolean(req.body.aktif, true),
        urutan.rows[0].berikutnya,
      ]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Layanan",
      objek: "Layanan",
      detail: `Tambah layanan ${data.nama}`,
    });

    const baru = await pool.query(`${SELECT_LAYANAN} WHERE l.id_layanan = $1::integer`, [
      hasil.rows[0].id_layanan,
    ]);

    res.status(201).json({
      message: "Layanan berhasil ditambahkan",
      layanan: serializeLayanan(baru.rows[0]),
    });
  })
);

router.patch(
  "/layanan/:id",
  asyncHandler(async (req, res) => {
    const idLayanan = keInteger(req.params.id, "ID layanan");
    const cek = await pool.query(
      "SELECT * FROM layanan_penerbitan WHERE id_layanan = $1::integer LIMIT 1",
      [idLayanan]
    );
    if (cek.rows.length === 0) throw notFound("Layanan tidak ditemukan");

    // PATCH bersifat parsial: field yang tidak dikirim memakai nilai lama agar
    // klien tidak wajib mengirim ulang seluruh payload.
    const lama = cek.rows[0];
    const data = bacaPayloadLayanan({
      nama_layanan: lama.nama_layanan,
      deskripsi: lama.deskripsi ?? "",
      ketentuan: lama.ketentuan ?? "",
      benefit: lama.benefit ?? "",
      biaya: lama.biaya,
      satuan: lama.satuan ?? "paket",
      maks_penulis: lama.maks_penulis,
      bestseller: lama.bestseller,
      ...req.body,
    });

    const duplikat = await pool.query(
      `SELECT 1 FROM layanan_penerbitan
       WHERE lower(nama_layanan) = lower($1::character varying)
         AND id_layanan <> $2::integer
       LIMIT 1`,
      [data.nama, idLayanan]
    );
    if (duplikat.rows.length > 0) {
      throw conflict("Nama layanan sudah digunakan");
    }

    const hasil = await pool.query(
      `UPDATE layanan_penerbitan
       SET nama_layanan = $1::character varying,
           deskripsi = $2::text,
           ketentuan = $3::text,
           benefit = $4::text,
           biaya = $5::numeric,
           satuan = $6::character varying,
           maks_penulis = $7::integer,
           bestseller = $8::boolean,
           aktif = $9::boolean,
           updated_at = now()
       WHERE id_layanan = $10::integer
       RETURNING id_layanan`,
      [
        data.nama,
        data.deskripsi,
        data.ketentuan,
        data.benefit,
        data.biaya,
        data.satuan,
        data.maksPenulis,
        data.bestseller,
        keBoolean(req.body.aktif, true),
        idLayanan,
      ]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Layanan",
      objek: "Layanan",
      detail: `Perbarui layanan ${data.nama}`,
    });

    const diperbarui = await pool.query(
      `${SELECT_LAYANAN} WHERE l.id_layanan = $1::integer`,
      [hasil.rows[0].id_layanan]
    );

    res.json({
      message: "Layanan berhasil diperbarui",
      layanan: serializeLayanan(diperbarui.rows[0]),
    });
  })
);

router.patch(
  "/layanan/:id/status",
  asyncHandler(async (req, res) => {
    const idLayanan = keInteger(req.params.id, "ID layanan");
    const aktif = keBoolean(req.body.aktif);

    const hasil = await pool.query(
      `UPDATE layanan_penerbitan
       SET aktif = $1::boolean, updated_at = now()
       WHERE id_layanan = $2::integer
       RETURNING id_layanan, nama_layanan, aktif`,
      [aktif, idLayanan]
    );

    if (hasil.rows.length === 0) throw notFound("Layanan tidak ditemukan");
    const layanan = hasil.rows[0];

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: aktif ? "Ubah Layanan" : "Nonaktifkan Layanan",
      objek: "Layanan",
      detail: `${layanan.nama_layanan} -> ${aktif ? "aktif" : "nonaktif"}`,
    });

    res.json({
      message: `Layanan ${layanan.nama_layanan} ${aktif ? "diaktifkan" : "dinonaktifkan"}`,
      aktif: layanan.aktif,
    });
  })
);

// Ubah urutan layanan dengan menukar posisi satu langkah.
router.patch(
  "/layanan/:id/urutan",
  asyncHandler(async (req, res) => {
    const idLayanan = keInteger(req.params.id, "ID layanan");
    const arah = pilihanValid(teks(req.body.arah), ["naik", "turun"], "Arah");

    const semua = await pool.query(
      "SELECT id_layanan, urutan FROM layanan_penerbitan ORDER BY urutan ASC NULLS LAST, id_layanan ASC"
    );

    const index = semua.rows.findIndex(
      (row) => Number(row.id_layanan) === Number(idLayanan)
    );
    if (index === -1) throw notFound("Layanan tidak ditemukan");

    const target = arah === "naik" ? index - 1 : index + 1;
    if (target < 0 || target >= semua.rows.length) {
      throw badRequest("Layanan sudah berada di posisi paling ujung");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Tulis ulang urutan secara berurutan agar tidak ada nilai ganda.
      const urutanBaru = [...semua.rows];
      [urutanBaru[index], urutanBaru[target]] = [urutanBaru[target], urutanBaru[index]];

      for (let i = 0; i < urutanBaru.length; i += 1) {
        await client.query(
          "UPDATE layanan_penerbitan SET urutan = $1::integer WHERE id_layanan = $2::integer",
          [i + 1, urutanBaru[i].id_layanan]
        );
      }

      await catatLog(
        {
          id_pengguna: req.user.id_pengguna,
          role: req.user.role,
          aksi: "Ubah Layanan",
          objek: "Layanan",
          detail: `Ubah urutan layanan (${arah})`,
        },
        client
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const hasil = await pool.query(
      `${SELECT_LAYANAN} ORDER BY l.urutan ASC NULLS LAST, l.id_layanan ASC`
    );

    res.json({
      message: "Urutan layanan diperbarui",
      layanan: hasil.rows.map(serializeLayanan),
    });
  })
);

router.delete(
  "/layanan/:id",
  asyncHandler(async (req, res) => {
    const idLayanan = keInteger(req.params.id, "ID layanan");

    const cek = await pool.query(
      `SELECT l.id_layanan, l.nama_layanan,
              (SELECT COUNT(*)::int FROM naskah n WHERE n.id_layanan = l.id_layanan) AS dipakai
       FROM layanan_penerbitan l
       WHERE l.id_layanan = $1::integer
       LIMIT 1`,
      [idLayanan]
    );

    if (cek.rows.length === 0) throw notFound("Layanan tidak ditemukan");
    if (Number(cek.rows[0].dipakai) > 0) {
      throw conflict(
        "Layanan sudah dipakai naskah. Nonaktifkan saja agar riwayat tetap utuh."
      );
    }

    await pool.query("DELETE FROM layanan_penerbitan WHERE id_layanan = $1::integer", [
      idLayanan,
    ]);

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Layanan",
      objek: "Layanan",
      detail: `Hapus layanan ${cek.rows[0].nama_layanan}`,
    });

    res.json({ message: "Layanan berhasil dihapus" });
  })
);

// ============================================================
// KELOLA STATUS NASKAH
// ============================================================
const serializeStatus = (row) => ({
  id_status: row.id_status,
  nama_status: row.nama_status,
  deskripsi: row.deskripsi,
  urutan: row.urutan,
  terhubung: row.terhubung,
  dipakai: Number(row.dipakai ?? 0),
});

const SELECT_STATUS = `
  SELECT s.id_status, s.nama_status, s.deskripsi, s.urutan, s.terhubung,
         (SELECT COUNT(*)::int FROM naskah n WHERE n.id_status = s.id_status) AS dipakai
  FROM status_naskah s
`;

router.get(
  "/status",
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `${SELECT_STATUS} ORDER BY s.urutan ASC NULLS LAST, s.id_status ASC`
    );
    res.json({ status: hasil.rows.map(serializeStatus) });
  })
);

const bacaPayloadStatus = (body) => {
  const nama = teks(body.nama_status);
  const deskripsi = teks(body.deskripsi).slice(0, 255) || null;

  if (!nama) throw badRequest("Nama status wajib diisi");
  if (nama.length > 100) throw badRequest("Nama status maksimal 100 karakter");

  return { nama, deskripsi, terhubung: keBoolean(body.terhubung, true) };
};

router.post(
  "/status",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const data = bacaPayloadStatus(req.body);

    const duplikat = await pool.query(
      `SELECT 1 FROM status_naskah
       WHERE lower(nama_status) = lower($1::character varying) LIMIT 1`,
      [data.nama]
    );
    if (duplikat.rows.length > 0) throw conflict("Nama status sudah digunakan");

    const urutan = await pool.query(
      "SELECT COALESCE(MAX(urutan), 0) + 1 AS berikutnya FROM status_naskah"
    );

    const hasil = await pool.query(
      `INSERT INTO status_naskah (nama_status, deskripsi, urutan, terhubung)
       VALUES ($1::character varying, $2::character varying, $3::integer, $4::boolean)
       RETURNING id_status`,
      [data.nama, data.deskripsi, urutan.rows[0].berikutnya, data.terhubung]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Status Naskah",
      objek: "Status Naskah",
      detail: `Tambah status ${data.nama}`,
    });

    const baru = await pool.query(`${SELECT_STATUS} WHERE s.id_status = $1::integer`, [
      hasil.rows[0].id_status,
    ]);

    res.status(201).json({
      message: "Status berhasil ditambahkan",
      status: serializeStatus(baru.rows[0]),
    });
  })
);

router.patch(
  "/status/:id",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idStatus = keInteger(req.params.id, "ID status");
    const data = bacaPayloadStatus(req.body);

    const duplikat = await pool.query(
      `SELECT 1 FROM status_naskah
       WHERE lower(nama_status) = lower($1::character varying)
         AND id_status <> $2::integer
       LIMIT 1`,
      [data.nama, idStatus]
    );
    if (duplikat.rows.length > 0) throw conflict("Nama status sudah digunakan");

    const hasil = await pool.query(
      `UPDATE status_naskah
       SET nama_status = $1::character varying,
           deskripsi = $2::character varying,
           terhubung = $3::boolean
       WHERE id_status = $4::integer
       RETURNING id_status`,
      [data.nama, data.deskripsi, data.terhubung, idStatus]
    );

    if (hasil.rows.length === 0) throw notFound("Status tidak ditemukan");

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Status Naskah",
      objek: "Status Naskah",
      detail: `Perbarui status ${data.nama}`,
    });

    const diperbarui = await pool.query(
      `${SELECT_STATUS} WHERE s.id_status = $1::integer`,
      [hasil.rows[0].id_status]
    );

    res.json({
      message: "Status berhasil diperbarui",
      status: serializeStatus(diperbarui.rows[0]),
    });
  })
);

// Ubah urutan status dengan menukar posisi satu langkah.
router.patch(
  "/status/:id/urutan",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idStatus = keInteger(req.params.id, "ID status");
    const arah = pilihanValid(teks(req.body.arah), ["naik", "turun"], "Arah");

    const semua = await pool.query(
      "SELECT id_status, urutan FROM status_naskah ORDER BY urutan ASC NULLS LAST, id_status ASC"
    );

    const index = semua.rows.findIndex(
      (row) => Number(row.id_status) === Number(idStatus)
    );
    if (index === -1) throw notFound("Status tidak ditemukan");

    const target = arah === "naik" ? index - 1 : index + 1;
    if (target < 0 || target >= semua.rows.length) {
      throw badRequest("Status sudah berada di posisi paling ujung");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Tulis ulang urutan secara berurutan agar tidak ada nilai ganda.
      const urutanBaru = [...semua.rows];
      [urutanBaru[index], urutanBaru[target]] = [urutanBaru[target], urutanBaru[index]];

      for (let i = 0; i < urutanBaru.length; i += 1) {
        await client.query(
          "UPDATE status_naskah SET urutan = $1::integer WHERE id_status = $2::integer",
          [i + 1, urutanBaru[i].id_status]
        );
      }

      await catatLog(
        {
          id_pengguna: req.user.id_pengguna,
          role: req.user.role,
          aksi: "Ubah Status Naskah",
          objek: "Status Naskah",
          detail: `Ubah urutan status (${arah})`,
        },
        client
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }

    const hasil = await pool.query(
      `${SELECT_STATUS} ORDER BY s.urutan ASC NULLS LAST, s.id_status ASC`
    );

    res.json({
      message: "Urutan status diperbarui",
      status: hasil.rows.map(serializeStatus),
    });
  })
);

router.delete(
  "/status/:id",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idStatus = keInteger(req.params.id, "ID status");

    const cek = await pool.query(
      `SELECT s.id_status, s.nama_status, s.urutan,
              (SELECT COUNT(*)::int FROM naskah n WHERE n.id_status = s.id_status) AS dipakai
       FROM status_naskah s
       WHERE s.id_status = $1::integer
       LIMIT 1`,
      [idStatus]
    );

    if (cek.rows.length === 0) throw notFound("Status tidak ditemukan");
    if (Number(cek.rows[0].dipakai) > 0) {
      throw conflict(
        "Status masih dipakai naskah. Pindahkan naskah ke status lain sebelum menghapus."
      );
    }

    await pool.query("DELETE FROM status_naskah WHERE id_status = $1::integer", [idStatus]);

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Status Naskah",
      objek: "Status Naskah",
      detail: `Hapus status ${cek.rows[0].nama_status}`,
    });

    res.json({ message: "Status berhasil dihapus" });
  })
);

// ============================================================
// KELOLA PENGGUNA
// ============================================================
const serializePengguna = (row) => ({
  id_pengguna: row.id_pengguna,
  nama_lengkap: row.nama_lengkap,
  email: row.email,
  no_kontak: row.no_kontak,
  institusi: row.institusi,
  role: row.role,
  aktif: row.aktif,
  created_at: row.created_at,
  jumlah_naskah: Number(row.jumlah_naskah ?? 0),
});

const SELECT_PENGGUNA = `
  SELECT u.id_pengguna, u.nama_lengkap, u.email, u.no_kontak, u.institusi,
         u.role, u.aktif, u.created_at,
         (SELECT COUNT(*)::int FROM naskah n
           WHERE n.id_penulis = u.id_pengguna AND n.dihapus_pada IS NULL) AS jumlah_naskah
  FROM pengguna u
`;

router.get(
  "/pengguna",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const role = teks(req.query.role);
    const status = teks(req.query.status);
    const parameter = [];
    const syarat = [];

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      const i = parameter.length;
      syarat.push(
        `(u.nama_lengkap ILIKE $${i}::text OR u.email ILIKE $${i}::text
          OR u.no_kontak ILIKE $${i}::text)`
      );
    }

    if (role && role !== "semua") {
      parameter.push(pilihanValid(role, ROLE_VALID, "Role"));
      syarat.push(`u.role = $${parameter.length}::character varying`);
    }

    if (status === "aktif") syarat.push("u.aktif = true");
    if (status === "nonaktif") syarat.push("u.aktif = false");

    const hasil = await pool.query(
      `${SELECT_PENGGUNA}
       ${syarat.length ? `WHERE ${syarat.join(" AND ")}` : ""}
       ORDER BY u.created_at DESC NULLS LAST, u.id_pengguna DESC`,
      parameter
    );

    res.json({ pengguna: hasil.rows.map(serializePengguna) });
  })
);

// Super admin menambahkan pengguna baru (admin atau penulis). Email/nomor
// WhatsApp tetap unik; password disimpan ter-encrypt.
router.post(
  "/pengguna",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const namaLengkap = teks(req.body.nama_lengkap);
    if (!namaLengkap) throw badRequest("Nama lengkap wajib diisi");
    if (namaLengkap.length > 150)
      throw badRequest("Nama lengkap maksimal 150 karakter");

    const email = teks(req.body.email);
    if (!validasiEmail(email)) throw badRequest("Email tidak valid");

    const noKontak = normalisasiNomor(req.body.no_kontak);
    if (!noKontak) throw badRequest("Nomor kontak WhatsApp wajib diisi");

    const role =
      req.body.role === undefined
        ? "penulis"
        : pilihanValid(teks(req.body.role), ROLE_VALID, "Role");

    const password = teks(req.body.password);
    if (!password || password.length < 6)
      throw badRequest("Password minimal 6 karakter");

    const aktif = keBoolean(req.body.aktif, true);

    const duplikat = await pool.query(
      "SELECT id_pengguna FROM pengguna WHERE LOWER(email) = LOWER($1) LIMIT 1",
      [email]
    );
    if (duplikat.rows.length > 0) {
      throw conflict("Email sudah terdaftar");
    }

    const hash = await bcrypt.hash(password, 12);

    const hasil = await pool.query(
      `INSERT INTO pengguna (nama_lengkap, email, no_kontak, role, password, aktif, created_at, updated_at)
       VALUES ($1::character varying, $2::character varying, $3::character varying,
               $4::character varying, $5::character varying, $6::boolean, now(), now())
       RETURNING id_pengguna`,
      [namaLengkap, email, noKontak, role, hash, aktif]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Tambah Pengguna",
      objek: "Pengguna",
      detail: `${namaLengkap} -> ${role} (${aktif ? "aktif" : "nonaktif"})`,
    });

    const dibuat = await pool.query(
      `${SELECT_PENGGUNA} WHERE u.id_pengguna = $1::integer`,
      [hasil.rows[0].id_pengguna]
    );

    res.status(201).json({
      message: "Pengguna berhasil ditambahkan",
      pengguna: serializePengguna(dibuat.rows[0]),
    });
  })
);

// Super admin boleh mengubah nama, institusi, peran & status akun.
// Email/nomor WhatsApp tetap hanya bisa diganti pemilik akun lewat
// PUT /auth/profile dengan verifikasi. Admin biasa hanya dapat
// melihat daftar pengguna.
router.patch(
  "/pengguna/:id",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idPengguna = keInteger(req.params.id, "ID pengguna");

    const cek = await pool.query(
      "SELECT id_pengguna, nama_lengkap, institusi, role FROM pengguna WHERE id_pengguna = $1::integer LIMIT 1",
      [idPengguna]
    );
    if (cek.rows.length === 0) throw notFound("Pengguna tidak ditemukan");

    const role =
      req.body.role === undefined
        ? cek.rows[0].role
        : pilihanValid(teks(req.body.role), ROLE_VALID, "Role");
    const aktif = keBoolean(req.body.aktif, true);

    const namaLengkap =
      req.body.nama_lengkap === undefined
        ? cek.rows[0].nama_lengkap
        : teks(req.body.nama_lengkap);
    if (!namaLengkap) throw badRequest("Nama lengkap wajib diisi");
    if (namaLengkap.length > 150)
      throw badRequest("Nama lengkap maksimal 150 karakter");

    const institusiMentah =
      req.body.institusi === undefined ? cek.rows[0].institusi : teks(req.body.institusi);
    if (institusiMentah && institusiMentah.length > 255)
      throw badRequest("Institusi maksimal 255 karakter");
    const institusi = institusiMentah || null;

    // Cegah super admin menurunkan/menonaktifkan akunnya sendiri agar
    // tidak ada kemungkinan kehilangan akses panel.
    if (Number(idPengguna) === Number(req.user.id_pengguna)) {
      if (role !== "super_admin") {
        throw badRequest("Tidak dapat menurunkan peran akun sendiri");
      }
      if (!aktif) {
        throw badRequest("Tidak dapat menonaktifkan akun sendiri");
      }
    }

    const hasil = await pool.query(
      `UPDATE pengguna
       SET nama_lengkap = $1::character varying, institusi = $2::character varying,
           role = $3::character varying, aktif = $4::boolean, updated_at = now()
       WHERE id_pengguna = $5::integer
       RETURNING id_pengguna`,
      [namaLengkap, institusi, role, aktif, idPengguna]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Pengguna",
      objek: "Pengguna",
      detail: `${namaLengkap} -> ${role} (${aktif ? "aktif" : "nonaktif"})`,
    });

    const diperbarui = await pool.query(`${SELECT_PENGGUNA} WHERE u.id_pengguna = $1::integer`, [
      hasil.rows[0].id_pengguna,
    ]);

    res.json({
      message: "Data pengguna berhasil diperbarui",
      pengguna: serializePengguna(diperbarui.rows[0]),
    });
  })
);

// ============================================================
// LOG AKTIVITAS (hanya baca)
// ============================================================
router.get(
  "/log",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const kata = teks(req.query.q);
    const role = teks(req.query.role);
    const aksi = teks(req.query.aksi);
    const pengguna = teks(req.query.pengguna);
    const parameter = [];
    const syarat = [];

    if (kata) {
      parameter.push(`%${escapeLike(kata)}%`);
      const i = parameter.length;
      syarat.push(
        `(l.aksi ILIKE $${i}::text OR l.objek ILIKE $${i}::text
          OR l.detail ILIKE $${i}::text OR u.nama_lengkap ILIKE $${i}::text)`
      );
    }

    if (role && role !== "Semua role" && role !== "semua") {
      parameter.push(pilihanValid(role, ROLE_VALID, "Role"));
      syarat.push(`l.role = $${parameter.length}::character varying`);
    }

    if (aksi && aksi !== "Semua aksi" && aksi !== "semua") {
      parameter.push(aksi);
      syarat.push(`l.aksi = $${parameter.length}::character varying`);
    }

    if (pengguna && pengguna !== "Semua pengguna" && pengguna !== "semua") {
      parameter.push(pengguna);
      syarat.push(`u.nama_lengkap = $${parameter.length}::character varying`);
    }

    const hasil = await pool.query(
      `SELECT l.id_log, l.aksi, l.objek, l.detail, l.role, l.created_at,
              u.nama_lengkap
       FROM log_aktivitas l
       LEFT JOIN pengguna u ON u.id_pengguna = l.id_pengguna
       ${syarat.length ? `WHERE ${syarat.join(" AND ")}` : ""}
       ORDER BY l.created_at DESC NULLS LAST, l.id_log DESC`,
      parameter
    );

    // Daftar pilihan filter diambil dari seluruh data agar dropdown stabil
    // walau filter sedang aktif.
    const opsi = await pool.query(
      `SELECT DISTINCT l.aksi FROM log_aktivitas l ORDER BY l.aksi ASC`
    );
    const opsiPengguna = await pool.query(
      `SELECT DISTINCT u.nama_lengkap
       FROM log_aktivitas l
       JOIN pengguna u ON u.id_pengguna = l.id_pengguna
       ORDER BY u.nama_lengkap ASC`
    );

    res.json({
      log: hasil.rows.map((row) => ({
        id_log: row.id_log,
        aksi: row.aksi,
        objek: row.objek,
        detail: row.detail,
        role: row.role,
        pengguna: row.nama_lengkap ?? "Sistem",
        created_at: row.created_at,
      })),
      opsi_aksi: opsi.rows.map((row) => row.aksi),
      opsi_pengguna: opsiPengguna.rows.map((row) => row.nama_lengkap),
    });
  })
);

// ============================================================
// TEMPLATE NOTIFIKASI
// ============================================================
const serializeTemplate = (row) => ({
  id_template: row.id_template,
  nama: row.nama,
  deskripsi: row.deskripsi,
  subjek: row.subjek,
  isi: row.isi,
  jenis: row.jenis,
  diperbarui: row.diperbarui,
  created_at: row.created_at,
});

router.get(
  "/template",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const hasil = await pool.query(
      `SELECT id_template, nama, deskripsi, subjek, isi, jenis, diperbarui, created_at
       FROM template_notifikasi
       ORDER BY nama ASC`
    );

    res.json({ template: hasil.rows.map(serializeTemplate) });
  })
);

// id_template dibuat dari nama: huruf kecil, non-alfanumerik menjadi "-",
// strip berlebih dibuang; nama kosong menghasilkan "template".
const slugTemplate = (nama) =>
  nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "template";

router.post(
  "/template",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const nama = teks(req.body.nama);
    const deskripsi = teks(req.body.deskripsi) || null;
    const subjek = teks(req.body.subjek);
    const isi = teks(req.body.isi);
    const jenis = pilihanValid(teks(req.body.jenis), ["email", "sistem"], "Jenis");

    if (!nama) throw badRequest("Nama template wajib diisi");
    if (nama.length > 150) throw badRequest("Nama template maksimal 150 karakter");
    if (!subjek) throw badRequest("Subjek template wajib diisi");
    if (subjek.length > 255) throw badRequest("Subjek maksimal 255 karakter");
    if (!isi) throw badRequest("Isi template wajib diisi");

    const dasar = slugTemplate(nama);
    let idTemplate = dasar;
    let suffix = 2;
    for (;;) {
      const cek = await pool.query(
        "SELECT 1 FROM template_notifikasi WHERE id_template = $1::character varying LIMIT 1",
        [idTemplate]
      );
      if (cek.rows.length === 0) break;
      idTemplate = `${dasar}-${suffix}`;
      suffix += 1;
    }

    const hasil = await pool.query(
      `INSERT INTO template_notifikasi (id_template, nama, deskripsi, subjek, isi, jenis, diperbarui)
       VALUES ($1::character varying, $2::character varying, $3::text,
               $4::character varying, $5::text, $6::character varying, now())
       RETURNING id_template, nama, deskripsi, subjek, isi, jenis, diperbarui, created_at`,
      [idTemplate, nama, deskripsi, subjek, isi, jenis]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Tambah Template",
      objek: "Template Notifikasi",
      detail: `Tambah template ${nama}`,
    });

    res.status(201).json({
      message: "Template berhasil ditambahkan",
      template: serializeTemplate(hasil.rows[0]),
    });
  })
);

router.patch(
  "/template/:id",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const idTemplate = teks(req.params.id);
    const subjek = teks(req.body.subjek);
    const isi = teks(req.body.isi);
    const jenis = pilihanValid(teks(req.body.jenis), ["email", "sistem"], "Jenis");

    if (!subjek) throw badRequest("Subjek template wajib diisi");
    if (subjek.length > 255) throw badRequest("Subjek maksimal 255 karakter");
    if (!isi) throw badRequest("Isi template wajib diisi");

    const cek = await pool.query(
      `SELECT id_template, nama, deskripsi FROM template_notifikasi
       WHERE id_template = $1::character varying LIMIT 1`,
      [idTemplate]
    );
    if (cek.rows.length === 0) throw notFound("Template tidak ditemukan");

    // Nama/deskripsi opsional: tidak dikirim mempertahankan nilai lama.
    const nama =
      req.body.nama === undefined ? cek.rows[0].nama : teks(req.body.nama);
    if (!nama) throw badRequest("Nama template wajib diisi");
    if (nama.length > 150) throw badRequest("Nama template maksimal 150 karakter");

    const deskripsi =
      req.body.deskripsi === undefined
        ? cek.rows[0].deskripsi
        : teks(req.body.deskripsi) || null;

    const hasil = await pool.query(
      `UPDATE template_notifikasi
       SET nama = $1::character varying,
           deskripsi = $2::text,
           subjek = $3::character varying,
           isi = $4::text,
           jenis = $5::character varying,
           diperbarui = now()
       WHERE id_template = $6::character varying
       RETURNING id_template, nama, deskripsi, subjek, isi, jenis, diperbarui, created_at`,
      [nama, deskripsi, subjek, isi, jenis, idTemplate]
    );

    if (hasil.rows.length === 0) throw notFound("Template tidak ditemukan");

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Template",
      objek: "Template Notifikasi",
      detail: `Perbarui template ${hasil.rows[0].nama}`,
    });

    res.json({
      message: "Template berhasil disimpan",
      template: serializeTemplate(hasil.rows[0]),
    });
  })
);

// ============================================================
// PENGATURAN SISTEM
// ============================================================
// Nilai disimpan sebagai satu baris JSONB dengan kunci 'umum'. Kunci yang
// tidak dikenal diabaikan agar struktur JSON tetap stabil.
const KUNCI_PENGATURAN = {
  teks: ["namaCV", "logo", "email", "wa1", "wa2", "alamat", "bank", "rekening", "atasNama"],
  angka: ["maxNaskah", "maxBukti", "tokenReset"],
  daftar: ["formatNaskah", "formatBukti"],
};

const FORMAT_NASKAH_VALID = ["PDF", "DOC", "DOCX"];
const FORMAT_BUKTI_VALID = ["JPG", "PNG", "JPEG"];

const ambilPengaturan = async (client = pool) => {
  const hasil = await client.query(
    "SELECT nilai, updated_at FROM pengaturan_sistem WHERE kunci = 'umum' LIMIT 1"
  );
  return {
    nilai: hasil.rows[0]?.nilai ?? {},
    updated_at: hasil.rows[0]?.updated_at ?? null,
  };
};

const bacaPayloadPengaturan = (body) => {
  const nilai = {};

  for (const kunci of KUNCI_PENGATURAN.teks) {
    if (body[kunci] === undefined) continue;
    const isi = teks(body[kunci]);
    if (isi.length > (kunci === "alamat" ? 500 : 255)) {
      throw badRequest(`Nilai ${kunci} terlalu panjang`);
    }
    nilai[kunci] = isi;
  }

  for (const kunci of KUNCI_PENGATURAN.angka) {
    if (body[kunci] === undefined || body[kunci] === null || body[kunci] === "") continue;
    const angka = keAngka(body[kunci], kunci);
    if (angka <= 0) throw badRequest(`Nilai ${kunci} harus lebih dari 0`);
    nilai[kunci] = Math.round(angka);
  }

  if (nilai.email !== undefined && nilai.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nilai.email)) {
    throw badRequest("Email resmi tidak valid");
  }

  if (nilai.tokenReset !== undefined && ![15, 30, 60].includes(nilai.tokenReset)) {
    throw badRequest("Masa berlaku token reset harus 15, 30, atau 60 menit");
  }

  if (nilai.maxNaskah !== undefined && nilai.maxNaskah > 100) {
    throw badRequest("Batas ukuran naskah maksimal 100 MB");
  }

  if (nilai.maxBukti !== undefined && nilai.maxBukti > 50) {
    throw badRequest("Batas ukuran bukti transfer maksimal 50 MB");
  }

  if (body.formatNaskah !== undefined) {
    if (!Array.isArray(body.formatNaskah) || body.formatNaskah.length === 0) {
      throw badRequest("Format naskah minimal satu pilihan");
    }
    nilai.formatNaskah = body.formatNaskah.map((f) =>
      pilihanValid(String(f).toUpperCase(), FORMAT_NASKAH_VALID, "Format naskah")
    );
  }

  if (body.formatBukti !== undefined) {
    if (!Array.isArray(body.formatBukti) || body.formatBukti.length === 0) {
      throw badRequest("Format bukti transfer minimal satu pilihan");
    }
    nilai.formatBukti = body.formatBukti.map((f) =>
      pilihanValid(String(f).toUpperCase(), FORMAT_BUKTI_VALID, "Format bukti transfer")
    );
  }

  return nilai;
};

router.get(
  "/pengaturan",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const { nilai, updated_at } = await ambilPengaturan();
    res.json({ pengaturan: nilai, updated_at });
  })
);

router.patch(
  "/pengaturan",
  hanyaSuperAdmin,
  asyncHandler(async (req, res) => {
    const perubahan = bacaPayloadPengaturan(req.body);

    if (Object.keys(perubahan).length === 0) {
      throw badRequest("Tidak ada perubahan pengaturan yang dikirim");
    }

    const { nilai: lama } = await ambilPengaturan();
    const gabungan = { ...lama, ...perubahan };

    const hasil = await pool.query(
      `INSERT INTO pengaturan_sistem (kunci, nilai, updated_at)
       VALUES ('umum', $1::jsonb, now())
       ON CONFLICT (kunci) DO UPDATE
         SET nilai = EXCLUDED.nilai, updated_at = now()
       RETURNING nilai, updated_at`,
      [JSON.stringify(gabungan)]
    );

    await catatLog({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Pengaturan",
      objek: "Pengaturan Sistem",
      detail: `Perbarui: ${Object.keys(perubahan).join(", ")}`,
    });

    res.json({
      message: "Pengaturan sistem berhasil disimpan",
      pengaturan: hasil.rows[0].nilai,
      updated_at: hasil.rows[0].updated_at,
    });
  })
);

// Unggah logo penerbit. Berkas disimpan privat; akses lewat /api/pengaturan/logo.
router.post(
  "/pengaturan/logo",
  hanyaSuperAdmin,
  uploadLogo.single("logo"),
  asyncHandler(async (req, res) => {
    if (!req.file) throw badRequest("Berkas logo wajib diunggah");

    const relatif = pathRelatifUpload(req.file);

    try {
      const { nilai: lama } = await ambilPengaturan();
      const logoLama = lama.logo_file;

      const gabungan = {
        ...lama,
        logo: req.file.originalname,
        logo_file: relatif,
        logo_diperbarui: new Date().toISOString(),
      };

      await pool.query(
        `INSERT INTO pengaturan_sistem (kunci, nilai, updated_at)
         VALUES ('umum', $1::jsonb, now())
         ON CONFLICT (kunci) DO UPDATE
           SET nilai = EXCLUDED.nilai, updated_at = now()`,
        [JSON.stringify(gabungan)]
      );

      // Hapus logo lama setelah pengaturan baru tersimpan.
      if (logoLama && logoLama !== relatif) {
        await hapusFileUpload(logoLama);
      }

      await catatLog({
        id_pengguna: req.user.id_pengguna,
        role: req.user.role,
        aksi: "Ubah Pengaturan",
        objek: "Pengaturan Sistem",
        detail: `Perbarui logo: ${req.file.originalname}`,
      });

      res.json({
        message: "Logo berhasil diperbarui",
        pengaturan: gabungan,
      });
    } catch (error) {
      // Jangan tinggalkan berkas yatim bila penyimpanan gagal.
      await hapusFileUpload(relatif);
      throw error;
    }
  })
);

export default router;
