import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import { IconChevronLeft, IconPlus, IconTrash } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { naskahKeUI } from "../../lib/admin";

const EditNaskah = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [naskah, setNaskah] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [error, setError] = useState("");

  const [judul, setJudul] = useState("");
  const [daftarPenulis, setDaftarPenulis] = useState([{ nama: "", institusi: "" }]);
  const [jumlahBab, setJumlahBab] = useState(1);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/naskah");
      const daftarNaskah = (res.data.naskah ?? []).map(naskahKeUI);
      const naskahItem = daftarNaskah.find((n) => String(n.id) === String(id));

      if (!naskahItem) {
        setError("Naskah tidak ditemukan");
        setMemuat(false);
        return;
      }

      setNaskah(naskahItem);
      setJudul(naskahItem.judul);
      setDaftarPenulis(
        (naskahItem.daftarPenulis ?? []).map((p) => ({
          nama: p.nama ?? "",
          institusi: p.institusi ?? "",
        }))
      );
      setJumlahBab(naskahItem.jumlahBab);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data naskah."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  const tambahBarisPenulis = () => {
    if (daftarPenulis.length >= 20) return;
    setDaftarPenulis((prev) => [...prev, { nama: "", institusi: "" }]);
  };

  const hapusBarisPenulis = (indeks) =>
    setDaftarPenulis((prev) => prev.filter((_, i) => i !== indeks));

  const ubahPenulis = (indeks, field, value) =>
    setDaftarPenulis((prev) =>
      prev.map((p, i) => (i === indeks ? { ...p, [field]: value } : p))
    );

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;

    const daftarBersih = daftarPenulis.map((p) => ({
      nama: p.nama.trim(),
      institusi: p.institusi.trim(),
    }));
    const kosong = daftarBersih.findIndex((p) => !p.nama);
    if (kosong >= 0) {
      setError(`Nama penulis ke-${kosong + 1} wajib diisi.`);
      return;
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    const daftarBersih = daftarPenulis.map((p) => ({
      nama: p.nama.trim(),
      institusi: p.institusi.trim(),
    }));

    setMenyimpan(true);
    setError("");

    try {
      await api.patch(`/admin/naskah/${id}`, {
        judul,
        daftar_penulis: daftarBersih,
        jumlah_bab: jumlahBab,
      });
      navigate(`/panel/naskah/${id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan perubahan."));
      setMenyimpan(false);
    } finally {
      setKonfirmasiSimpan(false);
    }
  };

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit Naskah" subtitle="Memuat data naskah..." />
      </div>
    );
  }

  if (error && !naskah) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit Naskah" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/naskah")}
              className="btn-outline mt-4"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Edit Naskah"
        subtitle={naskah ? `${naskah.kode} · Edit metadata naskah` : ""}
        action={
          <button
            type="button"
            onClick={() => navigate(`/panel/naskah/${id}`)}
            className="btn-ghost"
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Naskah</h2>
          <p className="card-subtitle">Ubah informasi dasar naskah</p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-5 px-5 py-5">
          <div>
            <label htmlFor="judul" className="label">
              Judul Naskah <span className="text-red-500">*</span>
            </label>
            <input
              id="judul"
              type="text"
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              required
              maxLength={255}
              className="input"
              placeholder="Masukkan judul naskah"
            />
            <p className="field-hint">Maksimal 255 karakter</p>
          </div>

          <div className="space-y-3">
            {daftarPenulis.map((p, idx) => (
              <div key={idx} className="space-y-3 rounded-xl border border-line p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">Penulis {idx + 1}</p>
                  <div className="flex items-center gap-2">
                    {idx === daftarPenulis.length - 1 && daftarPenulis.length < 20 && (
                      <button
                        type="button"
                        onClick={tambahBarisPenulis}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-navy-700 transition hover:border-amber-400 hover:text-amber-600"
                        aria-label="Tambah penulis"
                        title="Tambah penulis"
                      >
                        <IconPlus className="h-4 w-4" />
                      </button>
                    )}
                    {daftarPenulis.length > 1 && (
                      <button
                        type="button"
                        onClick={() => hapusBarisPenulis(idx)}
                        className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                        aria-label={`Hapus penulis ${idx + 1}`}
                      >
                        <IconTrash className="h-4 w-4" />
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`nama-penulis-${idx + 1}`} className="label">
                      Nama Penulis <span className="text-red-500">*</span>
                    </label>
                    <input
                      id={`nama-penulis-${idx + 1}`}
                      type="text"
                      value={p.nama}
                      onChange={(e) => ubahPenulis(idx, "nama", e.target.value)}
                      maxLength={150}
                      className="input"
                      placeholder="Nama penulis"
                    />
                  </div>
                  <div>
                    <label htmlFor={`institusi-penulis-${idx + 1}`} className="label">
                      Institusi
                    </label>
                    <input
                      id={`institusi-penulis-${idx + 1}`}
                      type="text"
                      value={p.institusi}
                      onChange={(e) => ubahPenulis(idx, "institusi", e.target.value)}
                      maxLength={255}
                      className="input"
                      placeholder="Institusi penulis (opsional)"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label htmlFor="jumlah-bab" className="label">
              Jumlah Bab <span className="text-red-500">*</span>
            </label>
            <input
              id="jumlah-bab"
              type="number"
              value={jumlahBab}
              onChange={(e) => setJumlahBab(Number(e.target.value))}
              required
              min={1}
              max={50}
              className="input"
            />
            <p className="field-hint">Antara 1 dan 50 bab</p>
          </div>

          <div className="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate(`/panel/naskah/${id}`)}
              className="btn-ghost"
              disabled={menyimpan}
            >
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={menyimpan}>
              {menyimpan ? "Menyimpan…" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Card>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
      />
    </div>
  );
};

export default EditNaskah;
