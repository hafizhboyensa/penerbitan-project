import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from "../config/db.js";
import { protect } from '../middleware/auth.js';

const router = express.Router();

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Strict',
    maxAge: 30 * 24 * 60 * 100 // 30 days
}

const generateToken = (id_pengguna) => {
    return jwt.sign({ id_pengguna }, process.env.JWT_SECRET, {
        expiresIn: '30d'
    });
}

// Normalisasi nomor WhatsApp ke format lokal (08xxxxxxxxxx).
const normalisasiNomor = (nomor = '') => {
    let digit = String(nomor).replace(/\D/g, '');

    if (digit.startsWith('62')) {
        digit = '0' + digit.slice(2);
    } else if (digit.startsWith('8')) {
        digit = '0' + digit;
    }

    return digit;
};

// Nomor WhatsApp Indonesia: 08, diawali 1-9, total 10-14 digit.
const POLA_NOMOR_WA = /^08[1-9]\d{7,11}$/;

const validasiNomorWhatsApp = (nomor) => POLA_NOMOR_WA.test(normalisasiNomor(nomor));

// Bentuk-bentuk nomor untuk pencarian, agar data lama yang formatnya
// berbeda (08…, 628…, 8…) tetap bisa ditemukan.
const bentukPencarianNomor = (nomor) => {
    const lokal = normalisasiNomor(nomor);
    return [lokal, '62' + lokal.slice(1), lokal.slice(1)];
};

// Register
router.post('/register', async (req, res) => {
    const { nama_lengkap, email, no_kontak, password } = req.body;

    if (!nama_lengkap || !email || !no_kontak || !password) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    if (!validasiNomorWhatsApp(no_kontak)) {
        return res.status(400).json({ message: 'Nomor WhatsApp tidak valid' });
    }

    const userExists = await pool.query('SELECT * FROM pengguna WHERE email = $1', [email]);

    if (userExists.rows.length > 0) {
        return res.status(400).json({ message: 'Email sudah terdaftar' });
    }

    // Nomor WhatsApp dipakai sebagai kredensial login, jadi harus unik.
    const [nomorLokal, nomorInternasional, nomorTanpaNol] = bentukPencarianNomor(no_kontak);
    const nomorExists = await pool.query(
        "SELECT id_pengguna FROM pengguna WHERE regexp_replace(no_kontak, '[^0-9]', '', 'g') IN ($1, $2, $3)",
        [nomorLokal, nomorInternasional, nomorTanpaNol]
    );

    if (nomorExists.rows.length > 0) {
        return res.status(400).json({ message: 'Nomor WhatsApp sudah terdaftar' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await pool.query(
        'INSERT INTO pengguna (nama_lengkap, email, no_kontak, password) VALUES ($1, $2, $3, $4) RETURNING id_pengguna, nama_lengkap, email, no_kontak, role',
        [nama_lengkap, email, nomorLokal, hashedPassword]
    );

    const token = generateToken(newUser.rows[0].id_pengguna);

    res.cookie('token', token, cookieOptions);

    return res.status(201).json({ user: newUser.rows[0] });
})

// Login — menerima email atau nomor WhatsApp
router.post('/login', async (req, res) => {
    const { password } = req.body;
    const identifier = req.body.identifier ?? req.body.email;

    if (!identifier || !password) {
        return res.status(400).json({ message: 'Please provide all required fields' });
    }

    const kataKunci = String(identifier).trim();
    let user;

    if (kataKunci.includes('@')) {
        user = await pool.query('SELECT * FROM pengguna WHERE LOWER(email) = LOWER($1)', [kataKunci]);
    } else {
        const [nomorLokal, nomorInternasional, nomorTanpaNol] = bentukPencarianNomor(kataKunci);

        if (!nomorLokal) {
            return res.status(400).json({ message: 'Invalid credentials' });
        }

        user = await pool.query(
            "SELECT * FROM pengguna WHERE regexp_replace(no_kontak, '[^0-9]', '', 'g') IN ($1, $2, $3)",
            [nomorLokal, nomorInternasional, nomorTanpaNol]
        );
    }

    if (user.rows.length === 0) {
        return res.status(400).json({ message: 'Invalid credentials' });
    }

    const userData = user.rows[0];

    const isMatch = await bcrypt.compare(password, userData.password);

    if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = generateToken(userData.id_pengguna);

    res.cookie('token', token, cookieOptions);

    res.json({ user: { id_pengguna: userData.id_pengguna, nama_lengkap: userData.nama_lengkap, email: userData.email, no_kontak: userData.no_kontak, role: userData.role } });
})

// Me
router.get('/me', protect, async (req, res) => {
    res.json(req.user)
})

// Logout
router.post('/logout', (req, res) => {
    res.cookie('token', '', { ...cookieOptions, maxAge: 1 });
    res.json({ message: 'Logged out successfully' });
})

export default router;