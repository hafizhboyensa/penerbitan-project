-- ============================================================
-- Fase 7: multi-penulis per naskah
-- Kolom daftar_penulis (jsonb) berisi array terurut
-- [{"nama": "...", "institusi": "..."}]; elemen pertama adalah
-- pemesan (penulis 1, terkunci dari profil akun).
-- institusi_asal & jumlah_penulis dipertahankan sebagai turunan
-- yang disinkronkan server (institusi penulis 1 & panjang array).
-- Kolom turnitin_lolos & template_penerbit dihapus: pengguna
-- tidak pernah mengisinya.
-- ============================================================

ALTER TABLE naskah
  ADD COLUMN IF NOT EXISTS daftar_penulis jsonb NOT NULL DEFAULT '[]'::jsonb;

-- Backfill baris lama: satu elemen penulis dari akun pemesan.
UPDATE naskah n
SET daftar_penulis = jsonb_build_array(
      jsonb_build_object(
        'nama', coalesce(u.nama_lengkap, ''),
        'institusi', coalesce(n.institusi_asal, u.institusi, '')
      )
    )
FROM pengguna u
WHERE u.id_pengguna = n.id_penulis
  AND (n.daftar_penulis = '[]'::jsonb);

ALTER TABLE naskah
  DROP COLUMN IF EXISTS turnitin_lolos,
  DROP COLUMN IF EXISTS template_penerbit;
