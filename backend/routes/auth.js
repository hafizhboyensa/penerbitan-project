import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import pool from "../config/db.js";
import env from "../config/env.js";
import { protect } from "../middleware/auth.js";
import { authLimiter, resetLimiter } from "../middleware/rateLimit.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { badRequest, conflict, forbidden } from "../utils/AppError.js";
import { catatLog } from "../utils/audit.js";
import { kirimEmail, kirimWhatsAppFonnte } from "../utils/notifikasi.js";
import {
  bentukPencarianNomor,
  normalisasiNomor,
  teks,
  validasiEmail,
  validasiNomorWhatsApp,
  wajibIsi,
} from "../utils/validasi.js";

const router = express.Router();

const USER_PUBLIK = `
  id_pengguna, nama_lengkap, email, no_kontak, role, institusi, aktif, created_at,
  (password IS NOT NULL) AS punya_sandi
`;
const USER_LOGIN = `${USER_PUBLIK}, password`;

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? "None" : "Lax",
  path: "/",
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 hari
};

const generateToken = (id_pengguna) =>
  jwt.sign({ id_pengguna }, env.jwtSecret, { expiresIn: "30d" });

const setCookieLogin = (res, id_pengguna) => {
  res.cookie("token", generateToken(id_pengguna), cookieOptions);
};

const serializeUser = (row) => ({
  id_pengguna: row.id_pengguna,
  nama_lengkap: row.nama_lengkap,
  email: row.email,
  no_kontak: row.no_kontak,
  role: row.role,
  institusi: row.institusi ?? null,
  aktif: row.aktif !== false,
  akun_google: row.punya_sandi === false,
  created_at: row.created_at,
});

const logAman = (data) => {
  catatLog(data).catch((error) => {
    console.warn("Gagal mencatat log aktivitas:", error.message);
  });
};

const cariPenggunaByIdentifier = async (identifier) => {
  const kunci = teks(identifier);
  if (!kunci) return null;

  if (kunci.includes("@")) {
    if (!validasiEmail(kunci)) return null;
    const hasil = await pool.query(
      `SELECT ${USER_LOGIN} FROM pengguna
       WHERE lower(email) = lower($1::character varying)
       LIMIT 1`,
      [kunci]
    );
    return hasil.rows[0] ?? null;
  }

  const bentuk = bentukPencarianNomor(kunci);
  if (bentuk.length === 0) return null;

  const hasil = await pool.query(
    `SELECT ${USER_LOGIN} FROM pengguna
     WHERE regexp_replace(no_kontak, '[^0-9]', '', 'g') IN ($1::text, $2::text, $3::text)
     LIMIT 1`,
    bentuk
  );
  return hasil.rows[0] ?? null;
};

const emailTerpakai = async (email, kecualiId = null) => {
  const hasil = await pool.query(
    `SELECT id_pengguna FROM pengguna
     WHERE lower(email) = lower($1::character varying)
       AND ($2::integer IS NULL OR id_pengguna <> $2::integer)
     LIMIT 1`,
    [email, kecualiId]
  );
  return hasil.rows.length > 0;
};

const nomorTerpakai = async (nomor, kecualiId = null) => {
  const bentuk = bentukPencarianNomor(nomor);
  if (bentuk.length === 0) return false;

  const hasil = await pool.query(
    `SELECT id_pengguna FROM pengguna
     WHERE regexp_replace(no_kontak, '[^0-9]', '', 'g') IN ($1::text, $2::text, $3::text)
       AND ($4::integer IS NULL OR id_pengguna <> $4::integer)
     LIMIT 1`,
    [...bentuk, kecualiId]
  );
  return hasil.rows.length > 0;
};

const validasiKataSandi = (password) => {
  const nilai = String(password ?? "");
  if (nilai.length < 8) throw badRequest("Kata sandi minimal 8 karakter");
  if (nilai.length > 72) throw badRequest("Kata sandi maksimal 72 karakter");
  return nilai;
};

