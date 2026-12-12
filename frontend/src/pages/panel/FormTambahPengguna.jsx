import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Dropdown from "../../components/ui/Dropdown";
import { IconChevronLeft } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";

const FormTambahPengguna = () => {
  const navigate = useNavigate();

  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [form, setForm] = useState({
    nama_lengkap: "",
    email: "",
    no_kontak: "",
    password: "",
    role: "penulis",
    status: "Aktif",
  });

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;

    setFormError("");

    if (!form.nama_lengkap.trim())
      return setFormError("Nama lengkap wajib diisi.");
    if (form.nama_lengkap.trim().length > 150)
      return setFormError("Nama lengkap maksimal 150 karakter.");
    if (!form.email.trim())
      return setFormError("Email wajib diisi.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setFormError("Email tidak valid.");
    if (!form.no_kontak.trim())
      return setFormError("No. Kontak wajib diisi.");
    if (!form.password || form.password.length < 6)
      return setFormError("Password minimal 6 karakter.");

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    setMenyimpan(true);
    setError("");
    try {
      await api.post("/admin/pengguna", {
        nama_lengkap: form.nama_lengkap.trim(),
        email: form.email.trim(),
        no_kontak: form.no_kontak.trim(),
        password: form.password,
        role: form.role,
        aktif: form.status === "Aktif",
      });
      navigate("/panel/pengguna", {
        state: { pesan: "Pengguna berhasil ditambahkan." },
      });
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menambahkan pengguna."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const ubah = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFormError("");
    setError("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tambah Pengguna"
        subtitle="Tambah akun admin atau penulis baru ke sistem."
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

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Pengguna Baru</h2>
          <p className="card-subtitle">
            Isi data identitas, peran, dan status akun pengguna.
          </p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="tambah-nama" className="label">
              Nama Lengkap
            </label>
            <input
              id="tambah-nama"
              className="input"
              value={form.nama_lengkap}
              onChange={(e) => ubah("nama_lengkap", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tambah-email" className="label">
              Email
            </label>
            <input
              id="tambah-email"
              type="email"
              className="input"
              autoComplete="off"
              value={form.email}
              onChange={(e) => ubah("email", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tambah-kontak" className="label">
              No. Kontak
            </label>
            <input
              id="tambah-kontak"
              className="input"
              value={form.no_kontak}
              placeholder="08xx…"
              onChange={(e) => ubah("no_kontak", e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="tambah-password" className="label">
              Password
            </label>
            <input
              id="tambah-password"
              type="password"
              className="input"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => ubah("password", e.target.value)}
            />
            <p className="field-hint">Minimal 6 karakter.</p>
          </div>

          <Dropdown
            id="tambah-role"
            label="Role"
            value={form.role}
            onChange={(v) => ubah("role", v)}
            options={[
              { value: "penulis", label: "Penulis" },
              { value: "admin", label: "Admin" },
              { value: "super_admin", label: "Super Admin" },
            ]}
          />

          <div>
            <Dropdown
              id="tambah-status"
              label="Status Akun"
              value={form.status}
              onChange={(v) => ubah("status", v)}
              options={[
                { value: "Aktif", label: "Aktif" },
                { value: "Nonaktif", label: "Nonaktif" },
              ]}
            />
            <p className="field-hint">
              Akun nonaktif tidak dapat login, namun seluruh riwayat naskahnya
              tetap utuh.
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
            <button
              type="submit"
              className="btn-primary"
              disabled={menyimpan}
            >
              {menyimpan ? "Menyimpan…" : "Simpan"}
            </button>
          </div>
        </form>
      </Card>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
        labelTombol="Simpan"
      />
    </div>
  );
};

export default FormTambahPengguna;
