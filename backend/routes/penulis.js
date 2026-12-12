import fs from "node:fs";
import path from "node:path";
import express from "express";
import pool from "../config/db.js";
import env from "../config/env.js";
import { protect, authorize } from "../middleware/auth.js";
import { uploadBukti, uploadPesananFields } from "../middleware/upload.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, notFound } from "../utils/AppError.js";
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

const hitungTotalBiaya = (layanan, jumlahBab) => {
  const biaya = Number(layanan.biaya ?? 0);

  if (layanan.satuan === "bab") {
    return biaya * Math.max(0, jumlahBab);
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
  daftar_penulis: Array.isArray(row.daftar_penulis)
    ? row.daftar_penulis
    : [{ nama: "", institusi: row.institusi_asal ?? "" }],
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
        ketentuan: row.layanan_ketentuan ?? "",
        benefit: row.layanan_benefit ?? "",
        maks_penulis: row.layanan_maks_penulis,
        bestseller: Boolean(row.layanan_bestseller),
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
         n.daftar_penulis, n.opsi_haki, n.catatan_penulis,
         n.id_layanan, l.nama_layanan AS layanan_nama,
         l.biaya AS layanan_biaya, l.satuan AS layanan_satuan,
         l.ketentuan AS layanan_ketentuan,
         l.benefit AS layanan_benefit,
         l.maks_penulis AS layanan_maks_penulis,
         l.bestseller AS layanan_bestseller,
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

  const [riwayat, pembayaran, histori] = await Promise.all([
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
    pool.query(
      `SELECT id_riwayat_pembayaran, id_pembayaran, kode_pesanan, judul,
              status_pembayaran, jumlah, bukti_transfer, bank_asal,
              nama_pengirim, catatan_admin, tanggal_unggah,
              tanggal_konfirmasi, id_admin, created_at, updated_at
       FROM riwayat_pembayaran
       WHERE id_naskah = $1::integer
       ORDER BY created_at DESC, id_riwayat_pembayaran DESC`,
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
    riwayat_pembayaran_histori: histori.rows.map((item) => ({
      id: item.id_riwayat_pembayaran,
      idPembayaran: item.id_pembayaran,
      kode: item.kode_pesanan,
      judul: item.judul,
      status: item.status_pembayaran,
      jumlah: Number(item.jumlah ?? 0),
      buktiUrl: item.bukti_transfer
        ? `/api/penulis/naskah/${idNaskah}/pembayaran/riwayat/${item.id_riwayat_pembayaran}/bukti/view`
        : null,
      waktu: item.created_at ?? "—",
      bank: item.bank_asal || "—",
      pengirim: item.nama_pengirim || "—",
      catatan: item.catatan_admin || "",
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

const uploadBuktiAman = (req, res, next) => {
  uploadBukti.single("bukti_transfer")(req, res, (error) => {
    if (!error) return next();

    if (req.file) {
      hapusFileUpload(pathRelatifUpload(req.file)).catch((err) =>
        console.warn("Gagal membersihkan upload:", err.message)
      );
    }
    next(error);
  });
};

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
      // Institusi asal selalu dari profil akun; nilai dari body diabaikan
      // agar hanya bisa diubah lewat edit profil.
      const institusi = teks(req.user.institusi);
      const catatan = teks(req.body.catatan_penulis);
      const bankAsal = teks(req.body.bank_asal);
      const namaPengirim = teks(req.body.nama_pengirim);
      let jumlahBab =
        req.body.jumlah_bab === undefined
          ? 1
          : keInteger(req.body.jumlah_bab, "Jumlah bab");

      // Penulis tambahan (ke-2 dst.) sebagai JSON string pada multipart.
      // Penulis 1 selalu dari profil akun; body tidak memuatnya.
      let penulisTambahan = [];
      const mentahTambahan = req.body.penulis_tambahan;
      if (mentahTambahan !== undefined && String(mentahTambahan).trim() !== "") {
        try {
          penulisTambahan = JSON.parse(mentahTambahan);
        } catch {
          throw badRequest("Daftar penulis tambahan tidak valid");
        }
      }
      if (!Array.isArray(penulisTambahan)) {
        throw badRequest("Daftar penulis tambahan tidak valid");
      }
      penulisTambahan = penulisTambahan.map((item, indeks) => {
        const nomor = indeks + 2;
        const nama = teks(item?.nama);
        const institusiPenulis = teks(item?.institusi);
        if (!nama) throw badRequest(`Nama penulis ke-${nomor} wajib diisi`);
        if (nama.length > 150) {
          throw badRequest(`Nama penulis ke-${nomor} maksimal 150 karakter`);
        }
        if (!institusiPenulis) {
          throw badRequest(`Institusi penulis ke-${nomor} wajib diisi`);
        }
        if (institusiPenulis.length > 255) {
          throw badRequest(`Institusi penulis ke-${nomor} maksimal 255 karakter`);
        }
        return { nama, institusi: institusiPenulis };
      });

      if (!judul) throw badRequest("Judul naskah wajib diisi");
      if (judul.length > 255) {
        throw badRequest("Judul naskah maksimal 255 karakter");
      }
      if (!institusi) {
        throw badRequest("Institusi belum diisi. Lengkapi profil akun terlebih dahulu.");
      }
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
      if (jumlahBab < 1 || jumlahBab > 100) {
        throw badRequest("Jumlah bab tidak valid");
      }

      const layananHasil = await pool.query(
        `SELECT id_layanan, nama_layanan, biaya, satuan, maks_penulis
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

      // Batas jumlah penulis dari kolom maks_penulis paket terpilih;
      // nilai kosong dianggap 1 (hanya pemesan).
      const maksPenulis = layanan.maks_penulis ?? 1;
      const daftarPenulis = [
        { nama: teks(req.user.nama_lengkap), institusi },
        ...penulisTambahan,
      ];
      if (daftarPenulis.length > maksPenulis) {
        throw badRequest(
          `Paket ${layanan.nama_layanan} maksimal ${maksPenulis} penulis`
        );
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
              daftar_penulis, opsi_haki, catatan_penulis, updated_at)
           VALUES
             ($1::character varying, $2::integer, $3::integer, $4::integer,
              $5::character varying, $6::character varying, $7::character varying,
              now(), $8::integer, $9::integer, $10::jsonb, false, $11::text, now())
           RETURNING id_naskah`,
          [
            kodePesanan,
            req.user.id_pengguna,
            layanan.id_layanan,
            statusHasil.rows[0].id_status,
            judul,
            institusi,
            fileNaskah,
            daftarPenulis.length,
            jumlahBab,
            JSON.stringify(daftarPenulis),
            catatan || null,
          ]
        );

        idNaskah = naskahHasil.rows[0].id_naskah;

        const pembayaranHasil = await client.query(
          `INSERT INTO pembayaran
             (id_naskah, bukti_transfer, jumlah, status_pembayaran,
              tanggal_unggah, bank_asal, nama_pengirim, updated_at)
           VALUES
             ($1::integer, $2::character varying, $3::numeric,
              'menunggu', now(), $4::character varying, $5::character varying, now())
           RETURNING id_pembayaran`,
          [idNaskah, fileBukti, totalBiaya, bankAsal || null, namaPengirim || null]
        );

        await simpanRiwayatPembayaranSaatIni(
          client,
          pembayaranHasil.rows[0].id_pembayaran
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

// Kirim ulang bukti pembayaran saat ditolak -------------------
router.post(
  "/naskah/:id/pembayaran/bukti",
  uploadBuktiAman,
  asyncHandler(async (req, res) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const berkasBukti = req.file ?? null;
    let commitBerhasil = false;

    try {
      if (!berkasBukti) throw badRequest("Bukti pembayaran wajib diunggah");

      const bankAsal = teks(req.body.bank_asal);
      if (!bankAsal) throw badRequest("Bank pengirim wajib diisi");
      if (bankAsal.length > 100)
        throw badRequest("Bank pengirim maksimal 100 karakter");

      const namaPengirim = teks(req.body.nama_pengirim);
      if (!namaPengirim) throw badRequest("Nama pengirim wajib diisi");
      if (namaPengirim.length > 150)
        throw badRequest("Nama pengirim maksimal 150 karakter");

      const batasBukti = env.batasUpload.buktiMb * 1024 * 1024;
      if (berkasBukti.size > batasBukti) {
        throw badRequest(
          `Ukuran bukti pembayaran maksimal ${env.batasUpload.buktiMb} MB`
        );
      }

      const fileBukti = pathRelatifUpload(berkasBukti);

      const client = await pool.connect();
      try {
        await client.query("BEGIN");

        const hasil = await client.query(
          `SELECT p.id_pembayaran, p.id_naskah, p.status_pembayaran, p.jumlah,
                  p.bukti_transfer, p.bank_asal, p.nama_pengirim, p.catatan_admin,
                  p.tanggal_unggah, p.tanggal_konfirmasi, p.id_admin,
                  n.kode_pesanan, n.judul
           FROM pembayaran p
           JOIN naskah n ON n.id_naskah = p.id_naskah
           WHERE p.id_naskah = $1::integer
             AND n.id_penulis = $2::integer
             AND n.dihapus_pada IS NULL
           ORDER BY p.id_pembayaran DESC
           LIMIT 1`,
          [idNaskah, req.user.id_pengguna]
        );

        if (hasil.rows.length === 0) {
          throw notFound("Pembayaran naskah tidak ditemukan");
        }

        const pembayaran = hasil.rows[0];
        if (pembayaran.status_pembayaran !== "ditolak") {
          throw conflict(
            "Bukti pembayaran hanya dapat dikirim ulang jika pembayaran ditolak"
          );
        }

        await client.query(
          `UPDATE pembayaran
           SET bukti_transfer = $1::character varying,
               bank_asal = $2::character varying,
               nama_pengirim = $3::character varying,
               status_pembayaran = 'menunggu',
               catatan_admin = NULL,
               tanggal_unggah = now(),
               tanggal_konfirmasi = NULL,
               id_admin = NULL,
               updated_at = now()
           WHERE id_pembayaran = $4::integer`,
          [fileBukti, bankAsal, namaPengirim, pembayaran.id_pembayaran]
        );

        await simpanRiwayatPembayaranSaatIni(client, pembayaran.id_pembayaran);

        await catatLog(
          {
            id_pengguna: req.user.id_pengguna,
            role: req.user.role,
            aksi: "Kirim Ulang Bukti Pembayaran",
            objek: "Pembayaran",
            detail: `${pembayaran.kode_pesanan} - ${pembayaran.judul}`,
          },
          client
        );

        await buatNotifikasi(client, {
          id_pengguna: req.user.id_pengguna,
          id_naskah: idNaskah,
          judul: "Pembayaran berhasil diupload",
          pesan:
            "Bukti pembayaran terbaru berhasil dikirim. Status pembayaran kembali menunggu verifikasi admin.",
          jenis: "pembayaran",
          kanal: "sistem",
        });

        await client.query("COMMIT");
        commitBerhasil = true;
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }

      // Bukti lama tidak dihapus karena disimpan sebagai bukti riwayat pembayaran.
      const naskah = await ambilDetailNaskah(idNaskah, req.user.id_pengguna);
      res.json({
        message: "Bukti pembayaran terbaru berhasil dikirim",
        naskah,
      });
    } finally {
      if (!commitBerhasil && berkasBukti) {
        await hapusFileUpload(pathRelatifUpload(berkasBukti)).catch(() => {});
      }
    }
  })
);

// Lihat bukti riwayat pembayaran (hanya pemilik naskah) -----------
router.get(
  "/naskah/:id/pembayaran/riwayat/:id_riwayat/bukti/view",
  asyncHandler(async (req, res, next) => {
    const idNaskah = keInteger(req.params.id, "ID naskah");
    const idRiwayat = keInteger(
      req.params.id_riwayat,
      "ID riwayat pembayaran"
    );
    const hasil = await pool.query(
      `SELECT r.bukti_transfer
       FROM riwayat_pembayaran r
       JOIN pembayaran p ON p.id_pembayaran = r.id_pembayaran
       JOIN naskah n ON n.id_naskah = r.id_naskah
       WHERE r.id_riwayat_pembayaran = $1::integer
         AND r.id_naskah = $2::integer
         AND n.id_penulis = $3::integer
         AND n.dihapus_pada IS NULL
         AND r.bukti_transfer IS NOT NULL
       LIMIT 1`,
      [idRiwayat, idNaskah, req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw notFound("Bukti riwayat tidak ditemukan");

    const absolut = pathAbsolutUpload(hasil.rows[0].bukti_transfer);
    if (!fs.existsSync(absolut)) throw notFound("Bukti riwayat tidak ditemukan");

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