// Register ---------------------------------------------------
router.post(
  "/register",
  authLimiter,
  asyncHandler(async (req, res) => {
    wajibIsi(req.body, ["nama_lengkap", "email", "no_kontak", "password"]);

    const nama = teks(req.body.nama_lengkap);
    const email = teks(req.body.email).toLowerCase();
    const nomor = normalisasiNomor(req.body.no_kontak);
    const institusi = teks(req.body.institusi);
    const password = validasiKataSandi(req.body.password);

    if (!nama) throw badRequest("Nama lengkap wajib diisi");
    if (nama.length > 150) throw badRequest("Nama lengkap maksimal 150 karakter");
    if (!institusi) throw badRequest("Institusi wajib diisi");
    if (institusi.length > 255) throw badRequest("Institusi maksimal 255 karakter");
    if (!validasiEmail(email)) throw badRequest("Email tidak valid");
    if (!validasiNomorWhatsApp(nomor)) {
      throw badRequest("Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx");
    }

    if (await emailTerpakai(email)) {
      throw conflict("Email sudah terdaftar. Silakan masuk atau lanjutkan verifikasi akun Anda.");
    }
    if (await nomorTerpakai(nomor)) throw conflict("Nomor WhatsApp sudah terdaftar");

    const hash = await bcrypt.hash(password, 12);
    const hasil = await pool.query(
      `INSERT INTO pengguna (nama_lengkap, email, no_kontak, password, institusi, role, aktif)
       VALUES ($1::character varying, $2::character varying, $3::character varying, $4::character varying, $5::character varying, 'penulis', false)
       RETURNING ${USER_PUBLIK}`,
      [nama, email, nomor, hash, institusi]
    );

    const user = serializeUser(hasil.rows[0]);

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Daftar Akun",
      objek: "Akun penulis",
      detail: "Akun dibuat, menunggu verifikasi OTP",
    });

    // Kode OTP dibuat & dikirim saat pengguna memilih kanal di halaman verifikasi.
    res.status(201).json({ message: "Akun berhasil dibuat, silakan verifikasi", email });
  })
);

// Verifikasi OTP Register ------------------------------------
router.post(
  "/verify-otp",
  authLimiter,
  asyncHandler(async (req, res) => {
    wajibIsi(req.body, ["email", "otp"]);

    const email = teks(req.body.email).toLowerCase();
    const otpInput = teks(req.body.otp).replace(/\D/g, "");

    const hasil = await pool.query(
      `SELECT ${USER_PUBLIK}, password, otp_code, otp_expiry FROM pengguna WHERE lower(email) = lower($1::character varying) LIMIT 1`,
      [email]
    );

    if (hasil.rows.length === 0) {
      throw badRequest("Pengguna tidak ditemukan");
    }

    const userData = hasil.rows[0];
    if (userData.aktif) {
      throw badRequest("Akun sudah aktif, silakan masuk");
    }

    if (!userData.otp_code || String(userData.otp_code).trim() !== otpInput) {
      throw badRequest("Kode verifikasi salah");
    }

    if (userData.otp_expiry && new Date() > new Date(userData.otp_expiry)) {
      throw badRequest("Kode verifikasi sudah kedaluwarsa. Silakan kirim ulang.");
    }

    // Aktifkan akun dan hapus OTP
    const updateRes = await pool.query(
      `UPDATE pengguna
       SET aktif = true, otp_code = NULL, otp_expiry = NULL, updated_at = now()
       WHERE id_pengguna = $1::integer
       RETURNING ${USER_PUBLIK}`,
      [userData.id_pengguna]
    );

    const user = serializeUser(updateRes.rows[0]);
    setCookieLogin(res, user.id_pengguna);

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Verifikasi OTP Berhasil",
      objek: "Akun penulis",
      detail: "Akun berhasil diaktifkan",
    });

    res.json({ message: "Akun berhasil diverifikasi dan aktif", user });
  })
);

