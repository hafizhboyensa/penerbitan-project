import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import env from "../config/env.js";
import { normalisasiNomor, validasiEmail } from "../utils/validasi.js";

const layanan = [
  {
    nama: "Paket Hemat",
    deskripsi:
      "Untuk penulis tunggal yang menulis 1 buku penuh dan siap menata naskahnya sendiri ke template penerbit. Pilihan paling terjangkau dengan benefit lengkap.",
    biaya: 500000,
    urutan: 1,
    satuan: "paket",
    maks_penulis: 1,
    termasuk_haki: false,
  },
  {
    nama: "Paket Standar",
    deskripsi:
      "Untuk penulis tunggal yang menulis 1 buku penuh tanpa perlu menata naskah ke template. Penerbit menyesuaikan naskah Anda ke template.",
    biaya: 750000,
    urutan: 2,
    satuan: "paket",
    maks_penulis: 1,
    termasuk_haki: false,
  },
  {
    nama: "Paket Komplit",
    deskripsi:
      "Untuk 1–3 penulis yang ingin terima beres. Tidak perlu memikirkan parafrase, cek Turnitin, maupun template — cukup serahkan naskah.",
    biaya: 1000000,
    urutan: 3,
    satuan: "paket",
    maks_penulis: 3,
    termasuk_haki: false,
  },
  {
    nama: "Paket Konversi Buku",
    deskripsi:
      "Ubah karya ilmiah Anda menjadi buku ber-ISBN. Pilih harga tanpa HAKI, atau Special Price yang sudah termasuk HAKI.",
    biaya: 1250000,
    urutan: 4,
    satuan: "paket",
    maks_penulis: 3,
    termasuk_haki: false,
  },
  {
    nama: "Buku Kolaborasi",
    deskripsi:
      "Buku ditulis oleh beberapa penulis. Satu penulis menulis satu bab, dan boleh menulis lebih dari satu bab. Bab pertama Rp 300.000, bab berikutnya Rp 150.000 per bab.",
    biaya: 150000,
    urutan: 5,
    satuan: "bab",
    biaya_pertama: 300000,
    maks_penulis: null,
    termasuk_haki: false,
  },
  {
    nama: "Paket Profesional",
    deskripsi:
      "Untuk 1–3 penulis yang hanya memiliki ide atau topik. Tim penerbit menyelesaikan penulisan 1 buku penuh, sudah termasuk HAKI, ISBN, dan benefit lainnya.",
    biaya: 4000000,
    urutan: 6,
    satuan: "paket",
    maks_penulis: 3,
    termasuk_haki: true,
  },
];

const status = [
  {
    nama: "Naskah Diterima",
    urutan: 1,
    deskripsi: "Pemesanan dan berkas diterima sistem.",
    terhubung: true,
  },
  {
    nama: "Verifikasi Kelengkapan",
    urutan: 2,
    deskripsi: "Admin memeriksa kelengkapan berkas dan pembayaran.",
    terhubung: false,
  },
  {
    nama: "Proses Editing",
    urutan: 3,
    deskripsi: "Penyuntingan bahasa, isi, dan tata letak.",
    terhubung: true,
  },
  {
    nama: "Layout & Desain",
    urutan: 4,
    deskripsi: "Penataan halaman A5 dan desain sampul.",
    terhubung: false,
  },
  {
    nama: "Pengajuan ISBN",
    urutan: 5,
    deskripsi: "Pengajuan ISBN (dan HAKI bila termasuk paket) ke Perpusnas.",
    terhubung: true,
  },
  {
    nama: "Proses Cetak",
    urutan: 6,
    deskripsi: "Naskah final dicetak dan dijilid.",
    terhubung: true,
  },
  {
    nama: "Terbit",
    urutan: 7,
    deskripsi: "Buku telah terbit dan dikirim ke penulis.",
    terhubung: true,
  },
  {
    nama: "Perlu Revisi",
    urutan: 99,
    deskripsi: "Penulis perlu memperbaiki naskah sebelum diproses kembali.",
    terhubung: false,
  },
];

const template = [
  {
    id: "verifikasi-akun",
    nama: "Verifikasi Akun",
    deskripsi: "Dikirim setelah penulis mendaftar.",
    jenis: "email",
    subjek: "Verifikasi akun {nama_penulis}",
    isi: "Halo {nama_penulis}, terima kasih telah mendaftar di {nama_cv}. Klik tautan verifikasi di email ini untuk mengaktifkan akun Anda. Tim {nama_cv}",
  },
  {
    id: "reset-password",
    nama: "Reset Password",
    deskripsi: "Dikirim saat pengguna meminta kode verifikasi reset kata sandi.",
    jenis: "email",
    subjek: "Kode verifikasi reset kata sandi akun {nama_penulis}",
    isi: "Halo {nama_penulis}, kami menerima permintaan reset kata sandi. Masukkan kode verifikasi 6 digit yang dikirim ke email/WhatsApp Anda. Kode berlaku 5 menit. Abaikan pesan ini jika Anda tidak meminta reset. Tim {nama_cv}",
  },
  {
    id: "status-naskah",
    nama: "Perubahan Status Naskah",
    deskripsi: "Dikirim setiap kali status naskah diperbarui.",
    jenis: "email",
    subjek: "Status naskah {kode_pesanan} diperbarui menjadi {status_baru}",
    isi: 'Halo {nama_penulis}, status naskah "{judul_naskah}" ({kode_pesanan}) kini {status_baru}. Catatan admin: {catatan}. Pantau perkembangannya di dashboard penulis. Tim {nama_cv}',
  },
  {
    id: "konfirmasi-pembayaran",
    nama: "Konfirmasi Pembayaran",
    deskripsi: "Dikirim saat pembayaran dikonfirmasi atau ditolak.",
    jenis: "sistem",
    subjek: "Pembayaran {kode_pesanan} telah dikonfirmasi",
    isi: 'Halo {nama_penulis}, pembayaran untuk naskah "{judul_naskah}" ({kode_pesanan}) telah kami konfirmasi. Terima kasih. Tim {nama_cv}',
  },
];

