import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { IconChevronLeft } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { naskahKeUI } from "../../lib/admin";

const EditNaskah = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [naskah, setNaskah] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");

  const [judul, setJudul] = useState("");
  const [institusiAsal, setInstitusiAsal] = useState("");
  const [jumlahPenulis, setJumlahPenulis] = useState(1);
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
      setInstitusiAsal(naskahItem.institusi || "");
      setJumlahPenulis(naskahItem.jumlahPenulis);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (menyimpan) return;

    setMenyimpan(true);
    setError("");

    try {
      await api.patch(`/admin/naskah/${id}`, {
        judul,
        institusi_asal: institusiAsal,
        jumlah_penulis: jumlahPenulis,
        jumlah_bab: jumlahBab,
      });
      navigate(`/panel/naskah/${id}`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan perubahan."));
      setMenyimpan(false);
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

        <form onSubmit={handleSubmit} className="space-y-5 px-5 py-5">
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

          <div>
            <label htmlFor="institusi-asal" className="label">
              Institusi Asal
            </label>
            <input
              id="institusi-asal"
              type="text"
              value={institusiAsal}
              onChange={(e) => setInstitusiAsal(e.target.value)}
              maxLength={255}
              className="input"
              placeholder="Institusi asal naskah (opsional)"
            />
            <p className="field-hint">Maksimal 255 karakter</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="jumlah-penulis" className="label">
                Jumlah Penulis <span className="text-red-500">*</span>
              </label>
              <input
                id="jumlah-penulis"
                type="number"
                value={jumlahPenulis}
                onChange={(e) => setJumlahPenulis(Number(e.target.value))}
                required
                min={1}
                max={20}
                className="input"
              />
              <p className="field-hint">Antara 1 dan 20 penulis</p>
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
    </div>
  );
};

export default EditNaskah;
