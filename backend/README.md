# Backend Penerbitan

## Menjalankan

1. Salin `.env.example` menjadi `.env`, lalu isi koneksi PostgreSQL dan `JWT_SECRET`.
2. Install dependency:

   ```bash
   npm install
   ```

3. Jalankan migration dan seed master:

   ```bash
   npm run db:setup
   ```

4. Jalankan server development:

   ```bash
   npm run dev
   ```

Health check: `GET http://localhost:5000/api/health`

## Endpoint auth

- `POST /api/auth/register` — daftar akun penulis.
- `POST /api/auth/login` — login dengan email atau nomor WhatsApp.
- `GET /api/auth/me` — ambil sesi pengguna aktif.
- `POST /api/auth/logout` — hapus cookie sesi.
- `PUT /api/auth/profile` — perbarui nama, email, WhatsApp, dan institusi.
- `PUT /api/auth/password` — ubah kata sandi dengan verifikasi kata sandi lama.
- `POST /api/auth/forgot-password` — kirim kode OTP 6 digit (email/WhatsApp) untuk reset kata sandi.
- `POST /api/auth/reset-password` — simpan kata sandi baru dengan identifier + OTP.

Kode OTP reset disimpan di kolom `otp_code`/`otp_expiry` tabel pengguna, berlaku 5 menit, cooldown kirim ulang 1 menit, dan hanya bisa dipakai sekali. Login/register dibatasi 30 permintaan per 15 menit; alur reset dibatasi 10 permintaan per jam.

## Script

- `npm run migrate` — menjalankan semua file `sql/*.sql` yang belum pernah dijalankan.
- `npm run seed` — mengisi layanan, status naskah, template notifikasi, pengaturan, dan super admin awal.
- `npm run db:setup` — migration lalu seed.
- `npm run dev` — server dengan nodemon.
- `npm start` — server production.

## Catatan

- Migration bersifat aditif dan mengasumsikan tabel dasar dari schema awal sudah ada.
- Upload disimpan lokal di `uploads/` dan tidak disajikan sebagai static file publik.
- `EMAIL_MODE=console` akan mencetak link/token reset password ke log server.
- Naskah memakai soft delete melalui kolom `dihapus_pada` dan `dihapus_oleh`.
- `pembayaran.status_pembayaran` disimpan lowercase: `menunggu`, `terkonfirmasi`, `ditolak`.
- `.env` dan folder `uploads/` tidak boleh di-commit.