// Kirim Ulang OTP Register -----------------------------------
router.post(
  "/resend-otp",
  authLimiter,
  asyncHandler(async (req, res) => {
    wajibIsi(req.body, ["email", "kanal_verifikasi"]);

    const email = teks(req.body.email).toLowerCase();
    const kanal = teks(req.body.kanal_verifikasi).toLowerCase();

    if (!["email", "whatsapp"].includes(kanal)) {
      throw badRequest("Kanal verifikasi harus email atau whatsapp");
    }

    const hasil = await pool.query(
      `SELECT id_pengguna, nama_lengkap, no_kontak, aktif, otp_code, otp_expiry FROM pengguna WHERE lower(email) = lower($1::character varying) LIMIT 1`,
      [email]
    );

    if (hasil.rows.length === 0) {
      throw badRequest("Pengguna tidak ditemukan");
    }

    const userData = hasil.rows[0];
    if (userData.aktif) {
      throw badRequest("Akun sudah aktif");
    }

    // Cooldown 1 menit sejak kode terakhir dikirim (otp_expiry - 5 menit + 1 menit)
    if (userData.otp_code && userData.otp_expiry) {
      const issueAt = new Date(userData.otp_expiry.getTime() - 5 * 60 * 1000);
      const batasTunggu = issueAt.getTime() + 60 * 1000;
      const sekarang = Date.now();
      if (sekarang < batasTunggu) {
        const sisaDetik = Math.ceil((batasTunggu - sekarang) / 1000);
        throw badRequest(`Harus tunggu ${sisaDetik} detik sebelum meminta kode ulang.`);
      }
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 menit

    const pesanOtp = `Halo ${userData.nama_lengkap},\n\nKode verifikasi akun Literasi Langsung Terbit Anda adalah: *${otp}*.\n\nBerlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`;

    // Kirim lebih dulu agar kode lama tetap valid bila pengiriman gagal.
    if (kanal === "email") {
      await kirimEmail({
        to: email,
        subject: "Kode Verifikasi Akun",
        text: pesanOtp,
      });
    } else {
      await kirimWhatsAppFonnte({
        target: userData.no_kontak,
        message: pesanOtp,
      });
    }

    await pool.query(
      `UPDATE pengguna SET otp_code = $1::character varying, otp_expiry = $2::timestamp without time zone, updated_at = now() WHERE id_pengguna = $3::integer`,
      [otp, expiry, userData.id_pengguna]
    );

    logAman({
      id_pengguna: userData.id_pengguna,
      role: "penulis",
      aksi: "Kirim Ulang OTP",
      objek: "Akun penulis",
      detail: `Kode OTP dikirim via ${kanal}`,
    });

    res.json({ message: "Kode verifikasi baru telah dikirim", kanal, otp_expiry: expiry.toISOString() });
  })
);

// Login ------------------------------------------------------
router.post(
  "/login",
  authLimiter,
  asyncHandler(async (req, res) => {
    const identifier = req.body.identifier ?? req.body.email;
    const password = String(req.body.password ?? "");

    if (!teks(identifier) || !password) {
      throw badRequest("Email/nomor WhatsApp dan kata sandi wajib diisi");
    }

    const userData = await cariPenggunaByIdentifier(identifier);
    if (!userData) throw badRequest("Email/nomor WhatsApp atau kata sandi salah");

    if (!userData.password) {
      throw badRequest("Akun ini terdaftar via Google, silakan masuk dengan Google");
    }

    const cocok = await bcrypt.compare(password, userData.password);
    if (!cocok) throw badRequest("Email/nomor WhatsApp atau kata sandi salah");
    if (!userData.aktif) {
      return res.status(403).json({
        message: "Akun belum diverifikasi. Silakan lakukan verifikasi OTP.",
        perluVerifikasi: true,
        email: userData.email,
        no_kontak: userData.no_kontak,
      });
    }

    const user = serializeUser(userData);
    setCookieLogin(res, user.id_pengguna);
    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Login",
      objek: "Akun pengguna",
      detail: "Login berhasil",
    });

    res.json({ user });
  })
);

// Me ---------------------------------------------------------
router.get(
  "/me",
  protect,
  asyncHandler(async (req, res) => {
    res.json(serializeUser(req.user));
  })
);

// Logout -----------------------------------------------------
router.post("/logout", (req, res) => {
  res.clearCookie("token", {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? "None" : "Lax",
    path: "/",
  });
  res.json({ message: "Berhasil keluar" });
});

