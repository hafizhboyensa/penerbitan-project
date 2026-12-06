-- Layanan penerbitan versi baru:
-- hapus kolom termasuk_haki & biaya_pertama, tambah bestseller & deskripsi_tambahan,
-- kosongkan seluruh data layanan. Pesanan lama dipertahankan (id_layanan di-null-kan).

UPDATE naskah SET id_layanan = NULL WHERE id_layanan IS NOT NULL;

DELETE FROM layanan_penerbitan;

ALTER TABLE layanan_penerbitan
  DROP COLUMN IF EXISTS termasuk_haki,
  DROP COLUMN IF EXISTS biaya_pertama,
  ADD COLUMN IF NOT EXISTS bestseller boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS deskripsi_tambahan text;
