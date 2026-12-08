import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Dropdown from "../../components/ui/Dropdown";
import { IconChevronLeft } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { penggunaKeUI } from "../../lib/admin";

const FormPengguna = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pengguna, setPengguna] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    nama_lengkap: "",
    institusi: "",
    role: "penulis",
    status: "Aktif",
  });
  const [formError, setFormError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pengguna");
      const daftar = (res.data.pengguna ?? []).map(penggunaKeUI);
      const item = daftar.find((u) => String(u.id_pengguna) === String(id));

      if (!item) {
        setError("Pengguna tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setPengguna(item);
      setForm({
        nama_lengkap: item.nama_lengkap ?? "",
        institusi: item.institusi ?? "",
        role: item.role,
        status: item.status,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat pengguna."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;

    if (!form.nama_lengkap.trim()) return setFormError("Nama lengkap wajib diisi.");
    if (form.nama_lengkap.trim().length > 150)
      return setFormError("Nama lengkap maksimal 150 karakter.");
    if (form.institusi.trim().length > 255)
      return setFormError("Institusi maksimal 255 karakter.");

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    setFormError("");
    setMenyimpan(true);
    try {
      await api.patch(`/admin/pengguna/${id}`, {
        nama_lengkap: form.nama_lengkap.trim(),
        institusi: form.institusi.trim(),
        role: form.role,
        aktif: form.status === "Aktif",
      });
      navigate("/panel/pengguna", {
        state: { pesan: "Perubahan pengguna berhasil disimpan." },
      });
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menyimpan perubahan pengguna."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit Pengguna" subtitle="Memuat pengguna..." />
      </div>
    );
  }

  if (error && !pengguna) {
    return (
      <div className="space-y-6">
        <PageHeader title="Edit Pengguna" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/pengguna")}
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
        title="Edit Pengguna"
        subtitle="Perubahan langsung tersimpan ke server."
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/pengguna")}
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
          <h2 className="card-title">Data Pengguna</h2>
          <p className="card-subtitle">Ubah nama, institusi, peran, atau status akun.</p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="pengguna-nama" className="label">
              Nama Lengkap
            </label>
            <input
              id="pengguna-nama"
              className="input"
              value={form.nama_lengkap}
              onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="pengguna-institusi" className="label">
              Institusi
            </label>
            <input
              id="pengguna-institusi"
              className="input"
              value={form.institusi}
              onChange={(e) => setForm({ ...form, institusi: e.target.value })}
              placeholder="Kosongkan bila tidak ada institusi"
            />
          </div>

          <div>
            <label htmlFor="pengguna-email" className="label">
              Email
            </label>
            <input
              id="pengguna-email"
              className="input"
              value={pengguna.email || ""}
              placeholder="—"
              readOnly
            />
          </div>

          <div>
            <label htmlFor="pengguna-kontak" className="label">
              No. Kontak
            </label>
            <input
              id="pengguna-kontak"
              className="input"
              value={pengguna.no_kontak || ""}
              placeholder="—"
              readOnly
            />
          </div>

          <Dropdown
            id="pengguna-role-edit"
            label="Role"
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v })}
            options={[
              { value: "penulis", label: "Penulis" },
              { value: "admin", label: "Admin" },
              { value: "super_admin", label: "Super Admin" },
            ]}
          />

          <div>
            <Dropdown
              id="pengguna-status-edit"
              label="Status Akun"
              value={form.status}
              onChange={(v) => setForm({ ...form, status: v })}
              options={[
                { value: "Aktif", label: "Aktif" },
                { value: "Nonaktif", label: "Nonaktif" },
              ]}
            />
            <p className="field-hint">
              Akun nonaktif tidak dapat login, namun seluruh riwayat naskahnya tetap utuh.
            </p>
          </div>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate("/panel/pengguna")}
              className="btn-outline"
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

export default FormPengguna;