// Update profil ----------------------------------------------
router.put(
  "/profile",
  protect,
  asyncHandler(async (req, res) => {
    wajibIsi(req.body, ["nama_lengkap", "no_kontak"]);

    const nama = teks(req.body.nama_lengkap);
    const emailBaru = teks(req.body.email);
    const email = emailBaru ? emailBaru.toLowerCase() : (req.user?.email || "").toLowerCase();
    const nomor = normalisasiNomor(req.body.no_kontak);
    const institusi = teks(req.body.institusi);

    if (!nama) throw badRequest("Nama lengkap wajib diisi");
    if (nama.length > 150) throw badRequest("Nama lengkap maksimal 150 karakter");
    if (emailBaru) {
      if (!validasiEmail(email)) throw badRequest("Email tidak valid");
      if (await emailTerpakai(email, req.user.id_pengguna)) {
        throw conflict("Email sudah dipakai akun lain");
      }
    }
    if (!validasiNomorWhatsApp(nomor)) {
      throw badRequest("Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx");
    }
    if (institusi.length > 255) throw badRequest("Institusi maksimal 255 karakter");

    // Ganti email/nomor wajib verifikasi (token_kontak) untuk semua akun:
    // manual via kata sandi, Google via OTP email. Email Google tidak bisa diganti.
    const emailBerubah =
      Boolean(emailBaru) && email !== (req.user.email || "").toLowerCase();
    const nomorBerubah = nomor !== normalisasiNomor(req.user.no_kontak || "");
    const akunGoogle = req.user.punya_sandi === false;

    if (akunGoogle && emailBerubah) {
      throw forbidden("Email akun Google tidak bisa diganti");
    }
    if (emailBerubah || nomorBerubah) {
      let sah = false;
      const tokenKontak = String(req.body.token_kontak ?? "");
      if (tokenKontak) {
        try {
          const decoded = jwt.verify(tokenKontak, env.jwtSecret);
          sah =
            decoded.id_pengguna === req.user.id_pengguna &&
            decoded.tujuan === "ubah_kontak";
        } catch {
          sah = false;
        }
      }
      if (!sah) {
        throw forbidden(
          "Verifikasi diperlukan untuk mengganti email atau nomor WhatsApp"
        );
      }
    }

    if (await emailTerpakai(email, req.user.id_pengguna)) {
      throw conflict("Email sudah dipakai akun lain");
    }
    if (await nomorTerpakai(nomor, req.user.id_pengguna)) {
      throw conflict("Nomor WhatsApp sudah dipakai akun lain");
    }

    const hasil = await pool.query(
      `UPDATE pengguna
       SET nama_lengkap = $1::character varying,
           email = $2::character varying,
           no_kontak = $3::character varying,
           institusi = $4::character varying,
           updated_at = now()
       WHERE id_pengguna = $5::integer
       RETURNING ${USER_PUBLIK}`,
      [nama, email, nomor, institusi || null, req.user.id_pengguna]
    );

    const user = serializeUser(hasil.rows[0]);
    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Ubah Profil",
      objek: "Akun pengguna",
      detail: "Data profil diperbarui",
    });

    res.json({ message: "Profil berhasil diperbarui", user });
  })
);