const pengaturan = {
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

const seedLayanan = async (client) => {
  let baru = 0;
  for (const item of layanan) {
    const hasil = await client.query(
      `INSERT INTO layanan_penerbitan
         (nama_layanan, deskripsi, biaya, aktif, urutan, satuan, biaya_pertama, maks_penulis, termasuk_haki, updated_at)
       SELECT $1::character varying, $2::text, $3::numeric, true, $4::integer, $5::character varying, $6::numeric, $7::integer, $8::boolean, now()
       WHERE NOT EXISTS (
         SELECT 1 FROM layanan_penerbitan WHERE lower(nama_layanan) = lower($1::character varying)
       )
       RETURNING id_layanan`,
      [
        item.nama,
        item.deskripsi,
        item.biaya,
        item.urutan,
        item.satuan,
        item.biaya_pertama ?? null,
        item.maks_penulis ?? null,
        item.termasuk_haki,
      ]
    );
    baru += hasil.rowCount;
  }
  return baru;
};

const seedStatus = async (client) => {
  let baru = 0;
  for (const item of status) {
    const hasil = await client.query(
      `INSERT INTO status_naskah (nama_status, urutan, deskripsi, terhubung)
       SELECT $1::character varying, $2::integer, $3::character varying, $4::boolean
       WHERE NOT EXISTS (
         SELECT 1 FROM status_naskah WHERE lower(nama_status) = lower($1::character varying)
       )
       RETURNING id_status`,
      [item.nama, item.urutan, item.deskripsi, item.terhubung]
    );
    baru += hasil.rowCount;
  }
  return baru;
};

const seedTemplate = async (client) => {
  let baru = 0;
  for (const item of template) {
    const hasil = await client.query(
      `INSERT INTO template_notifikasi
         (id_template, nama, deskripsi, subjek, isi, jenis, diperbarui)
       VALUES ($1, $2, $3, $4, $5, $6, now())
       ON CONFLICT (id_template) DO NOTHING
       RETURNING id_template`,
      [item.id, item.nama, item.deskripsi, item.subjek, item.isi, item.jenis]
    );
    baru += hasil.rowCount;
  }
  return baru;
};

const seedPengaturan = async (client) => {
  const hasil = await client.query(
    `INSERT INTO pengaturan_sistem (kunci, nilai, updated_at)
     VALUES ('umum', $1::jsonb, now())
     ON CONFLICT (kunci) DO NOTHING
     RETURNING kunci`,
    [JSON.stringify(pengaturan)]
  );
  return hasil.rowCount;
};

const seedSuperAdmin = async (client) => {
  const ada = await client.query(
    "SELECT id_pengguna FROM pengguna WHERE role = 'super_admin' LIMIT 1"
  );

  if (ada.rows.length > 0) {
    return { dibuat: false, alasan: "sudah ada akun super admin" };
  }

  if (!env.seed.password) {
    return { dibuat: false, alasan: "SEED_SUPER_ADMIN_PASSWORD belum diisi" };
  }

  if (!validasiEmail(env.seed.email)) {
    return { dibuat: false, alasan: "SEED_SUPER_ADMIN_EMAIL tidak valid" };
  }

  const nomor = normalisasiNomor(env.seed.kontak);
  if (!nomor) {
    return { dibuat: false, alasan: "SEED_SUPER_ADMIN_KONTAK tidak valid" };
  }

  const hash = await bcrypt.hash(env.seed.password, 12);
  await client.query(
    `INSERT INTO pengguna (nama_lengkap, email, no_kontak, password, role, aktif)
     VALUES ($1, $2, $3, $4, 'super_admin', true)`,
    [env.seed.nama, env.seed.email, nomor, hash]
  );

  return { dibuat: true, email: env.seed.email };
};

const jalankan = async () => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const jumlahLayanan = await seedLayanan(client);
    const jumlahStatus = await seedStatus(client);
    const jumlahTemplate = await seedTemplate(client);
    const jumlahPengaturan = await seedPengaturan(client);
    const superAdmin = await seedSuperAdmin(client);

    await client.query("COMMIT");

    console.log("Seed selesai:");
    console.log(`- Layanan baru       : ${jumlahLayanan}`);
    console.log(`- Status baru        : ${jumlahStatus}`);
    console.log(`- Template baru      : ${jumlahTemplate}`);
    console.log(`- Pengaturan baru    : ${jumlahPengaturan}`);
    console.log(
      `- Super admin        : ${
        superAdmin.dibuat ? `dibuat (${superAdmin.email})` : `dilewati (${superAdmin.alasan})`
      }`
    );
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};

jalankan()
  .then(async () => {
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await pool.end();
    process.exitCode = 1;
  });
