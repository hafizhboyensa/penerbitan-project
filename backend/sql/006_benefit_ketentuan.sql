-- Ganti deskripsi_tambahan menjadi dua kolom terpisah: ketentuan & benefit.

ALTER TABLE layanan_penerbitan
  DROP COLUMN IF EXISTS deskripsi_tambahan,
  ADD COLUMN IF NOT EXISTS ketentuan text,
  ADD COLUMN IF NOT EXISTS benefit text;
