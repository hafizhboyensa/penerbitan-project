/**
 * FASE 4 FRONTEND TEST (WRITE) — uji alur tulis yang dipakai halaman panel:
 * buat naskah (penulis) -> verifikasi pembayaran -> ubah status naskah ->
 * layanan CRUD -> status CRUD + urutan -> template -> pengguna.
 * Semua data uji dibersihkan di akhir.
 */

import fs from "node:fs";
import path from "node:path";
import os from "node:os";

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
    put: (p, b) => kirim("PUT", p, b),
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

const berkasContoh = (nama, isi, tipe) => {
  const tmp = path.join(os.tmpdir(), `${Date.now()}-${nama}`);
  fs.writeFileSync(tmp, isi);
  const buffer = fs.readFileSync(tmp);
  fs.unlinkSync(tmp);
  return new File([buffer], nama, { type: tipe });
};

/**
 * Hapus sisa data uji lewat API admin. Dipanggil di awal agar skrip
 * dapat dijalankan berulang kali dengan hasil yang sama.
 */
const bersihkanSisaUji = async () => {
  const superKlien = await login("superadmin@gmail.com");
  const adminKlien = await login("admin@gmail.com");

  const naskah = (await superKlien.get("/admin/naskah")).data.naskah ?? [];
  for (const n of naskah) {
    if (String(n.judul ?? "").startsWith("Naskah Uji")) {
      await superKlien.del(`/admin/naskah/${n.id_naskah}`);
      console.log(`  bersih: naskah ${n.kode_pesanan}`);
    }
  }

  const layanan = (await adminKlien.get("/admin/layanan")).data.layanan ?? [];
  for (const l of layanan) {
    if (String(l.nama_layanan ?? "").startsWith("Layanan Uji")) {
      await adminKlien.del(`/admin/layanan/${l.id_layanan}`);
      console.log(`  bersih: layanan ${l.nama_layanan}`);
    }
  }

  const status = (await adminKlien.get("/admin/status")).data.status ?? [];
  for (const s of status) {
    if (String(s.nama_status ?? "").startsWith("Status Uji")) {
      await superKlien.del(`/admin/status/${s.id_status}`);
      console.log(`  bersih: status ${s.nama_status}`);
    }
  }
};

