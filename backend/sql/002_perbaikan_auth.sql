-- Token reset disimpan sebagai hash SHA-256 (64 karakter).
-- Kolom awal hanya varchar(50), sehingga perlu diperlebar.
ALTER TABLE password_reset
  ALTER COLUMN token TYPE character varying(128);
