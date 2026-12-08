import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import { IconChevronLeft } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { statusKeUI } from "../../lib/admin";

const FORM_KOSONG = { nama: "", deskripsi: "", terhubung: true };

const FormStatus = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const modeEdit = Boolean(id);

  const [statusItem, setStatusItem] = useState(null);
  const [memuat, setMemuat] = useState(modeEdit);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");

  const muat = useCallback(async () => {
    if (!modeEdit) return;
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/status");
      const daftar = (res.data.status ?? []).map(statusKeUI);
      const item = daftar.find((s) => String(s.id_status) === String(id));

      if (!item) {
        setError("Status tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setStatusItem(item);
      setForm({
        nama: item.nama,
        deskripsi: item.deskripsi,
        terhubung: item.terhubung,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat status naskah."));
    } finally {
      setMemuat(false);
    }
  }, [id, modeEdit]);

  useEffect(() => {
    muat();
  }, [muat]);

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;
    if (!form.nama.trim()) return setFormError("Nama status wajib diisi.");

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    setFormError("");
    setMenyimpan(true);
    try {
      const payload = {
        nama_status: form.nama.trim(),
        deskripsi: form.deskripsi.trim(),
        terhubung: form.terhubung,
      };

      if (modeEdit) {
        await api.patch(`/admin/status/${id}`, payload);
        navigate("/panel/status-naskah", {
          state: { pesan: "Perubahan status berhasil disimpan." },
        });
      } else {
        await api.post("/admin/status", payload);
        navigate("/panel/status-naskah", {
          state: { pesan: "Status baru berhasil ditambahkan." },
        });
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menyimpan status."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const judul = modeEdit ? "Edit Status" : "Tambah Status";

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Memuat status naskah..." />
      </div>
    );
  }

  if (error && !statusItem) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/status-naskah")}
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
        title={judul}
        subtitle="Perubahan langsung tersimpan ke server."
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/status-naskah")}
            className="btn-ghost"
            disabled={menyimpan}
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Status</h2>
          <p className="card-subtitle">Lengkapi data status naskah.</p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="status-nama" className="label">
              Nama Status
            </label>
            <input
              id="status-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Proses Editing"
            />
          </div>
          <div>
            <label htmlFor="status-deskripsi" className="label">
              Deskripsi
            </label>
            <textarea
              id="status-deskripsi"
              rows={3}
              className="input min-h-[90px] resize-y py-3"
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Penjelasan singkat status ini."
            />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.terhubung}
              onChange={(e) => setForm({ ...form, terhubung: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
            />
            Termasuk alur penerbitan (dihitung sebagai tahap progres)
          </label>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate("/panel/status-naskah")}
              className="btn-outline"
              disabled={menyimpan}
            >
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={menyimpan}>
              {menyimpan ? "Menyimpan…" : "Simpan Status"}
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

export default FormStatus;
