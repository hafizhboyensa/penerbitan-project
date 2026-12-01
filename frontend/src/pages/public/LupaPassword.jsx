import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PublicAuthNavbar } from "../../components/layout/PublicNavbar";
import { PublicAuthFooter } from "../../components/layout/PublicFooter";
import api, { getErrorMessage } from "../../lib/api";
import { deteksiIdentifier } from "../../lib/validasi";
import {
  IconArrowLeft,
  IconCheckCircle,
  IconEye,
  IconEyeOff,
  IconKey,
  IconLock,
} from "../../components/icons";

const LANGKAH = {
  EMAIL: "email",
  TERKIRIM: "terkirim",
  SANDI: "sandi",
  SELESAI: "selesai",
};

const KELAS_INPUT =
  "w-full h-11 rounded-lg border border-slate-200 bg-white text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15";

const KELAS_LABEL = "block text-[#1D293D] text-sm font-medium leading-5 mb-1.5";

const IkonHeader = ({ children }) => (
  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F0F4F9] text-[#1E3A5F]">
    {children}
  </div>
);

const PesanError = ({ pesan }) =>
  pesan ? (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
    >
      {pesan}
    </div>
  ) : null;

const TombolKembali = () => (
  <Link
    to="/login"
    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg text-sm font-semibold leading-5 text-[#45556C] transition-colors hover:text-[#1E3A5F]"
  >
    <IconArrowLeft className="h-4 w-4" />
    Kembali ke halaman Masuk
  </Link>
);

/**
 * Alur lupa kata sandi dalam satu halaman:
 *   1. masukkan email / nomor WhatsApp
 *   2. konfirmasi tautan terkirim
 *   3. buat kata sandi baru
 *   4. selesai
 *
 * Tautan reset memakai token dari email:
 *   /reset-password?token=...
 */
export default function LupaPassword({ langkahAwal = LANGKAH.EMAIL, identifierAwal = "" }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [langkah, setLangkah] = useState(langkahAwal);
  const [identifier, setIdentifier] = useState(identifierAwal);
  const [tujuan, setTujuan] = useState(identifierAwal);
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [lihatKonfirmasi, setLihatKonfirmasi] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [memuatToken, setMemuatToken] = useState(false);
  const [tokenValid, setTokenValid] = useState(
    langkahAwal === LANGKAH.SANDI ? false : null
  );
  const [pesanUlang, setPesanUlang] = useState("");

  useEffect(() => {
    if (langkahAwal !== LANGKAH.SANDI) return undefined;

    if (!token) {
      setError("Tautan reset tidak ditemukan. Silakan minta tautan baru.");
      setTokenValid(false);
      return undefined;
    }

    let aktif = true;
    setMemuatToken(true);
    setError("");

    api
      .get(`/auth/reset-password/${encodeURIComponent(token)}`)
      .then((res) => {
        if (!aktif) return;
        setTujuan(res.data.email || "");
        setTokenValid(true);
      })
      .catch((err) => {
        if (!aktif) return;
        setError(
          getErrorMessage(err, "Tautan reset tidak valid atau sudah kedaluwarsa.")
        );
        setTokenValid(false);
      })
      .finally(() => {
        if (aktif) setMemuatToken(false);
      });

    return () => {
      aktif = false;
    };
  }, [langkahAwal, token]);

  const handleKirim = async (e) => {
    e.preventDefault();
    setError("");
    setPesanUlang("");

    const kunci = identifier.trim();
    if (!kunci) {
      setError("Email atau nomor WhatsApp wajib diisi.");
      return;
    }
    if (deteksiIdentifier(kunci) === "tidak-valid") {
      setError("Masukkan email atau nomor WhatsApp yang valid.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { identifier: kunci });
      setTujuan(kunci);
      setLangkah(LANGKAH.TERKIRIM);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim tautan reset."));
    } finally {
      setLoading(false);
    }
  };

  const handleSimpan = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Tautan reset tidak ditemukan. Silakan minta tautan baru.");
      return;
    }
    if (!tokenValid) {
      setError("Tautan reset tidak valid atau sudah kedaluwarsa.");
      return;
    }
    if (sandiBaru.length < 8) {
      setError("Kata sandi minimal 8 karakter.");
      return;
    }
    if (sandiBaru !== konfirmasi) {
      setError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password: sandiBaru });
      setLangkah(LANGKAH.SELESAI);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui kata sandi."));
    } finally {
      setLoading(false);
    }
  };

  const kirimUlang = async () => {
    setError("");
    setPesanUlang("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", {
        identifier: tujuan || identifier,
      });
      setPesanUlang("Tautan reset telah dikirim ulang.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim ulang tautan reset."));
    } finally {
      setLoading(false);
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

      <PublicAuthNavbar />

      <main className="relative z-10 flex-1 flex justify-center items-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-[512px] p-6 sm:p-10 rounded-2xl bg-white shadow-[0_12px_40px_-8px_rgba(15,23,42,0.22)]">
          {/* ---------------- Langkah 1: masukkan email / nomor WA ---------------- */}
          {langkah === LANGKAH.EMAIL && (
            <>
              <IkonHeader>
                <IconKey className="h-6 w-6" />
              </IkonHeader>

              <h1 className="mt-6 text-[#0F172B] text-2xl sm:text-[32px] font-bold leading-tight sm:leading-10">
                Lupa kata sandi?
              </h1>
              <p className="mt-2 text-[#45556C] text-sm sm:text-base leading-6">
                Masukkan email atau nomor WhatsApp yang terdaftar. Kami akan
                mengirim tautan untuk membuat kata sandi baru.
              </p>

              <form onSubmit={handleKirim} className="mt-6 space-y-5">
                <PesanError pesan={error} />

                <div>
                  <label htmlFor="lupa-identifier" className={KELAS_LABEL}>
                    Email atau Nomor WhatsApp
                  </label>
                  <input
                    id="lupa-identifier"
                    type="text"
                    inputMode="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="Masukkan email atau nomor WhatsApp"
                    required
                    className={`${KELAS_INPUT} px-3.5`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-white text-base font-semibold"
                >
                  {loading ? "Mengirim…" : "Kirim Tautan Reset"}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-2">
                <TombolKembali />
              </div>
            </>
          )}

          {/* ---------------- Langkah 2: tautan terkirim ---------------- */}
          {langkah === LANGKAH.TERKIRIM && (
            <>
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <IconCheckCircle className="h-8 w-8" />
                </div>
              </div>

              <h1 className="mt-6 text-center text-[#0F172B] text-2xl font-bold leading-8">
                Periksa email Anda
              </h1>
              <p className="mt-3 text-center text-[#45556C] text-sm sm:text-base leading-[26px]">
                Jika akun terdaftar, tautan reset telah dikirim ke email
                terdaftar
                {tujuan ? (
                  <>
                    {" "}
                    untuk akun{" "}
                    <span className="font-semibold break-words text-[#1E3A5F]">
                      {tujuan}
                    </span>
                  </>
                ) : null}
                . Tautan berlaku selama 30 menit.
              </p>

              {pesanUlang && (
                <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-center text-sm text-emerald-700">
                  {pesanUlang}
                </p>
              )}

              <div className="mt-8 space-y-3">
                <p className="text-center text-sm text-[#45556C]">
                  Buka tautan yang dikirim ke email untuk membuat kata sandi
                  baru.
                </p>
                <button
                  type="button"
                  onClick={kirimUlang}
                  disabled={loading}
                  className="w-full min-h-[44px] text-sm font-semibold text-[#284870] hover:underline disabled:opacity-60"
                >
                  {loading ? "Mengirim ulang…" : "Kirim ulang tautan"}
                </button>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-2">
                <TombolKembali />
              </div>
            </>
          )}

          {/* ---------------- Langkah 3: buat kata sandi baru ---------------- */}
          {langkah === LANGKAH.SANDI && (
            <>
              <IkonHeader>
                <IconLock className="h-6 w-6" />
              </IkonHeader>

              <h1 className="mt-6 text-[#0F172B] text-2xl sm:text-[32px] font-bold leading-tight sm:leading-10">
                Buat kata sandi baru
              </h1>
              <p className="mt-2 text-[#45556C] text-sm sm:text-base leading-6">
                {tujuan ? `Untuk akun ${tujuan}. ` : ""}
                Gunakan kata sandi yang kuat dan belum pernah dipakai.
              </p>

              {memuatToken && (
                <p className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#45556C]">
                  Memeriksa tautan reset…
                </p>
              )}

              {!memuatToken && tokenValid === false && (
                <p className="mt-4 text-sm text-[#45556C]">
                  Tautan tidak valid atau sudah kedaluwarsa.{" "}
                  <Link
                    to="/lupa-password"
                    className="font-semibold text-[#1E3A5F] hover:underline"
                  >
                    Minta tautan baru
                  </Link>
                  .
                </p>
              )}

              <form onSubmit={handleSimpan} className="mt-6 space-y-5">
                <PesanError pesan={error} />

                <div>
                  <label htmlFor="sandi-baru" className={KELAS_LABEL}>
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="sandi-baru"
                      type={lihatSandi ? "text" : "password"}
                      autoComplete="new-password"
                      value={sandiBaru}
                      onChange={(e) => setSandiBaru(e.target.value)}
                      placeholder="Minimal 8 karakter"
                      required
                      className={`${KELAS_INPUT} pl-3.5 pr-11`}
                    />
                    <button
                      type="button"
                      aria-label={
                        lihatSandi
                          ? "Sembunyikan kata sandi"
                          : "Lihat kata sandi"
                      }
                      onClick={() => setLihatSandi((v) => !v)}
                      className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg text-[#62748E] transition-colors hover:bg-slate-100/70"
                    >
                      {lihatSandi ? (
                        <IconEyeOff className="h-5 w-5" />
                      ) : (
                        <IconEye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1.5 text-xs leading-4 text-[#62748E]">
                    Minimal 8 karakter. Kombinasikan huruf besar, angka, dan
                    simbol.
                  </p>
                </div>

                <div>
                  <label htmlFor="konfirmasi-sandi" className={KELAS_LABEL}>
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="konfirmasi-sandi"
                      type={lihatKonfirmasi ? "text" : "password"}
                      autoComplete="new-password"
                      value={konfirmasi}
                      onChange={(e) => setKonfirmasi(e.target.value)}
                      placeholder="Ulangi kata sandi baru"
                      required
                      className={`${KELAS_INPUT} pl-3.5 pr-11`}
                    />
                    <button
                      type="button"
                      aria-label={
                        lihatKonfirmasi
                          ? "Sembunyikan konfirmasi kata sandi"
                          : "Lihat konfirmasi kata sandi"
                      }
                      onClick={() => setLihatKonfirmasi((v) => !v)}
                      className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-lg text-[#62748E] transition-colors hover:bg-slate-100/70"
                    >
                      {lihatKonfirmasi ? (
                        <IconEyeOff className="h-5 w-5" />
                      ) : (
                        <IconEye className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || memuatToken || tokenValid !== true}
                  className="w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-white text-base font-semibold"
                >
                  {loading ? "Menyimpan…" : "Simpan Kata Sandi Baru"}
                </button>
              </form>

              <div className="mt-6 border-t border-slate-100 pt-2">
                <TombolKembali />
              </div>
            </>
          )}

          {/* ---------------- Langkah 4: selesai ---------------- */}
          {langkah === LANGKAH.SELESAI && (
            <>
              <div className="flex justify-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                  <IconCheckCircle className="h-8 w-8" />
                </div>
              </div>

              <h1 className="mt-6 text-center text-[#0F172B] text-2xl font-bold leading-8">
                Kata sandi berhasil diperbarui
              </h1>
              <p className="mt-3 text-center text-[#45556C] text-sm sm:text-base leading-6">
                Silakan masuk kembali menggunakan kata sandi baru Anda.
              </p>

              <button
                type="button"
                onClick={() => navigate("/login", { replace: true })}
                className="mt-8 w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-white text-base font-semibold"
              >
                Masuk
              </button>
            </>
          )}
        </div>
      </main>

      <PublicAuthFooter className="relative z-10" />
    </div>
  );
}
