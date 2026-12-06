import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import env from "../config/env.js";

export const protect = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ message: "Tidak diizinkan, token tidak ditemukan" });
    }

    const decoded = jwt.verify(token, env.jwtSecret);

    const user = await pool.query(
      `SELECT id_pengguna, nama_lengkap, email, no_kontak, role, institusi, aktif, created_at,
              (password IS NOT NULL) AS punya_sandi
       FROM pengguna
       WHERE id_pengguna = $1`,
      [decoded.id_pengguna]
    );

    if (user.rows.length === 0) {
      return res.status(401).json({ message: "Tidak diizinkan, pengguna tidak ditemukan" });
    }

    if (!user.rows[0].aktif) {
      return res.status(403).json({ message: "Akun Anda sedang tidak aktif" });
    }

    req.user = user.rows[0];
    next();
  } catch (error) {
    console.error(error);
    res.status(401).json({ message: "Sesi tidak valid atau sudah kedaluwarsa" });
  }
};

// Hierarki role: super_admin mewarisi seluruh akses admin, dan admin
// mewarisi seluruh akses penulis. Jadi cukup menulis authorize('admin')
// untuk membuka akses ke admin sekaligus super admin.
const ROLE_LEVEL = {
  penulis: 1,
  admin: 2,
  super_admin: 3,
};

export const authorize = (...roles) => (req, res, next) => {
  const levelPengguna = ROLE_LEVEL[req.user?.role] ?? 0;
  const levelMinimal = Math.min(
    ...roles.map((role) => ROLE_LEVEL[role] ?? Infinity)
  );

  if (!req.user || levelPengguna < levelMinimal) {
    return res.status(403).json({ message: "Forbidden: akses ditolak" });
  }
  next();
};