const jalankan = async () => {
  console.log("\n=== FASE 4 FRONTEND TEST (WRITE) ===\n");

  // Pastikan sisa data uji dari eksekusi sebelumnya tidak mengganggu.
  await bersihkanSisaUji();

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
    institusi: "Universitas Uji Otomatis",
  });

  const layanan = (await adminKlien.get("/admin/layanan")).data.layanan ?? [];
  const statusList = (await adminKlien.get("/admin/status")).data.status ?? [];
  const statusAwal = statusList.find((s) => s.nama_status === "Naskah Diterima");
  const statusEditing = statusList.find((s) => s.nama_status === "Proses Editing");

  let idNaskah = null;
  let idPembayaran = null;
  let idLayananUji = null;
  let idStatusUji = null;

  try {
    // ---------- 1. Buat naskah (penulis) ----------
    console.log("[Naskah] POST /penulis/naskah (multipart)");
    const layananAktif = layanan.find((l) => l.aktif && l.satuan === "paket");
    cek("ada layanan paket aktif", Boolean(layananAktif));
    const form = new FormData();
    form.append("judul", "Naskah Uji Panel Fase 4");
    form.append("id_layanan", String(layananAktif.id_layanan));
    form.append("institusi_asal", "Universitas Uji Otomatis");
    form.append("jumlah_bab", "1");
    form.append("jumlah_penulis", "1");
    form.append("catatan_penulis", "Dibuat oleh skrip uji otomatis.");
    form.append("naskah", berkasContoh("uji-naskah.pdf", "%PDF-1.4 uji", "application/pdf"));
    form.append("bukti_transfer", berkasContoh("uji-bukti.png", "PNGDATA", "image/png"));
    form.append("bank_asal", "BRI");
    form.append("nama_pengirim", "Penulis Uji");

    const buat = await penulisKlien.post("/penulis/naskah", form);
    cek("status 201", buat.status === 201, `${buat.status} ${JSON.stringify(buat.data)}`);
    idNaskah = buat.data?.naskah?.id_naskah ?? buat.data?.id_naskah ?? null;
    cek("respons memuat id naskah", Boolean(idNaskah), JSON.stringify(buat.data));
    cek(
      "kode_pesanan berformat LLT-YYYY-NNNN",
      /^LLT-\d{4}-\d{4}$/.test(buat.data?.naskah?.kode_pesanan ?? buat.data?.kode_pesanan ?? ""),
      buat.data?.naskah?.kode_pesanan ?? buat.data?.kode_pesanan
    );

    cek("status awal Naskah Diterima", Boolean(statusAwal));

    // ---------- 2. Panel melihat naskah baru ----------
    console.log("\n[Panel] Naskah baru terlihat di daftar admin");
    const daftar = await adminKlien.get("/admin/naskah");
    const baris = (daftar.data.naskah ?? []).find((n) => n.id_naskah === idNaskah);
    cek("naskah muncul di /admin/naskah", Boolean(baris));
    cek(
      "status awal sesuai",
      baris?.status?.nama === "Naskah Diterima",
      baris?.status?.nama
    );
    cek(
      "pembayaran menunggu",
      baris?.pembayaran?.status === "menunggu",
      baris?.pembayaran?.status
    );
    cek("nominal terisi", Number(baris?.pembayaran?.jumlah ?? 0) > 0, baris?.pembayaran?.jumlah);
    idPembayaran = baris?.pembayaran?.id_pembayaran ?? null;

    // ---------- 3. Verifikasi pembayaran ----------
    console.log("\n[Pembayaran] Verifikasi & tolak");
    const beforeBayar = await adminKlien.get("/admin/pembayaran");
    cek(
      "masuk hitungan menunggu",
      (beforeBayar.data.jumlah?.menunggu ?? 0) >= 1,
      beforeBayar.data.jumlah?.menunggu
    );

    const konfirmasi = await adminKlien.patch(`/admin/pembayaran/${idPembayaran}/konfirmasi`, {});
    cek("konfirmasi 200", konfirmasi.status === 200, `${konfirmasi.status} ${JSON.stringify(konfirmasi.data)}`);

    const afterBayar = await adminKlien.get("/admin/pembayaran");
    const barisBayar = (afterBayar.data.pembayaran ?? []).find((n) => n.id_naskah === idNaskah);
    cek(
      "status jadi terkonfirmasi",
      barisBayar?.pembayaran?.status === "terkonfirmasi",
      barisBayar?.pembayaran?.status
    );

    // Menolak pembayaran yang sudah terkonfirmasi memang diizinkan backend
    // (mis. salah verifikasi). Pastikan statusnya benar-benar berubah lalu
    // kembalikan ke terkonfirmasi agar alur uji lain tetap konsisten.
    const tolakUlang = await adminKlien.patch(`/admin/pembayaran/${idPembayaran}/tolak`, {
      catatan: "Uji coba penolakan",
    });
    cek("tolak pembayaran 200", tolakUlang.status === 200, `${tolakUlang.status} ${JSON.stringify(tolakUlang.data)}`);
    cek("status jadi ditolak", tolakUlang.data?.status === "ditolak", tolakUlang.data?.status);

    const alasanKosong = await adminKlien.patch(`/admin/pembayaran/${idPembayaran}/tolak`, {
      catatan: "   ",
    });
    cek("tolak tanpa alasan -> 400", alasanKosong.status === 400, alasanKosong.status);

    const konfirmasiUlang = await adminKlien.patch(
      `/admin/pembayaran/${idPembayaran}/konfirmasi`,
      {}
    );
    cek("konfirmasi ulang 200", konfirmasiUlang.status === 200, konfirmasiUlang.status);

    // ---------- 4. Ubah status naskah ----------
    console.log("\n[Kelola Naskah] PATCH /admin/naskah/:id/status");
    const ubahStatus = await adminKlien.patch(`/admin/naskah/${idNaskah}/status`, {
      id_status: statusEditing.id_status,
    });
    cek("ubah status 200", ubahStatus.status === 200, `${ubahStatus.status} ${JSON.stringify(ubahStatus.data)}`);

    const setelah = await adminKlien.get(`/admin/naskah/${idNaskah}`);
    cek(
      "status naskah jadi Proses Editing",
      setelah.data?.naskah?.status?.nama === "Proses Editing",
      setelah.data?.naskah?.status?.nama
    );

    const statusNgawur = await adminKlien.patch(`/admin/naskah/${idNaskah}/status`, {
      id_status: 999999,
    });
    cek("id_status tidak ada -> 400", statusNgawur.status === 400, statusNgawur.status);

    const naskahNgawur = await adminKlien.patch("/admin/naskah/999999/status", {
      id_status: statusEditing.id_status,
    });
    cek("naskah tidak ada -> 404", naskahNgawur.status === 404, naskahNgawur.status);

    // ---------- 5. Guard hapus naskah ----------
    console.log("\n[Guard] Hapus naskah khusus super admin");
    const hapusAdmin = await adminKlien.del(`/admin/naskah/${idNaskah}`);
    cek("admin hapus -> 403", hapusAdmin.status === 403, hapusAdmin.status);

    // ---------- 6. Layanan CRUD ----------
    console.log("\n[Layanan] POST/PATCH/status/DELETE");
    const namaLayanan = `Layanan Uji ${Date.now()}`;
    const postLayanan = await adminKlien.post("/admin/layanan", {
      nama_layanan: namaLayanan,
      deskripsi: "Layanan sementara untuk pengujian.",
      ketentuan: "Ketentuan satu\nKetentuan dua",
      benefit: "Benefit satu\nBenefit dua",
      biaya: 150000,
      satuan: "bab",
      maks_penulis: 3,
      bestseller: true,
      aktif: true,
    });
    cek("tambah layanan 201", postLayanan.status === 201, `${postLayanan.status} ${JSON.stringify(postLayanan.data)}`);
    idLayananUji = postLayanan.data?.layanan?.id_layanan ?? null;
    cek("bestseller tersimpan", postLayanan.data?.layanan?.bestseller === true, postLayanan.data?.layanan?.bestseller);
    cek("ketentuan tersimpan multiline", postLayanan.data?.layanan?.ketentuan === "Ketentuan satu\nKetentuan dua", postLayanan.data?.layanan?.ketentuan);
    cek("benefit tersimpan multiline", postLayanan.data?.layanan?.benefit === "Benefit satu\nBenefit dua", postLayanan.data?.layanan?.benefit);

    const patchLayanan = await adminKlien.patch(`/admin/layanan/${idLayananUji}`, {
      nama_layanan: `${namaLayanan} Edit`,
      deskripsi: "Sudah diubah.",
      ketentuan: "Ketentuan baru",
      benefit: "Benefit baru",
      biaya: 175000,
      satuan: "bab",
      maks_penulis: 4,
      bestseller: false,
      aktif: true,
    });
    cek("edit layanan 200", patchLayanan.status === 200, patchLayanan.status);
    cek("nama layanan diperbarui", patchLayanan.data?.layanan?.nama_layanan === `${namaLayanan} Edit`);

    const ubahAktif = await adminKlien.patch(`/admin/layanan/${idLayananUji}/status`, {
      aktif: false,
    });
    cek("nonaktifkan 200", ubahAktif.status === 200, ubahAktif.status);
    cek("aktif jadi false", ubahAktif.data?.aktif === false, ubahAktif.data?.aktif);

    const hapusLayanan = await adminKlien.del(`/admin/layanan/${idLayananUji}`);
    cek("hapus layanan 200", hapusLayanan.status === 200, `${hapusLayanan.status} ${JSON.stringify(hapusLayanan.data)}`);
    idLayananUji = null;

    // layanan yang dipakai naskah tidak boleh dihapus
    const hapusTerpakai = await adminKlien.del(`/admin/layanan/${layananAktif.id_layanan}`);
    cek("hapus layanan terpakai -> 409", hapusTerpakai.status === 409, hapusTerpakai.status);

    if (hapusTerpakai.status !== 409) {
      // Jangan tinggalkan efek: aktifkan kembali layanan bila terlanjur terhapus.
      console.log("  (layanan sempat terhapus, dilewati pemulihan otomatis)");
    }

    cek("tidak boleh hapus layanan terpakai (pesan)", typeof hapusTerpakai.data?.message === "string");

    // ---------- 7. Status CRUD + urutan ----------
    console.log("\n[Status] POST/PATCH/urutan/DELETE");
    const postStatus = await superKlien.post("/admin/status", {
      nama_status: `Status Uji ${Date.now()}`,
      deskripsi: "Status sementara pengujian.",
      terhubung: false,
    });
    cek("tambah status 201", postStatus.status === 201, `${postStatus.status} ${JSON.stringify(postStatus.data)}`);
    idStatusUji = postStatus.data?.status?.id_status ?? null;

    const patchStatus = await superKlien.patch(`/admin/status/${idStatusUji}`, {
      nama_status: `Status Uji Edit ${Date.now()}`,
      deskripsi: "Sudah diubah.",
      terhubung: true,
    });
    cek("edit status 200", patchStatus.status === 200, patchStatus.status);
    cek("terhubung jadi true", patchStatus.data?.status?.terhubung === true);

    const sebelumUrut = (await adminKlien.get("/admin/status")).data.status ?? [];
    const urutanAwal = sebelumUrut.map((s) => s.urutan);
    const idUrutanAwal = sebelumUrut.map((s) => s.id_status);
    // Geser status pada posisi ke-3 (bukan status uji di ujung daftar).
    const targetGeser = sebelumUrut[2];
    const geser = await superKlien.patch(`/admin/status/${targetGeser.id_status}/urutan`, {
      arah: "naik",
    });
    cek("geser urutan 200", geser.status === 200, `${geser.status} ${JSON.stringify(geser.data)}`);
    const sesudahUrut = geser.data?.status ?? [];
    cek(
      "id ditukar posisi",
      sesudahUrut[1].id_status === targetGeser.id_status,
      JSON.stringify(sesudahUrut.map((s) => s.id_status))
    );
    cek(
      "urutan berurutan 1..n tanpa duplikat",
      sesudahUrut.every((s, i) => s.urutan === i + 1),
      JSON.stringify(sesudahUrut.map((s) => s.urutan))
    );

    // kembalikan urutan asli
    await superKlien.patch(`/admin/status/${targetGeser.id_status}/urutan`, {
      arah: "turun",
    });
    const pulih = (await superKlien.get("/admin/status")).data.status ?? [];
    cek(
      "urutan kembali seperti semula",
      JSON.stringify(pulih.map((s) => s.id_status)) === JSON.stringify(idUrutanAwal),
      JSON.stringify(pulih.map((s) => s.id_status))
    );
    cek(
      "nilai urutan pulih 1..n",
      JSON.stringify(pulih.map((s) => s.urutan)) === JSON.stringify(urutanAwal),
      JSON.stringify(pulih.map((s) => s.urutan))
    );

    const hapusStatus = await superKlien.del(`/admin/status/${idStatusUji}`);
    cek("hapus status 200", hapusStatus.status === 200, hapusStatus.status);
    idStatusUji = null;

    // ---------- 8. Template ----------
    console.log("\n[Template] PATCH /admin/template/:id");
    const template = (await superKlien.get("/admin/template")).data.template ?? [];
    const tpl = template[0];
    const asli = { subjek: tpl.subjek, isi: tpl.isi, jenis: tpl.jenis };
    const patchTpl = await superKlien.patch(`/admin/template/${tpl.id_template}`, {
      subjek: `${tpl.subjek} [uji]`,
      isi: tpl.isi,
      jenis: tpl.jenis,
    });
    cek("edit template 200", patchTpl.status === 200, `${patchTpl.status} ${JSON.stringify(patchTpl.data)}`);
    cek("subjek diperbarui", patchTpl.data?.template?.subjek?.endsWith("[uji]"));

    const subjekKosong = await superKlien.patch(`/admin/template/${tpl.id_template}`, {
      subjek: "",
      isi: tpl.isi,
      jenis: tpl.jenis,
    });
    cek("subjek kosong -> 400", subjekKosong.status === 400, subjekKosong.status);

    // pulihkan template
    await superKlien.patch(`/admin/template/${tpl.id_template}`, asli);
    const cekPulih = (await superKlien.get("/admin/template")).data.template.find(
      (t) => t.id_template === tpl.id_template
    );
    cek("template pulih", cekPulih?.subjek === asli.subjek);

    // ---------- 9. Pengguna ----------
    console.log("\n[Pengguna] super admin ubah peran & status");
    const pengguna = (await superKlien.get("/admin/pengguna")).data.pengguna ?? [];
    const penulis = pengguna.find((u) => u.email === "penulis@gmail.com");
    cek("akun penulis ditemukan", Boolean(penulis));

    const naikkan = await superKlien.patch(`/admin/pengguna/${penulis.id_pengguna}`, {
      role: "admin",
    });
    cek("ubah peran 200", naikkan.status === 200, `${naikkan.status} ${JSON.stringify(naikkan.data)}`);
    cek("peran jadi admin", naikkan.data?.pengguna?.role === "admin", naikkan.data?.pengguna?.role);

    // admin tidak boleh ubah pengguna
    const tolakAdmin = await adminKlien.patch(`/admin/pengguna/${penulis.id_pengguna}`, {
      role: "penulis",
    });
    cek("admin ubah pengguna -> 403", tolakAdmin.status === 403, tolakAdmin.status);

    // pulihkan peran
    const turunkan = await superKlien.patch(`/admin/pengguna/${penulis.id_pengguna}`, {
      role: "penulis",
      aktif: true,
    });
    cek("pulihkan peran 200", turunkan.status === 200, turunkan.status);
    cek("peran kembali penulis", turunkan.data?.pengguna?.role === "penulis");

    // super admin tidak boleh menurunkan dirinya sendiri
    const diriSendiri = await superKlien.patch(
      `/admin/pengguna/${(await superKlien.get("/auth/me")).data?.pengguna?.id_pengguna}`,
      { role: "admin" }
    );
    cek(
      "super admin demote diri -> 400/403",
      [400, 403].includes(diriSendiri.status),
      diriSendiri.status
    );

    // ---------- 10. Log tercatat ----------
    console.log("\n[Log] aktivitas tulis tercatat");
    const log = (await superKlien.get("/admin/log")).data.log ?? [];
    cek(
      "ada log Konfirmasi Pembayaran",
      log.some((l) => l.aksi === "Konfirmasi Pembayaran"),
      JSON.stringify(log.slice(0, 6).map((l) => l.aksi))
    );
    cek(
      "ada log Ubah Layanan",
      log.some((l) => l.aksi === "Ubah Layanan")
    );
    cek(
      "ada log Ubah Status Naskah",
      log.some((l) => l.aksi === "Ubah Status Naskah")
    );

    // ---------- 11. Super admin hapus naskah (soft delete) ----------
    console.log("\n[Super Admin] DELETE /admin/naskah/:id (soft delete)");
    const hapus = await superKlien.del(`/admin/naskah/${idNaskah}`);
    cek("hapus naskah 200", hapus.status === 200, `${hapus.status} ${JSON.stringify(hapus.data)}`);

    const setelahHapus = await adminKlien.get("/admin/naskah");
    cek(
      "naskah hilang dari daftar",
      !(setelahHapus.data.naskah ?? []).some((n) => n.id_naskah === idNaskah)
    );

    const detailHapus = await adminKlien.get(`/admin/naskah/${idNaskah}`);
    cek("detail naskah terhapus -> 404", detailHapus.status === 404, detailHapus.status);

    idNaskah = null;
  } finally {
    // ---------- Bersih-bersih ----------
    console.log("\n[Cleanup] membersihkan data uji");
    if (idNaskah) {
      const hasil = await superKlien.del(`/admin/naskah/${idNaskah}`);
      console.log(`  hapus naskah sisa: ${hasil.status}`);
    }
    if (idLayananUji) {
      const hasil = await adminKlien.del(`/admin/layanan/${idLayananUji}`);
      console.log(`  hapus layanan sisa: ${hasil.status}`);
    }
    if (idStatusUji) {
      const hasil = await superKlien.del(`/admin/status/${idStatusUji}`);
      console.log(`  hapus status sisa: ${hasil.status}`);
    }
  }

  console.log(`\n=== SELESAI: ${lulus} lulus, ${gagal} gagal ===\n`);
  if (gagal > 0) process.exitCode = 1;
};

jalankan().catch((err) => {
  console.error("\nTEST ERROR:", err);
  process.exitCode = 1;
});
