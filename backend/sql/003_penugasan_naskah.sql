-- ============================================================
-- Fase 6: Penugasan / Klaim Naskah
-- Setiap naskah dapat ditugaskan ke satu admin sebagai
-- penanggung jawab agar tidak ada tumpang tindih antar-admin.
-- ============================================================

-- Kolom penugasan pada tabel naskah -----------------------
ALTER TABLE naskah
  ADD COLUMN IF NOT EXISTS admin_id integer,
  ADD COLUMN IF NOT EXISTS diklaim_pada timestamp without time zone;

-- Foreign key ke tabel pengguna ---------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'naskah_admin_id_fkey'
  ) THEN
    ALTER TABLE naskah
      ADD CONSTRAINT naskah_admin_id_fkey
      FOREIGN KEY (admin_id) REFERENCES pengguna(id_pengguna)
      ON DELETE SET NULL;
  END IF;
END $$;

-- Index untuk accelerates pencarian naskah yang ditugaskan.
CREATE INDEX IF NOT EXISTS ix_naskah_admin_id
  ON naskah (admin_id);

-- Index parsial khusus naskah aktif yang belum ditugaskan,
-- dipakai untuk daftar antrean kerja admin.
CREATE INDEX IF NOT EXISTS ix_naskah_aktif_belum_ditugaskan
  ON naskah (tanggal_pesan DESC NULLS LAST)
  WHERE dihapus_pada IS NULL AND admin_id IS NULL;
