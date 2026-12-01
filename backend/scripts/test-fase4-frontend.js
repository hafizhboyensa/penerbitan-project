/**
 * FASE 4 FRONTEND TEST — verifikasi alur panel admin terhadap API.
 * Menjalankan urutan panggilan yang sama dengan halaman panel React
 * dan memeriksa bentuk respons yang dipakai komponen.
 */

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
  const kirim = async (method, path, body, tipe = "json") => {
    const header = {};
    if (cookie) header.Cookie = cookie;
    let payload;
    if (body !== undefined) {
      if (tipe === "json") {
        header["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
      } else {
        payload = body;
      }
    }
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: header,
      body: payload,
    });
    const setCookie = res.headers.getSetCookie?.() ?? [];
    if (setCookie.length > 0) {
      cookie = setCookie.map((c) => c.split(";")[0]).join("; ");
    }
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
    patch: (p, b) => kirim("PATCH", p, b),
    del: (p) => kirim("DELETE", p),
  };
};

const login = async (email, password = "123123123") => {
  const klien = buatKlien();
  const res = await klien.post("/auth/login", { email, password });
  if (res.status !== 200) {
    throw new Error(`Login ${email} gagal: ${res.status} ${JSON.stringify(res.data)}`);
  }
  return klien;
};

const jalankan = async () => {
  console.log("\n=== FASE 4 FRONTEND TEST ===\n");

  const superKlien = await login("superadmin@gmail.com");
  const adminKlien = await login("admin@gmail.com");
  console.log("Login super admin & admin: OK\n");

  // ---------- Dashboard ----------
  console.log("[Dashboard] GET /admin/ringkasan");
  const ringkasan = await adminKlien.get("/admin/ringkasan");
  cek("status 200", ringkasan.status === 200, ringkasan.status);
  const st = ringkasan.data?.statistik ?? {};
  cek(
    "statistik punya 4 kunci",
    ["total_penulis", "total_naskah", "pembayaran_menunggu", "total_terbit"].every(
      (k) => typeof st[k] === "number"
    ),
    JSON.stringify(st)
  );
  cek(
    "distribusi_status array",
    Array.isArray(ringkasan.data?.distribusi_status)
  );
  cek(
    "distribusi_status punya nama & jumlah",
    (ringkasan.data?.distribusi_status ?? []).every(
      (r) => typeof r.nama === "string" && typeof r.jumlah === "number"
    )
  );
  const tren = ringkasan.data?.tren_bulanan ?? [];
  cek("tren_bulanan 6 bulan", tren.length === 6, tren.length);
  cek(
    "tren bulan berformat YYYY-MM",
    tren.every((t) => /^\d{4}-\d{2}$/.test(t.bulan)),
    JSON.stringify(tren.map((t) => t.bulan))
  );
  cek(
    "aktivitas_terbaru <= 6",
    (ringkasan.data?.aktivitas_terbaru ?? []).length <= 6
  );

  // ---------- Kelola Naskah ----------
  console.log("\n[Kelola Naskah] GET /admin/naskah + /admin/status");
  const daftarNaskah = await adminKlien.get("/admin/naskah");
  cek("status 200", daftarNaskah.status === 200, daftarNaskah.status);
  const naskah = daftarNaskah.data?.naskah ?? [];
  cek("kunci 'naskah' array", Array.isArray(naskah));
  cek(
    "item naskah punya kolom tabel",
    naskah.every(
      (n) =>
        "kode_pesanan" in n &&
        "judul" in n &&
        "penulis" in n &&
        "layanan" in n &&
        "status" in n &&
        "pembayaran" in n &&
        "tanggal_pesan" in n
    )
  );

  const daftarStatus = await adminKlien.get("/admin/status");
  const statusList = daftarStatus.data?.status ?? [];
  cek("status 200 & kunci 'status'", daftarStatus.status === 200 && Array.isArray(statusList));
  cek(
    "item status punya id_status, nama_status, urutan, terhubung",
    statusList.every(
      (s) =>
        "id_status" in s && "nama_status" in s && "urutan" in s && "terhubung" in s
    )
  );
  const pipeline = statusList.filter((s) => s.terhubung);
  cek("ada tahapan pipeline", pipeline.length >= 5, pipeline.length);

  // ---------- Layanan ----------
  console.log("\n[Layanan Penerbitan] GET /admin/layanan");
  const daftarLayanan = await adminKlien.get("/admin/layanan");
  cek("status 200", daftarLayanan.status === 200, daftarLayanan.status);
  const layanan = daftarLayanan.data?.layanan ?? [];
  cek("kunci 'layanan' array", Array.isArray(layanan));
  cek(
    "item layanan punya kolom tabel",
    layanan.every(
      (l) =>
        "id_layanan" in l &&
        "nama_layanan" in l &&
        "biaya" in l &&
        "aktif" in l &&
        "dipakai" in l
    )
  );

  // ---------- Pembayaran ----------
  console.log("\n[Kelola Pembayaran] GET /admin/pembayaran");
  const daftarBayar = await adminKlien.get("/admin/pembayaran");
  cek("status 200", daftarBayar.status === 200, daftarBayar.status);
  const bayar = daftarBayar.data?.pembayaran ?? [];
  cek("kunci 'pembayaran' array", Array.isArray(bayar));
  const jumlah = daftarBayar.data?.jumlah ?? {};
  cek(
    "ada hitungan jumlah filter",
    ["semua", "menunggu", "terkonfirmasi", "ditolak"].every(
      (k) => typeof jumlah[k] === "number"
    ),
    JSON.stringify(jumlah)
  );
  cek(
    "pembayaran.status lowercase",
    bayar.every(
      (p) =>
        !p.pembayaran ||
        ["menunggu", "terkonfirmasi", "ditolak"].includes(p.pembayaran.status)
    )
  );

  // ---------- Pengguna ----------
  console.log("\n[Kelola Pengguna] GET /admin/pengguna");
  const daftarPengguna = await superKlien.get("/admin/pengguna");
  cek("status 200", daftarPengguna.status === 200, daftarPengguna.status);
  const pengguna = daftarPengguna.data?.pengguna ?? [];
  cek("kunci 'pengguna' array", Array.isArray(pengguna));
  cek(
    "item pengguna punya aktif & jumlah_naskah",
    pengguna.every((u) => "aktif" in u && "jumlah_naskah" in u)
  );
  cek(
    "tidak ada field password",
    pengguna.every((u) => !("password" in u) && !("password_hash" in u))
  );

  // ---------- Log ----------
  console.log("\n[Log Aktivitas] GET /admin/log + filter");
  const log = await superKlien.get("/admin/log");
  cek("status 200", log.status === 200, log.status);
  cek("kunci 'log' array", Array.isArray(log.data?.log));
  cek(
    "ada opsi_aksi & opsi_pengguna",
    Array.isArray(log.data?.opsi_aksi) && Array.isArray(log.data?.opsi_pengguna)
  );
  const logFilter = await superKlien.get("/admin/log?role=penulis");
  cek("filter role 200", logFilter.status === 200, logFilter.status);
  cek(
    "hasil filter role konsisten",
    (logFilter.data?.log ?? []).every((l) => l.role === "penulis")
  );
  const logCari = await superKlien.get("/admin/log?q=zzz-tidak-ada-zzz");
  cek("pencarian tanpa hasil 200", logCari.status === 200, logCari.status);
  cek("pencarian tanpa hasil kosong", (logCari.data?.log ?? []).length === 0);

  // ---------- Template ----------
  console.log("\n[Notifikasi & Email] GET /admin/template");
  const tpl = await superKlien.get("/admin/template");
  cek("status 200", tpl.status === 200, tpl.status);
  const template = tpl.data?.template ?? [];
  cek("kunci 'template' array", Array.isArray(template));
  cek("template terisi", template.length > 0, template.length);
  cek(
    "item template punya subjek, isi, jenis",
    template.every(
      (t) =>
        typeof t.subjek === "string" &&
        typeof t.isi === "string" &&
        ["email", "sistem"].includes(t.jenis)
    )
  );
  cek(
    "id_template dipakai sebagai id (varchar)",
    template.every((t) => typeof t.id_template === "string" && t.id_template.length > 0)
  );

  // ---------- Guard role ----------
  console.log("\n[Guard] admin tidak boleh hapus naskah / ubah pengguna");
  if (naskah.length > 0) {
    const hapus = await adminKlien.del(`/admin/naskah/${naskah[0].id_naskah}`);
    cek("admin hapus naskah -> 403", hapus.status === 403, hapus.status);
  }
  if (pengguna.length > 0) {
    const ubah = await adminKlien.patch(`/admin/pengguna/${pengguna[0].id_pengguna}`, {
      role: "admin",
    });
    cek("admin ubah pengguna -> 403", ubah.status === 403, ubah.status);
  }

  // ---------- Super admin ----------
  console.log("\n[Super Admin] akses penuh");
  const suPengguna = await superKlien.get("/admin/pengguna");
  cek("super admin GET /admin/pengguna 200", suPengguna.status === 200, suPengguna.status);

  // ---------- Penulis tidak boleh masuk ----------
  console.log("\n[Guard] penulis ditolak dari endpoint admin");
  const penulisKlien = await login("penulis@gmail.com");
  const tolak = await penulisKlien.get("/admin/ringkasan");
  cek("penulis GET /admin/ringkasan -> 403", tolak.status === 403, tolak.status);

  console.log(`\n=== SELESAI: ${lulus} lulus, ${gagal} gagal ===\n`);
  if (gagal > 0) process.exitCode = 1;
};

jalankan().catch((err) => {
  console.error("\nTEST ERROR:", err.message);
  process.exitCode = 1;
});
