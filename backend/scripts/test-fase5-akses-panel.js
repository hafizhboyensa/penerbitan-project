/**
 * FASE 5 TEST — Hak akses panel admin vs super admin.
 *
 * Sidebar kini seragam; yang membedakan hanya hak akses. Skrip ini memastikan
 * backend sejalan dengan matriks yang disepakati:
 *
 *   super_admin : semua menu
 *   admin       : dashboard, kelola naskah, kelola pembayaran,
 *                 layanan penerbitan, rekap & laporan
 *
 * Fokus utama: admin biasa HARUS bisa mengubah status naskah, mengonfirmasi
 * pembayaran, dan mengelola layanan — tetapi TETAP ditolak saat menghapus
 * naskah atau mengubah akun pengguna.
 */
import pool from "../config/db.js";

const BASE = "http://localhost:5000/api";

let lulus = 0;
let gagal = 0;

const cek = (nama, kondisi, info = "") => {
  if (kondisi) {
    lulus += 1;
    console.log(`  OK   ${nama}`);
  } else {
    gagal += 1;
    console.log(`  GAGAL ${nama}${info ? ` -> ${info}` : ""}`);
  }
};

const buatKlien = () => {
  let cookie = "";
  const kirim = async (method, p, body) => {
    const header = {};
    if (cookie) header.Cookie = cookie;
    let payload;
    if (body !== undefined) {
      if (body instanceof FormData) {
        payload = body;
      } else {
        header["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
      }
    }
    const res = await fetch(`${BASE}${p}`, { method, headers: header, body: payload });
    const sc = res.headers.getSetCookie?.() ?? [];
    if (sc.length > 0) cookie = sc.map((c) => c.split(";")[0]).join("; ");
    const teks = await res.text();
    let data = null;
    try {
      data = teks ? JSON.parse(teks) : null;
    } catch {
      data = teks;
    }
    return { status: res.status, data };
  };
  return {
    get: (p) => kirim("GET", p),
    post: (p, b) => kirim("POST", p, b),
    put: (p, b) => kirim("PUT", p, b),
    patch: (p, b) => kirim("PATCH", p, b),
    delete: (p) => kirim("DELETE", p),
  };
};

const login = async (email, password = "123123123") => {
  const klien = buatKlien();
  const res = await klien.post("/auth/login", { email, password });
  if (res.status !== 200) throw new Error(`login ${email} gagal ${res.status}`);
  return klien;
};

/** Bersihkan sisa naskah uji sebelumnya. */
const bersihkan = async () => {
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const s = await c.query("SELECT id_naskah FROM naskah WHERE judul LIKE $1", [
      "Naskah Uji Akses%",
    ]);
    const ids = s.rows.map((r) => r.id_naskah);
    if (ids.length) {
      await c.query("UPDATE notifikasi SET id_naskah = NULL WHERE id_naskah = ANY($1::int[])", [ids]);
      await c.query("DELETE FROM riwayat_status WHERE id_naskah = ANY($1::int[])", [ids]);
      await c.query("DELETE FROM pembayaran WHERE id_naskah = ANY($1::int[])", [ids]);
      await c.query("DELETE FROM naskah WHERE id_naskah = ANY($1::int[])", [ids]);
    }
    await c.query("COMMIT");
    return ids.length;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
};

const jalankan = async () => {
  console.log("\n=== FASE 5 TEST: HAK AKSES PANEL ADMIN ===\n");

  const dibersihkan = await bersihkan();
  if (dibersihkan) console.log(`(membersihkan ${dibersihkan} naskah uji lama)\n`);

  const superKlien = await login("superadmin@gmail.com");
  const adminKlien = await login("admin@gmail.com");
  const penulisKlien = await login("penulis@gmail.com");
  console.log("Login 3 peran: OK\n");

  // Institusi asal pesan naskah kini diambil dari profil akun (body diabaikan
  // server), jadi isi institusi penulis uji lewat edit profil terlebih dulu.
  const profilPenulis = (await penulisKlien.get("/auth/me")).data;
  await penulisKlien.put("/auth/profile", {
    nama_lengkap: profilPenulis.nama_lengkap,
    email: profilPenulis.email,
    no_kontak: profilPenulis.no_kontak,
    institusi: "Universitas Uji Akses",
  });

  // ---------- Menu yang HARUS bisa diakses admin ----------
  console.log("[Admin] menu yang diizinkan (dashboard, naskah, pembayaran, layanan, laporan)");
  const bolehAdmin = [
    ["/admin/ringkasan", "dashboard"],
    ["/admin/naskah", "kelola naskah"],
    ["/admin/status", "status (pendukung kelola naskah)"],
    ["/admin/pembayaran", "kelola pembayaran"],
    ["/admin/layanan", "layanan penerbitan"],
  ];
  for (const [path, label] of bolehAdmin) {
    const res = await adminKlien.get(path);
    cek(`admin GET ${path} (${label}) 200`, res.status === 200, res.status);
  }

  // ---------- Menu yang HARUS ditolak admin ----------
  console.log("\n[Admin] menu khusus super admin");
  const tolakAdmin = [
    ["/admin/pengguna", "kelola pengguna"],
    ["/admin/log", "log aktivitas"],
    ["/admin/template", "notifikasi & email"],
    ["/admin/pengaturan", "pengaturan sistem"],
  ];
  for (const [path, label] of tolakAdmin) {
    const res = await adminKlien.get(path);
    cek(`admin GET ${path} (${label}) -> 403`, res.status === 403, res.status);
  }

  // ---------- Penulis tidak boleh menyentuh panel ----------
  console.log("\n[Penulis] tidak boleh menyentuh endpoint panel");
  for (const [path] of bolehAdmin) {
    const res = await penulisKlien.get(path);
    cek(`penulis GET ${path} -> 403`, res.status === 403, res.status);
  }

  // ---------- Super admin tetap bisa semua ----------
  console.log("\n[Super Admin] seluruh menu");
  for (const [path, label] of [...bolehAdmin, ...tolakAdmin]) {
    const res = await superKlien.get(path);
    cek(`super_admin GET ${path} (${label}) 200`, res.status === 200, res.status);
  }

  // ---------- Aksi tulis: admin harus bisa ----------
  console.log("\n[Aksi Tulis] admin mengelola naskah & pembayaran");
  const statusRes = (await adminKlien.get("/admin/status")).data.status ?? [];
  const alur = statusRes.filter((s) => s.terhubung).sort((a, b) => a.urutan - b.urutan);
  cek("ada minimal 2 status terhubung", alur.length >= 2, String(alur.length));

  const layanan = (await adminKlien.get("/admin/layanan")).data.layanan ?? [];
  const paket = layanan.find((l) => l.satuan === "paket" && l.aktif) ?? layanan[0];
  cek("ada layanan aktif untuk uji", Boolean(paket));

  if (paket && alur.length >= 2) {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const os = await import("node:os");

    const tmp = path.join(os.tmpdir(), `uji-akses-${Date.now()}`);
    fs.mkdirSync(tmp, { recursive: true });
    const fNaskah = path.join(tmp, "naskah.pdf");
    const fBukti = path.join(tmp, "bukti.png");
    fs.writeFileSync(fNaskah, Buffer.from("%PDF-1.4\n% uji\n"));
    fs.writeFileSync(
      fBukti,
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
        "base64"
      )
    );

    const form = new FormData();
    form.append("id_layanan", String(paket.id_layanan));
    form.append("judul", "Naskah Uji Akses Admin");
    form.append("institusi_asal", "Universitas Uji Akses");
    form.append("jumlah_penulis", "1");
    form.append("jumlah_bab", "1");
    form.append("sinopsis", "Sinopsis uji hak akses admin.");
    form.append(
      "naskah",
      new File([fs.readFileSync(fNaskah)], "naskah.pdf", { type: "application/pdf" })
    );
    form.append(
      "bukti_transfer",
      new File([fs.readFileSync(fBukti)], "bukti.png", { type: "image/png" })
    );
    form.append("bank_asal", "Bank BRI");
    form.append("nama_pengirim", "Penulis Uji");

    const dibuat = await penulisKlien.post("/penulis/naskah", form);
    cek("penulis buat naskah 201", dibuat.status === 201, `${dibuat.status} ${JSON.stringify(dibuat.data)}`);

    fs.rmSync(tmp, { recursive: true, force: true });

    const idNaskah = dibuat.data?.naskah?.id_naskah;

    if (idNaskah) {
      // Admin biasa mengubah status naskah -> inti permintaan pengguna.
      const ubah = await adminKlien.patch(`/admin/naskah/${idNaskah}/status`, {
        id_status: alur[1].id_status,
      });
      cek(
        "admin ubah status naskah 200",
        ubah.status === 200,
        `${ubah.status} ${JSON.stringify(ubah.data)}`
      );

      const detail = await adminKlien.get(`/admin/naskah/${idNaskah}`);
      cek("admin baca detail naskah 200", detail.status === 200);
      cek(
        "status benar-benar berubah",
        detail.data?.naskah?.status?.id_status === alur[1].id_status,
        detail.data?.naskah?.status?.nama
      );
      cek(
        "riwayat tercatat",
        (detail.data?.naskah?.riwayat ?? []).length >= 2,
        String((detail.data?.naskah?.riwayat ?? []).length)
      );

      // Admin mengonfirmasi pembayaran (tanpa body, kasus yang dulu 500).
      const idBayar = detail.data?.naskah?.riwayat_pembayaran?.[0]?.id_pembayaran;
      cek("ada pembayaran untuk dikonfirmasi", Boolean(idBayar));

      if (idBayar) {
        const konfirmasi = await adminKlien.patch(`/admin/pembayaran/${idBayar}/konfirmasi`);
        cek(
          "admin konfirmasi pembayaran 200",
          konfirmasi.status === 200,
          `${konfirmasi.status} ${JSON.stringify(konfirmasi.data)}`
        );
      }

      // Admin mengelola layanan (ubah lalu kembalikan).
      const layananUji = layanan[0];
      if (layananUji) {
        const ubahLayanan = await adminKlien.patch(`/admin/layanan/${layananUji.id_layanan}`, {
          deskripsi: layananUji.deskripsi ?? "",
        });
        cek(
          "admin ubah layanan 200",
          ubahLayanan.status === 200,
          `${ubahLayanan.status} ${JSON.stringify(ubahLayanan.data)}`
        );
      }

      // Admin TIDAK boleh menghapus naskah.
      const hapus = await adminKlien.delete(`/admin/naskah/${idNaskah}`);
      cek(
        "admin hapus naskah -> 403",
        hapus.status === 403,
        `${hapus.status} ${JSON.stringify(hapus.data)}`
      );

      // Super admin boleh menghapus.
      const hapusSuper = await superKlien.delete(`/admin/naskah/${idNaskah}`);
      cek(
        "super_admin hapus naskah 200",
        hapusSuper.status === 200,
        `${hapusSuper.status} ${JSON.stringify(hapusSuper.data)}`
      );
    }
  }

  // ---------- Admin tidak boleh mengubah akun ----------
  console.log("\n[Akun] hanya super admin yang boleh mengubah pengguna");
  const pengguna = (await superKlien.get("/admin/pengguna")).data.pengguna ?? [];
  const targetAkun = pengguna.find((p) => p.role === "penulis");

  if (targetAkun) {
    const coba = await adminKlien.patch(`/admin/pengguna/${targetAkun.id_pengguna}`, {
      nama_lengkap: targetAkun.nama_lengkap,
    });
    cek(
      "admin ubah pengguna -> 403",
      coba.status === 403,
      `${coba.status} ${JSON.stringify(coba.data)}`
    );

    const boleh = await superKlien.patch(`/admin/pengguna/${targetAkun.id_pengguna}`, {
      nama_lengkap: targetAkun.nama_lengkap,
    });
    cek(
      "super_admin ubah pengguna 200",
      boleh.status === 200,
      `${boleh.status} ${JSON.stringify(boleh.data)}`
    );
  } else {
    cek("ada akun penulis untuk uji", false);
  }

  const sisa = await bersihkan();
  console.log(`\n[Bersih] ${sisa} naskah uji dihapus`);

  console.log(`\n=== SELESAI: ${lulus} lulus, ${gagal} gagal ===\n`);
  await pool.end();
  if (gagal > 0) process.exitCode = 1;
};

jalankan().catch(async (err) => {
  console.error("\nTEST ERROR:", err);
  try {
    await pool.end();
  } catch {
    /* abaikan */
  }
  process.exitCode = 1;
});
