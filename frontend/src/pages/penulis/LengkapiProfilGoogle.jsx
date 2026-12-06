import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";
import { validasiNomorWhatsApp } from "../../lib/validasi";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";

const LengkapiProfilGoogle = () => {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nama_lengkap: "",
    email: "",
    no_kontak: "",
    institusi: "",
  });

  const [pesan, setPesan] = useState({ jenis: "", teks: "" });
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  useEffect(() => {
    const pendingEmail = sessionStorage.getItem("google_email_pending") || user?.email || "";
    setForm((prev) => ({
      ...prev,
      nama_lengkap: user?.nama_lengkap ?? "",
      email: pendingEmail,
      no_kontak: user?.no_kontak ?? "",
      institusi: user?.institusi ?? "",
    }));
  }, [user]);

  const mintaSimpan = (e) => {
    e.preventDefault();
    setPesan({ jenis: "", teks: "" });

    if (!form.email) {
      setPesan({ jenis: "error", teks: "Email Google tidak tersedia. Silakan login ulang." });
      return;
    }
    if (!form.nama_lengkap.trim()) {
      setPesan({ jenis: "error", teks: "Nama lengkap wajib diisi." });
      return;
    }
    if (!form.no_kontak.trim() || !validasiNomorWhatsApp(form.no_kontak)) {
      setPesan({
        jenis: "error",
        teks: "Nomor WhatsApp aktif wajib diisi (format 08xxxxxxxxxx).",
      });
      return;
    }
    if (!form.institusi.trim()) {
      setPesan({ jenis: "error", teks: "Institusi wajib diisi." });
      return;
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;
    setMenyimpan(true);
    try {
      const res = await api.post("/auth/google/lengkapi-profil", {
        email: form.email.trim(),
        nama_lengkap: form.nama_lengkap.trim(),
        no_kontak: form.no_kontak.trim(),
        institusi: form.institusi.trim(),
      });

      sessionStorage.removeItem("google_email_pending");
      if (res.data?.user) {
        setUser(res.data.user);
      }

      navigate("/penulis/status", { replace: true });
    } catch (err) {
      setPesan({
        jenis: "error",
        teks: getErrorMessage(err, "Gagal menyimpan profil."),
      });
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#1E3A5F] flex flex-col relative font-inter">
      {/* Decorative Background */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="rounded-full bg-[#FE9A00]/15 w-96 h-96 absolute -right-16 -top-24" />
        <div className="rounded-full bg-[#3B6998]/30 w-[448px] h-[448px] absolute -left-24 -bottom-24" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, transparent 27px, #ffffff 27px)",
            backgroundSize: "100% 28px",
          }}
        />
      </div>

      {/* Header */}
      <div className="bg-[#1E3A5F] py-6 px-4 sm:px-6">
        <div className="max-w-[512px] mx-auto">
          <Link
            to="/login"
            onClick={() => sessionStorage.removeItem("google_email_pending")}
            className="text-[#FE9A00] text-sm font-semibold hover:underline"
          >
            ← Kembali ke Masuk
          </Link>
          <h1 className="mt-4 text-[#0F172B] text-2xl sm:text-[32px] font-bold leading-tight sm:leading-10">
            Lengkapi Profil Anda
          </h1>
          <p className="mt-2 text-[#45556C] text-sm sm:text-base leading-6">
            Data Anda akan digunakan untuk pengajuan naskah dan pembayaran.
          </p>
        </div>
      </div>

      {/* Form Card */}
      <main className="relative z-10 flex-1 flex justify-center items-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-[512px] p-6 sm:p-10 rounded-2xl bg-white shadow-[0_12px_40px_-8px_rgba(15,23,42,0.22)]">
          <form onSubmit={mintaSimpan} className="space-y-5">
            {pesan.teks && (
              <div
                role="alert"
                className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                  pesan.jenis === "sukses"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {pesan.teks}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="nama_lengkap"
                className="block text-[#1D293D] text-sm font-medium leading-5 mb-1.5"
              >
                Nama Lengkap
              </label>
              <input
                id="nama_lengkap"
                type="text"
                value={form.nama_lengkap}
                onChange={(e) =>
                  setForm({ ...form, nama_lengkap: e.target.value })
                }
                placeholder="Masukkan nama lengkap"
                required
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="no_kontak"
                className="block text-[#1D293D] text-sm font-medium leading-5 mb-1.5"
              >
                Nomor WhatsApp Aktif
              </label>
              <input
                id="no_kontak"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.no_kontak}
                onChange={(e) => setForm({ ...form, no_kontak: e.target.value })}
                placeholder="0812xxxxxxxx"
                required
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 transition"
              />
              <p className="mt-1.5 text-[#62748E] text-xs leading-4">
                Gunakan nomor WhatsApp aktif untuk konfirmasi akun dan
                pembayaran.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="institusi"
                className="block text-[#1D293D] text-sm font-medium leading-5 mb-1.5"
              >
                Institusi
              </label>
              <input
                id="institusi"
                type="text"
                value={form.institusi}
                onChange={(e) => setForm({ ...form, institusi: e.target.value })}
                placeholder="Contoh: Universitas Gadjah Mada"
                required
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 transition"
              />
            </div>

            {/* Email read-only info */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-[#1D293D] text-sm font-medium leading-5 mb-1.5"
              >
                Email (dari Google)
              </label>
              <input
                id="email"
                type="email"
                value={form.email}
                readOnly
                className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-slate-50 text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none focus:border-transparent focus:ring-0 transition"
              />
            </div>

            <button
              type="submit"
              disabled={menyimpan}
              className="cursor-pointer w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-white text-base font-semibold"
            >
              {menyimpan ? "Menyimpan…" : "Selesaikan & Masuk"}
            </button>
          </form>

          <div className="pt-6 text-center">
            <span className="text-[#1E3A5F] text-sm leading-[22.75px]">
              Sudah lengkap? Masuk langsung di
            </span>{" "}
            <Link
              to="/login"
              onClick={() => sessionStorage.removeItem("google_email_pending")}
              className="text-[#1E3A5F] hover:underline text-sm font-semibold leading-[22.75px]"
            >
              Masuk
            </Link>
          </div>
        </div>
      </main>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
        labelTombol="Simpan & Masuk"
      />
    </div>
  );
};

export default LengkapiProfilGoogle;
