import jwt from 'jsonwebtoken';
import pool from "../config/db.js";

export const protect = async (req, res, next) => {
    try {
        const token = req.cookies.token;

        if (!token) {
            return res.status(401).json({ message: "Not authorized, no token" });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await pool.query("SELECT id_pengguna, nama_lengkap, email, no_kontak, role FROM pengguna WHERE id_pengguna = $1", [decoded.id_pengguna]);

        if (user.rows.length === 0) {
            return res.status(401).json({ message: "Not authorized, user not found" });
        }

        req.user = user.rows[0];
        next();

    } catch (error) {
        console.error(error);
        res.status(401).json({ message: "Not authorized, token failed" });
    }
}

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