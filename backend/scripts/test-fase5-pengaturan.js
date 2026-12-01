/**
 * FASE 5 TEST — Pengaturan Sistem (baca/ubah/logo) dan pemulihan nilai awal.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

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
    return { status: res.status, data, headers: res.headers };
  };
  return {
    get: (p) => kirim("GET", p),
    post: (p, b) => kirim("POST", p, b),
    patch: (p, b) => kirim("PATCH", p, b),
  };
};

const login = async (email, password = "123123123") => {
  const klien = buatKlien();
  const res = await klien.post("/auth/login", { email, password });
  if (res.status !== 200) throw new Error(`login ${email} gagal ${res.status}`);
  return klien;
};

const gambarContoh = () => {
  // PNG 1x1 piksel valid.
  const base64 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==";
  return Buffer.from(base64, "base64");
};

const jalankan = async () => {
  console.log("\n=== FASE 5 TEST: PENGATURAN SISTEM ===\n");

  const superKlien = await login("superadmin@gmail.com");
  const adminKlien = await login("admin@gmail.com");
  const penulisKlien = await login("penulis@gmail.com");
  console.log("Login 3 peran: OK\n");

  // ---------- Akses ----------
  console.log("[Akses] GET /admin/pengaturan");
  const awal = await superKlien.get("/admin/pengaturan");
  cek("super admin 200", awal.status === 200, awal.status);
  const asli = awal.data?.pengaturan ?? {};
  cek("kunci 'pengaturan' objek", typeof asli === "object" && asli !== null);
  cek("namaCV terisi", typeof asli.namaCV === "string" && asli.namaCV.length > 0);
  cek("rekening terisi", typeof asli.rekening === "string" && asli.rekening.length > 0);
  cek("tokenReset angka", typeof asli.tokenReset === "number", asli.tokenReset);
  cek("formatNaskah array", Array.isArray(asli.formatNaskah));
  cek("ada updated_at", Boolean(awal.data?.updated_at));

  const tolakPenulis = await penulisKlien.get("/admin/pengaturan");
  cek("penulis GET -> 403", tolakPenulis.status === 403, tolakPenulis.status);

  const tolakAdmin = await adminKlien.get("/admin/pengaturan");
  cek("admin GET -> 403 (menu super admin)", tolakAdmin.status === 403, tolakAdmin.status);

  const publik = penulisKlien;
  const pub = await publik.get("/pengaturan");
  cek("publik GET /pengaturan 200", pub.status === 200, pub.status);
  cek(
    "publik tidak membocorkan logo_file",
    !("logo_file" in (pub.data?.pengaturan ?? {})),
    JSON.stringify(Object.keys(pub.data?.pengaturan ?? {}))
  );
  cek(
    "publik menyertakan logo_url",
    "logo_url" in (pub.data?.pengaturan ?? {})
  );

  // ---------- Ubah pengaturan ----------
  console.log("\n[Ubah] PATCH /admin/pengaturan");
  const ubah = await superKlien.patch("/admin/pengaturan", {
    wa1: "080000000001",
    maxNaskah: 25,
  });
  cek("patch 200", ubah.status === 200, `${ubah.status} ${JSON.stringify(ubah.data)}`);
  cek("wa1 berubah", ubah.data?.pengaturan?.wa1 === "080000000001", ubah.data?.pengaturan?.wa1);
  cek("maxNaskah berubah", ubah.data?.pengaturan?.maxNaskah === 25);

  const bacaLagi = await superKlien.get("/admin/pengaturan");
  cek("perubahan persisten", bacaLagi.data?.pengaturan?.wa1 === "080000000001");
  cek(
    "kunci lain tetap utuh",
    bacaLagi.data?.pengaturan?.namaCV === asli.namaCV &&
      bacaLagi.data?.pengaturan?.rekening === asli.rekening
  );

  console.log("\n[Ubah] Validasi masukan");
  const emailSalah = await superKlien.patch("/admin/pengaturan", { email: "bukan-email" });
  cek("email tidak valid -> 400", emailSalah.status === 400, emailSalah.status);

  const tokenSalah = await superKlien.patch("/admin/pengaturan", { tokenReset: 7 });
  cek("tokenReset tidak diizinkan -> 400", tokenSalah.status === 400, tokenSalah.status);

  const formatKosong = await superKlien.patch("/admin/pengaturan", { formatNaskah: [] });
  cek("formatNaskah kosong -> 400", formatKosong.status === 400, formatKosong.status);

  const formatAsing = await superKlien.patch("/admin/pengaturan", { formatNaskah: ["TXT"] });
  cek("formatNaskah asing -> 400", formatAsing.status === 400, formatAsing.status);

  const negatif = await superKlien.patch("/admin/pengaturan", { maxBukti: -3 });
  cek("nilai negatif -> 400", negatif.status === 400, negatif.status);

  const kosong = await superKlien.patch("/admin/pengaturan", {});
  cek("tanpa perubahan -> 400", kosong.status === 400, kosong.status);

  const tolakUbah = await penulisKlien.patch("/admin/pengaturan", { wa1: "x" });
  cek("penulis PATCH -> 403", tolakUbah.status === 403, tolakUbah.status);

  // ---------- Logo ----------
  console.log("\n[Logo] POST /admin/pengaturan/logo");
  const sebelumLogo = await publik.get("/pengaturan/logo");
  const adaLogoAwal = sebelumLogo.status === 200;

  const form = new FormData();
  form.append("logo", new File([gambarContoh()], "logo-uji.png", { type: "image/png" }));
  const unggah = await superKlien.post("/admin/pengaturan/logo", form);
  cek("unggah logo 200", unggah.status === 200, `${unggah.status} ${JSON.stringify(unggah.data)}`);
  cek(
    "logo_url tersedia untuk publik",
    (await publik.get("/pengaturan")).data?.pengaturan?.logo_url === "/api/pengaturan/logo"
  );

  const logoRes = await publik.get("/pengaturan/logo");
  cek("GET /pengaturan/logo 200", logoRes.status === 200, logoRes.status);
  cek(
    "content-type gambar",
    String(logoRes.headers.get("content-type") ?? "").includes("image"),
    logoRes.headers.get("content-type")
  );

  const formSalah = new FormData();
  formSalah.append(
    "logo",
    new File([Buffer.from("bukan gambar")], "salah.pdf", { type: "application/pdf" })
  );
  const unggahSalah = await superKlien.post("/admin/pengaturan/logo", formSalah);
  cek("unggah non-gambar -> 400", unggahSalah.status === 400, unggahSalah.status);

  const tanpaBerkas = await superKlien.post("/admin/pengaturan/logo", new FormData());
  cek("unggah tanpa berkas -> 400", tanpaBerkas.status === 400, tanpaBerkas.status);

  const tolakLogo = await penulisKlien.post("/admin/pengaturan/logo", form);
  cek("penulis unggah logo -> 403", tolakLogo.status === 403, tolakLogo.status);

  // ---------- Log tercatat ----------
  console.log("\n[Log] perubahan pengaturan tercatat");
  const log = (await superKlien.get("/admin/log")).data.log ?? [];
  cek(
    "ada log Ubah Pengaturan",
    log.some((l) => l.aksi === "Ubah Pengaturan"),
    JSON.stringify(log.slice(0, 5).map((l) => l.aksi))
  );

  // ---------- Pulihkan nilai awal ----------
  console.log("\n[Pulihkan] mengembalikan pengaturan awal");
  const pulih = await superKlien.patch("/admin/pengaturan", {
    namaCV: asli.namaCV,
    logo: asli.logo,
    email: asli.email,
    wa1: asli.wa1,
    wa2: asli.wa2,
    alamat: asli.alamat,
    bank: asli.bank,
    rekening: asli.rekening,
    atasNama: asli.atasNama,
    maxNaskah: asli.maxNaskah,
    maxBukti: asli.maxBukti,
    formatNaskah: asli.formatNaskah,
    formatBukti: asli.formatBukti,
    tokenReset: asli.tokenReset,
  });
  cek("pulihkan 200", pulih.status === 200, pulih.status);

  const akhir = (await superKlien.get("/admin/pengaturan")).data.pengaturan ?? {};
  cek("namaCV pulih", akhir.namaCV === asli.namaCV);
  cek("wa1 pulih", akhir.wa1 === asli.wa1, akhir.wa1);
  cek("maxNaskah pulih", akhir.maxNaskah === asli.maxNaskah, akhir.maxNaskah);

  if (!adaLogoAwal && akhir.logo_file) {
    console.log(
      "  catatan: logo uji masih tersimpan (tidak ada logo awal untuk dipulihkan)"
    );
  }

  console.log(`\n=== SELESAI: ${lulus} lulus, ${gagal} gagal ===\n`);

  // Skrip pembersihan logo uji dijalankan terpisah (scripts/bersihkan-uji.js)
  // karena menghapus berkas memerlukan akses filesystem langsung.
  if (gagal > 0) process.exitCode = 1;
};

jalankan().catch((err) => {
  console.error("\nTEST ERROR:", err);
  process.exitCode = 1;
});
