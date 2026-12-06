import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import {
  IconAlert,
  IconCheckCircle,
  IconChevronLeft,
  IconEye,
  IconEyeOff,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../lib/api";

const SandiInput = ({ id, label, value, onChange, lihat, onToggle, autoComplete }) => (
  <div>
    <label htmlFor={id} className="label">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={lihat ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className="input pr-11"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-400 hover:text-navy-700"
      >
        {lihat ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
      </button>
    </div>
  </div>
);

const UbahKataSandi = () => {
  const { changePassword } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    lama: "",
    baru: "",
    konfirmasi: "",
  });
  const [lihat, setLihat] = useState(false);
  const [pesan, setPesan] = useState({ jenis: "", teks: "" });
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  const mintaSimpan = (e) => {
    e.preventDefault();
    setPesan({ jenis: "", teks: "" });

    if (!form.lama || !form.baru || !form.konfirmasi) {
      setPesan({ jenis: "error", teks: "Semua kolom kata sandi wajib diisi." });
      return;
    }
    if (form.baru.length < 8) {
      setPesan({ jenis: "error", teks: "Kata sandi baru minimal 8 karakter." });
      return;
    }
    if (form.baru !== form.konfirmasi) {
      setPesan({ jenis: "error", teks: "Konfirmasi kata sandi tidak cocok." });
      return;
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;
    setMenyimpan(true);
    try {
      await changePassword({
        password_lama: form.lama,
        password_baru: form.baru,
      });
      navigate("/penulis/profil");
    } catch (err) {
      setPesan({ jenis: "error", teks: getErrorMessage(err, "Gagal mengubah kata sandi.") });
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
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
        <PageHeader title="Ubah Kata Sandi" />
      </div>

      <Card>
        <form onSubmit={mintaSimpan} className="space-y-5 px-5 py-6 sm:px-6">
          <SandiInput
            id="lama"
            label="Kata Sandi Lama"
            value={form.lama}
            onChange={(e) => setForm({ ...form, lama: e.target.value })}
            lihat={lihat}
            onToggle={() => setLihat((v) => !v)}
            autoComplete="current-password"
          />
          <SandiInput
            id="baru"
            label="Kata Sandi Baru"
            value={form.baru}
            onChange={(e) => setForm({ ...form, baru: e.target.value })}
            lihat={lihat}
            onToggle={() => setLihat((v) => !v)}
            autoComplete="new-password"
          />
          <SandiInput
            id="konfirmasi"
            label="Konfirmasi Kata Sandi Baru"
            value={form.konfirmasi}
            onChange={(e) => setForm({ ...form, konfirmasi: e.target.value })}
            lihat={lihat}
            onToggle={() => setLihat((v) => !v)}
            autoComplete="new-password"
          />

          {pesan.teks && (
            <div
              className={`rounded-lg px-4 py-3 text-sm ${
                pesan.jenis === "sukses"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {pesan.jenis === "sukses" ? (
                <div className="flex items-center gap-2">
                  <IconCheckCircle className="h-5 w-5 shrink-0" />
                  {pesan.teks}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <IconAlert className="h-5 w-5 shrink-0" />
                  {pesan.teks}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="btn-primary w-full sm:w-auto"
              disabled={menyimpan}
            >
              {menyimpan ? "Menyimpan…" : "Simpan Kata Sandi"}
            </button>
          </div>
        </form>
      </Card>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
        isi="Simpan kata sandi baru ini? Kata sandi lama tidak lagi berlaku setelah disimpan."
      />
    </div>
  );
};

export default UbahKataSandi;