// Ubah kata sandi --------------------------------------------
router.put(
  "/password",
  protect,
  asyncHandler(async (req, res) => {
    const lama = String(req.body.password_lama ?? req.body.old_password ?? "");
    const baru = validasiKataSandi(
      req.body.password_baru ?? req.body.new_password
    );

    if (!lama) throw badRequest("Kata sandi lama wajib diisi");
    if (lama === baru) {
      throw badRequest("Kata sandi baru harus berbeda dari kata sandi lama");
    }

    const hasil = await pool.query(
      "SELECT password FROM pengguna WHERE id_pengguna = $1::integer",
      [req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw badRequest("Pengguna tidak ditemukan");

    const cocok = await bcrypt.compare(lama, hasil.rows[0].password);
    if (!cocok) throw badRequest("Kata sandi lama salah");

    const hash = await bcrypt.hash(baru, 12);
    await pool.query(
      `UPDATE pengguna
       SET password = $1::character varying, updated_at = now()
       WHERE id_pengguna = $2::integer`,
      [hash, req.user.id_pengguna]
    );

    logAman({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Ubah Kata Sandi",
      objek: "Akun pengguna",
      detail: "Kata sandi diperbarui",
    });

    res.json({ message: "Kata sandi berhasil diubah" });
  })
);

// Verifikasi kata sandi untuk membuka ganti email/nomor di profil ---
router.post(
  "/verifikasi-sandi",
  protect,
  authLimiter,
  asyncHandler(async (req, res) => {
    const sandi = String(req.body.password ?? "");
    if (!sandi) throw badRequest("Kata sandi wajib diisi");

    const hasil = await pool.query(
      "SELECT password FROM pengguna WHERE id_pengguna = $1::integer",
      [req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw badRequest("Pengguna tidak ditemukan");
    if (!hasil.rows[0].password) {
      throw badRequest("Akun ini terdaftar via Google, silakan masuk dengan Google");
    }

    const cocok = await bcrypt.compare(sandi, hasil.rows[0].password);
    if (!cocok) throw badRequest("Kata sandi salah");

    const token = jwt.sign(
      { id_pengguna: req.user.id_pengguna, tujuan: "ubah_kontak" },
      env.jwtSecret,
      { expiresIn: "10m" }
    );

    res.json({ token });
  })
);

// Kirim OTP ganti nomor WhatsApp untuk akun Google (via email) -------
router.post(
  "/kirim-otp-kontak",
  protect,
  authLimiter,
  asyncHandler(async (req, res) => {
    if (req.user.punya_sandi !== false) {
      throw badRequest("Akun manual wajib verifikasi kata sandi");
    }

    const hasil = await pool.query(
      `SELECT nama_lengkap, email, otp_code, otp_expiry
       FROM pengguna WHERE id_pengguna = $1::integer`,
      [req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw badRequest("Pengguna tidak ditemukan");
    const userData = hasil.rows[0];

    // Cooldown 1 menit sejak kode terakhir dikirim (otp_expiry - 5 menit + 1 menit)
    if (userData.otp_code && userData.otp_expiry) {
      const issueAt = new Date(
        new Date(userData.otp_expiry).getTime() - 5 * 60 * 1000
      );
      const batasTunggu = issueAt.getTime() + 60 * 1000;
      const sekarang = Date.now();
      if (sekarang < batasTunggu) {
        const sisaDetik = Math.ceil((batasTunggu - sekarang) / 1000);
        throw badRequest(
          `Harus tunggu ${sisaDetik} detik sebelum meminta kode ulang.`
        );
      }
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 menit

    const pesanOtp = `Halo ${userData.nama_lengkap},\n\nKode verifikasi ganti nomor WhatsApp akun Literasi Langsung Terbit Anda adalah: *${otp}*.\n\nBerlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`;

    // Kirim lebih dulu agar kode lama tetap valid bila pengiriman gagal.
    await kirimEmail({
      to: userData.email,
      subject: "Kode Verifikasi Ganti Nomor WhatsApp",
      text: pesanOtp,
    });

    await pool.query(
      `UPDATE pengguna
       SET otp_code = $1::character varying, otp_expiry = $2::timestamp without time zone, updated_at = now()
       WHERE id_pengguna = $3::integer`,
      [otp, expiry, req.user.id_pengguna]
    );

    logAman({
      id_pengguna: req.user.id_pengguna,
      role: req.user.role,
      aksi: "Kirim OTP Ganti Nomor WhatsApp",
      objek: "Akun pengguna",
      detail: "Kode OTP ganti nomor dikirim via email",
    });

    res.json({
      message: "Kode verifikasi telah dikirim ke email",
      otp_expiry: expiry.toISOString(),
    });
  })
);

// Verifikasi OTP ganti nomor WhatsApp akun Google ---------------------
router.post(
  "/verifikasi-otp-kontak",
  protect,
  authLimiter,
  asyncHandler(async (req, res) => {
    if (req.user.punya_sandi !== false) {
      throw badRequest("Akun manual wajib verifikasi kata sandi");
    }

    const otpInput = teks(req.body.otp).replace(/\D/g, "");
    if (otpInput.length !== 6) {
      throw badRequest("Kode verifikasi harus 6 digit");
    }

    const hasil = await pool.query(
      "SELECT otp_code, otp_expiry FROM pengguna WHERE id_pengguna = $1::integer",
      [req.user.id_pengguna]
    );

    if (hasil.rows.length === 0) throw badRequest("Pengguna tidak ditemukan");
    const tersimpan = hasil.rows[0];

    if (!tersimpan.otp_code || String(tersimpan.otp_code).trim() !== otpInput) {
      throw badRequest("Kode verifikasi salah");
    }

    if (tersimpan.otp_expiry && new Date() > new Date(tersimpan.otp_expiry)) {
      throw badRequest("Kode verifikasi sudah kedaluwarsa. Silakan kirim ulang.");
    }

    // OTP sekali pakai: hapus setelah berhasil.
    await pool.query(
      `UPDATE pengguna
       SET otp_code = NULL, otp_expiry = NULL, updated_at = now()
       WHERE id_pengguna = $1::integer`,
      [req.user.id_pengguna]
    );

    const token = jwt.sign(
      { id_pengguna: req.user.id_pengguna, tujuan: "ubah_kontak" },
      env.jwtSecret,
      { expiresIn: "10m" }
    );

    res.json({ token });
  })
);

// Lupa kata sandi --------------------------------------------
// OTP 6 digit disimpan di kolom otp_code/otp_expiry tabel pengguna
// (tanpa tabel password_reset), berlaku 5 menit, cooldown kirim ulang 1 menit.
router.post(
  "/forgot-password",
  resetLimiter,
  asyncHandler(async (req, res) => {
    const identifier = req.body.identifier ?? req.body.email;
    if (!teks(identifier)) {
      throw badRequest("Email atau nomor WhatsApp wajib diisi");
    }

    const user = await cariPenggunaByIdentifier(identifier);

    if (!user) {
      throw badRequest("Email atau nomor WhatsApp tidak terdaftar.");
    }
    if (!user.aktif) {
      throw badRequest(
        "Akun belum diverifikasi. Silakan verifikasi akun Anda terlebih dahulu."
      );
    }
    if (!user.password) {
      throw badRequest(
        "Akun ini terdaftar via Google, silakan masuk dengan Google"
      );
    }

    const pesan = "Kode verifikasi telah dikirim.";

    const otpHasil = await pool.query(
      `SELECT otp_code, otp_expiry FROM pengguna WHERE id_pengguna = $1::integer`,
      [user.id_pengguna]
    );
    const tersimpan = otpHasil.rows[0] ?? {};

    // Cooldown 1 menit sejak kode terakhir dikirim (otp_expiry - 5 menit + 1 menit)
    if (tersimpan.otp_code && tersimpan.otp_expiry) {
      const issueAt = new Date(
        new Date(tersimpan.otp_expiry).getTime() - 5 * 60 * 1000
      );
      const batasTunggu = issueAt.getTime() + 60 * 1000;
      const sekarang = Date.now();
      if (sekarang < batasTunggu) {
        const sisaDetik = Math.ceil((batasTunggu - sekarang) / 1000);
        throw badRequest(
          `Harus tunggu ${sisaDetik} detik sebelum meminta kode ulang.`
        );
      }
    }

    const viaEmail = teks(identifier).includes("@");
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 menit

    const pesanOtp = `Halo ${user.nama_lengkap},\n\nKode verifikasi reset kata sandi akun Literasi Langsung Terbit Anda adalah: *${otp}*.\n\nBerlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`;

    // Kirim lebih dulu agar kode lama tetap valid bila pengiriman gagal.
    if (viaEmail) {
      await kirimEmail({
        to: user.email,
        subject: "Kode Verifikasi Reset Kata Sandi",
        text: pesanOtp,
      });
    } else {
      await kirimWhatsAppFonnte({
        target: user.no_kontak,
        message: pesanOtp,
      });
    }

    await pool.query(
      `UPDATE pengguna
       SET otp_code = $1::character varying, otp_expiry = $2::timestamp without time zone, updated_at = now()
       WHERE id_pengguna = $3::integer`,
      [otp, expiry, user.id_pengguna]
    );

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Minta Reset Kata Sandi",
      objek: "Akun pengguna",
      detail: `Kode OTP reset dikirim via ${viaEmail ? "email" : "whatsapp"}`,
    });

    res.json({
      message: pesan,
      kanal: viaEmail ? "email" : "whatsapp",
      otp_expiry: expiry.toISOString(),
    });
  })
);

// Simpan kata sandi baru ---------------------------------------
// Menerima identifier + otp + password; OTP cocok -> password diperbarui
// dan OTP langsung dihapus (sekali pakai).
router.post(
  "/reset-password",
  resetLimiter,
  asyncHandler(async (req, res) => {
    const identifier = req.body.identifier ?? req.body.email;
    const otpInput = teks(req.body.otp).replace(/\D/g, "");
    const password = validasiKataSandi(
      req.body.password ?? req.body.password_baru
    );

    if (!teks(identifier)) {
      throw badRequest("Email atau nomor WhatsApp wajib diisi");
    }
    if (otpInput.length !== 6) {
      throw badRequest("Kode verifikasi harus 6 digit");
    }

    const user = await cariPenggunaByIdentifier(identifier);
    if (!user || !user.aktif) {
      throw badRequest("Kode verifikasi salah atau sudah kedaluwarsa");
    }
    if (!user.password) {
      throw badRequest(
        "Akun ini terdaftar via Google, silakan masuk dengan Google"
      );
    }

    const otpHasil = await pool.query(
      `SELECT otp_code, otp_expiry FROM pengguna WHERE id_pengguna = $1::integer`,
      [user.id_pengguna]
    );
    const tersimpan = otpHasil.rows[0];

    if (
      !tersimpan?.otp_code ||
      String(tersimpan.otp_code).trim() !== otpInput
    ) {
      throw badRequest("Kode verifikasi salah");
    }

    if (
      tersimpan.otp_expiry &&
      new Date() > new Date(tersimpan.otp_expiry)
    ) {
      throw badRequest(
        "Kode verifikasi sudah kedaluwarsa. Silakan kirim ulang."
      );
    }

    const hash = await bcrypt.hash(password, 12);

    await pool.query(
      `UPDATE pengguna
       SET password = $1::character varying, otp_code = NULL, otp_expiry = NULL, updated_at = now()
       WHERE id_pengguna = $2::integer`,
      [hash, user.id_pengguna]
    );

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Reset Kata Sandi",
      objek: "Akun pengguna",
      detail: "Kata sandi direset melalui kode verifikasi OTP",
    });

    res.json({
      message: "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
    });
  })
);

// Google Auth (Login / Register dengan Google) -----------------
router.post(
  "/google",
  authLimiter,
  asyncHandler(async (req, res) => {
    const { credential } = req.body;
    if (!credential) throw badRequest("Google credential token wajib disertakan");

    const clientId = env.googleClientId || process.env.GOOGLE_CLIENT_ID;
    const client = new OAuth2Client(clientId);

    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: clientId ? [clientId] : undefined,
      });
      payload = ticket.getPayload();
    } catch (err) {
      throw badRequest(`Verifikasi Google gagal: ${err.message}`);
    }

    if (!payload || !payload.email) {
      throw badRequest("Data akun Google tidak valid");
    }

    const email = payload.email.toLowerCase();
    const nama_lengkap = '';

    // Cek apakah pengguna sudah terdaftar
    let hasil = await pool.query(
      `SELECT ${USER_LOGIN} FROM pengguna
       WHERE lower(email) = lower($1::character varying)
       LIMIT 1`,
      [email]
    );

    let userData = hasil.rows[0] ?? null;

    if (!userData) {
      // Buat akun baru secara otomatis sebagai penulis dengan password = NULL
      const insertRes = await pool.query(
        `INSERT INTO pengguna (nama_lengkap, email, no_kontak, password, role, aktif)
         VALUES ($1::character varying, $2::character varying, NULL, NULL, 'penulis', true)
         RETURNING ${USER_LOGIN}`,
        [nama_lengkap, email]
      );
      userData = insertRes.rows[0];

      logAman({
        id_pengguna: userData.id_pengguna,
        role: userData.role,
        aksi: "Daftar Akun Google",
        objek: "Akun penulis",
        detail: `Pendaftaran otomatis via Google (${email})`,
      });
    }

    if (!userData.aktif) throw forbidden("Akun Anda sedang tidak aktif");

    const user = serializeUser(userData);

    // Jika profil belum lengkap (nama_lengkap kosong), jangan set cookie login.
    // Pengguna diarahkan ke halaman lengkapi profil terlebih dahulu.
    if (!user.nama_lengkap || user.nama_lengkap.trim() === "") {
      logAman({
        id_pengguna: user.id_pengguna,
        role: user.role,
        aksi: "Daftar Akun Google - Profil Belum Lengkap",
        objek: "Akun pengguna",
        detail: `Akun baru via Google perlu melengkapi profil (${email})`,
      });

      return res.json({
        user,
        profilBelumLengkap: true,
        message: "Silakan lengkapi profil sebelum login.",
      });
    }

    setCookieLogin(res, user.id_pengguna);

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Login Google",
      objek: "Akun pengguna",
      detail: `Login berhasil via Google (${email})`,
    });

    res.json({ user, profilBelumLengkap: false });
  })
);

