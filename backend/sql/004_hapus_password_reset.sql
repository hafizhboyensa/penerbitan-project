-- Reset kata sandi kini memakai OTP 6 digit di kolom otp_code/otp_expiry
-- tabel pengguna, sehingga tabel token reset tidak lagi dipakai.
DROP TABLE IF EXISTS password_reset;
