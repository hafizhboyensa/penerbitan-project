import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { IconAlert, IconCheckCircle, IconChevronLeft } from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/api";

const UbahProfil = () => {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nama: user?.nama_lengkap ?? "",
    email: user?.email ?? "",
    kontak: user?.no_kontak ?? "",
    institusi: user?.institusi ?? "",
  });

  const [pesan, setPesan] = useState({ jenis: "", teks: "" });
  const [menyimpan, setMenyimpan] = useState(false);

  const simpan = async (e) => {
    e.preventDefault();
    setPesan({ jenis: "", teks: "" });

    if (!form.nama.trim() || !form.email.trim() || !form.kontak.trim()) {
      setPesan({ jenis: "error", teks: "Nama lengkap, email, dan nomor WhatsApp wajib diisi." });
      return;
    }

    setMenyimpan(true);
    try {
      await updateProfile({
        nama_lengkap: form.nama.trim(),
        email: form.email.trim(),
        no_kontak: form.kontak.trim(),
        institusi: form.institusi.trim(),
      });
      setPesan({ jenis: "sukses", teks: "Perubahan data berhasil disimpan." });
      setTimeout(() => navigate("/penulis/profil"), 1500);
    } catch (err) {
      setPesan({ jenis: "error", teks: getErrorMessage(err, "Gagal menyimpan perubahan.") });
    } finally {
      setMenyimpan(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link
          to="/penulis/profil"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-muted hover:text-navy-700 hover:shadow-sm"
        >
          <IconChevronLeft className="h-5 w-5" />
        </Link>
        <PageHeader title="Ubah Profil" />
      </div>

      <Card>
        <form onSubmit={simpan} className="space-y-5 px-5 py-6 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="nama" className="label text-sm font-semibold text-ink">
                Nama Lengkap
              </label>
              <input
                id="nama"
                className="input"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Masukkan nama lengkap"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="email" className="label text-sm font-semibold text-ink">
                Email
              </label>
              <input
                id="email"
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="alamat@email.com"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="kontak" className="label text-sm font-semibold text-ink">
                Nomor WhatsApp
              </label>
              <input
                id="kontak"
                className="input"
                value={form.kontak}
                onChange={(e) => setForm({ ...form, kontak: e.target.value })}
                placeholder="Contoh: 081234567890"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="institusi" className="label text-sm font-semibold text-ink">
                Institusi
              </label>
              <input
                id="institusi"
                className="input"
                value={form.institusi}
                onChange={(e) => setForm({ ...form, institusi: e.target.value })}
                placeholder="Contoh: Universitas Gadjah Mada"
              />
            </div>
          </div>

          {pesan.teks && (
            <div
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                pesan.jenis === "sukses"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {pesan.jenis === "sukses" ? (
                <IconCheckCircle className="h-5 w-5 shrink-0" />
              ) : (
                <IconAlert className="h-5 w-5 shrink-0" />
              )}
              {pesan.teks}
            </div>
          )}

          <div className="flex pt-2">
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={menyimpan}>
              {menyimpan ? "Menyimpan…" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default UbahProfil;