// Lengkapi profil setelah register via Google (tanpa perlu login sebelumnya)
router.post(
  "/google/lengkapi-profil",
  authLimiter,
  asyncHandler(async (req, res) => {
    wajibIsi(req.body, ["email", "nama_lengkap", "no_kontak"]);

    const email = teks(req.body.email).toLowerCase();
    const nama = teks(req.body.nama_lengkap);
    const nomor = normalisasiNomor(req.body.no_kontak);
    const institusi = teks(req.body.institusi);

    if (!email) throw badRequest("Email wajib diisi");
    if (!validasiEmail(email)) throw badRequest("Email tidak valid");
    if (!nama) throw badRequest("Nama lengkap wajib diisi");
    if (nama.length > 150) throw badRequest("Nama lengkap maksimal 150 karakter");
    if (!validasiNomorWhatsApp(nomor)) {
      throw badRequest("Nomor WhatsApp tidak valid. Gunakan format 08xxxxxxxxxx");
    }
    if (institusi.length > 255) throw badRequest("Institusi maksimal 255 karakter");

    const hasil = await pool.query(
      `SELECT id_pengguna FROM pengguna WHERE lower(email) = lower($1::character varying) LIMIT 1`,
      [email]
    );
    if (hasil.rows.length === 0) {
      throw badRequest("Akun dengan email tersebut tidak ditemukan");
    }
    const id_pengguna = hasil.rows[0].id_pengguna;

    if (await emailTerpakai(email, id_pengguna)) {
      throw conflict("Email sudah dipakai akun lain");
    }
    if (await nomorTerpakai(nomor, id_pengguna)) {
      throw conflict("Nomor WhatsApp sudah dipakai akun lain");
    }

    const updateRes = await pool.query(
      `UPDATE pengguna
       SET nama_lengkap = $1::character varying,
           email = $2::character varying,
           no_kontak = $3::character varying,
           institusi = $4::character varying,
           updated_at = now()
       WHERE id_pengguna = $5::integer
       RETURNING ${USER_PUBLIK}`,
      [nama, email, nomor, institusi || null, id_pengguna]
    );

    const user = serializeUser(updateRes.rows[0]);
    setCookieLogin(res, user.id_pengguna);

    logAman({
      id_pengguna: user.id_pengguna,
      role: user.role,
      aksi: "Lengkapi Profil Google",
      objek: "Akun pengguna",
      detail: "Data profil diisi dan login berhasil",
    });

    res.json({ message: "Profil berhasil lengkap. Login berhasil.", user });
  })
);

export default router;
