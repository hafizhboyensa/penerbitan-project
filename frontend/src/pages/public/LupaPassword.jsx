import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { PublicAuthNavbar } from "../../components/layout/PublicNavbar";
import { PublicAuthFooter } from "../../components/layout/PublicFooter";
import api, { getErrorMessage } from "../../lib/api";
import { deteksiIdentifier } from "../../lib/validasi";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import {
  IconCheckCircle,
  IconChevronLeft,
  IconEye,
  IconEyeOff,
} from "../../components/icons";

const LANGKAH = {
  EMAIL: "email",
  OTP: "otp",
  SANDI: "sandi",
  SELESAI: "selesai",
};

const KELAS_INPUT =
  "w-full h-11 rounded-lg border border-slate-200 bg-white text-[#0F172B] placeholder:text-[#90A1B9] text-base outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15";

const KELAS_LABEL = "block text-[#1D293D] text-sm font-medium leading-5 mb-1.5";

const KELAS_TOMBOL =
  "w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] text-white text-base font-semibold";

const PesanError = ({ pesan }) =>
  pesan ? (
    <div
      role="alert"
      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
    >
      {pesan}
    </div>
  ) : null;

const TombolBackIkon = ({ onClick, label }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onClick}
    className="w-10 h-10 shrink-0 flex items-center justify-center rounded-lg border border-line bg-white text-muted hover:text-navy-700 hover:shadow-sm transition cursor-pointer"
  >
    <IconChevronLeft className="h-5 w-5" />
  </button>
);

/**
 * Alur lupa kata sandi dalam satu halaman:
 *   1. masukkan email / nomor WhatsApp
 *   2. masukkan kode OTP 6 digit yang dikirim (email/WhatsApp)
 *   3. buat kata sandi baru
 *   4. selesai -> diarahkan ke halaman masuk
 *
 * OTP diverifikasi bersama kata sandi baru di POST /auth/reset-password
 * (identifier + otp + password), disimpan backend di tabel pengguna.
 */
export default function LupaPassword() {
  const navigate = useNavigate();

  const [langkah, setLangkah] = useState(LANGKAH.EMAIL);
  const [identifier, setIdentifier] = useState("");
  const [tujuan, setTujuan] = useState("");

  // 6 digit OTP terpisah
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpFinal, setOtpFinal] = useState("");
  const inputRefs = useRef([]);

  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [lihatKonfirmasi, setLihatKonfirmasi] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  const [expiraAt, setExpiraAt] = useState(null); // timestamp ms kode sudah kedaluwarsa
  const [masaNow, setMasaNow] = useState(0); // tick counter tiap detik

  useEffect(() => {
    const tick = () => setMasaNow(Date.now());
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiraAt]);

  const waktuTersisa =
    expiraAt !== null && Number.isFinite(expiraAt)
      ? Math.ceil((expiraAt - (masaNow || Date.now())) / 1000)
      : null;

  const kanalLabel =
    deteksiIdentifier(tujuan) === "whatsapp" ? "WhatsApp" : "Email";

  const aturExpiraAt = (nilai) => {
    const ts = Date.parse(nilai ?? "");
    setExpiraAt(Number.isFinite(ts) ? ts : null);
  };

  const resetOtp = () => {
    setOtpDigits(["", "", "", "", "", ""]);
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  };

  const isiDigitMulai = (teks, index) => {
    const digits = teks.replace(/\D/g, "").slice(0, 6 - index);
    if (!digits) return;
    const updated = [...otpDigits];
    digits.split("").forEach((d, i) => {
      updated[index + i] = d;
    });
    setOtpDigits(updated);
    const fokusIndex = Math.min(index + digits.length, 5);
    inputRefs.current[fokusIndex]?.focus();
  };

  const handleOtpChange = (val, index) => {
    const bersih = val.replace(/\D/g, "");
    if (bersih.length > 1) {
      isiDigitMulai(bersih, index);
      return;
    }
    const digit = bersih.slice(-1);
    const updated = [...otpDigits];
    updated[index] = digit;
    setOtpDigits(updated);

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e, index) => {
    e.preventDefault();
    isiDigitMulai(e.clipboardData.getData("text"), index);
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleKirim = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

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
      const res = await api.post("/auth/forgot-password", { identifier: kunci });
      if (!res.data?.otp_expiry) {
        setError("Email atau nomor WhatsApp tidak terdaftar.");
        return;
      }
      setTujuan(kunci);
      aturExpiraAt(res.data?.otp_expiry);
      resetOtp();
      setLangkah(LANGKAH.OTP);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim kode verifikasi."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifikasiOtp = (e) => {
    e.preventDefault();
    setError("");
    const kode = otpDigits.join("");
    if (kode.length !== 6) {
      setError("Masukkan 6 digit kode verifikasi dengan lengkap.");
      return;
    }
    setOtpFinal(kode);
    setLangkah(LANGKAH.SANDI);
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    setError("");

    if (!otpFinal) {
      setError("Kode verifikasi tidak ditemukan. Silakan masukkan ulang kode.");
      setLangkah(LANGKAH.OTP);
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

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (loading) return;
    setLoading(true);
    try {
      await api.post("/auth/reset-password", {
        identifier: tujuan,
        otp: otpFinal,
        password: sandiBaru,
      });
      setOtpDigits(["", "", "", "", "", ""]);
      setOtpFinal("");
      setSandiBaru("");
      setKonfirmasi("");
      setLangkah(LANGKAH.SELESAI);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memperbarui kata sandi."));
    } finally {
      setLoading(false);
      setKonfirmasiSimpan(false);
    }
  };

  const kirimUlang = async () => {
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const res = await api.post("/auth/forgot-password", {
        identifier: tujuan || identifier,
      });
      aturExpiraAt(res.data?.otp_expiry);
      resetOtp();
      setSuccessMsg("Kode verifikasi baru telah dikirim ulang.");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim ulang kode."));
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
              <div className="flex items-start gap-3">
                <TombolBackIkon
                  label="Kembali ke halaman login"
                  onClick={() => navigate("/login")}
                />
                <div>
                  <h1 className="text-[#0F172B] text-2xl sm:text-[32px] font-bold leading-tight sm:leading-10">
                    Lupa Kata Sandi?
                  </h1>
                  <p className="mt-2 text-[#45556C] text-sm sm:text-base leading-6">
                    Masukkan email atau nomor WhatsApp yang terdaftar. Kami
                    akan mengirim kode verifikasi 6 digit untuk membuat kata
                    sandi baru.
                  </p>
                </div>
              </div>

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

                <button type="submit" disabled={loading} className={KELAS_TOMBOL}>
                  {loading ? "Mengirim..." : "Kirim Kode Verifikasi"}
                </button>
              </form>
            </>
          )}

          {/* ---------------- Langkah 2: masukkan kode OTP ---------------- */}
          {langkah === LANGKAH.OTP && (
            <form onSubmit={handleVerifikasiOtp} className="space-y-6">
              <div className="flex items-start gap-3">
                <TombolBackIkon
                  label="Kembali ke input email atau nomor WhatsApp"
                  onClick={() => {
                    setLangkah(LANGKAH.EMAIL);
                    setError("");
                    setSuccessMsg("");
                    resetOtp();
                  }}
                />
                <div>
                  <h1 className="text-[#0F172B] text-2xl font-bold leading-tight">
                    Masukkan Kode Verifikasi
                  </h1>
                  <p className="mt-2 text-[#45556C] text-sm leading-6">
                    Kode 6 digit telah dikirim via {kanalLabel}
                    {tujuan ? (
                      <>
                        {" "}
                        ke{" "}
                        <span className="font-semibold break-words text-[#0F172B]">
                          {tujuan}
                        </span>
                      </>
                    ) : null}
                    .
                  </p>
                </div>
              </div>

              {successMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700"
                >
                  {successMsg}
                </div>
              )}

              <PesanError pesan={error} />

              {/* 6 Input terpisah per digit */}
              <div className="flex justify-between gap-2">
                {otpDigits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => (inputRefs.current[index] = el)}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(e.target.value, index)}
                    onPaste={(e) => handleOtpPaste(e, index)}
                    onKeyDown={(e) => handleOtpKeyDown(e, index)}
                    className="w-12 h-14 text-center text-2xl font-bold rounded-lg border border-slate-200 bg-white text-[#0F172B] outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15 transition"
                  />
                ))}
              </div>

              {/* Countdown hitung mundur */}
              {Number.isFinite(expiraAt) && waktuTersisa <= 0 && (
                <div className="text-center pt-2 text-sm text-[#62748E]">
                  Kode sudah kedaluwarsa. Anda dapat meminta ulang kode.
                </div>
              )}

              {Number.isFinite(expiraAt) && (
                <div className="flex items-center justify-center gap-2 pt-2 text-center text-sm text-[#62748E]">
                  <span>Tidak menerima kode?</span>
                  {waktuTersisa > 240 ? (
                    <span>tunggu {waktuTersisa - 240} detik</span>
                  ) : (
                    <button
                      type="button"
                      onClick={kirimUlang}
                      disabled={loading}
                      className="text-sm font-semibold text-[#1E3A5F] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Kirim Ulang
                    </button>
                  )}
                </div>
              )}

              <button type="submit" disabled={loading} className={KELAS_TOMBOL}>
                Verifikasi
              </button>
            </form>
          )}

          {/* ---------------- Langkah 3: buat kata sandi baru ---------------- */}
          {langkah === LANGKAH.SANDI && (
            <>
              <div className="flex items-start gap-3">
                <TombolBackIkon
                  label="Kembali ke kode verifikasi"
                  onClick={() => {
                    setLangkah(LANGKAH.OTP);
                    setError("");
                  }}
                />
                <div>
                  <h1 className="text-[#0F172B] text-2xl sm:text-[32px] font-bold leading-tight sm:leading-10">
                    Buat Kata Sandi Baru
                  </h1>
                  <p className="mt-2 text-[#45556C] text-sm sm:text-base leading-6">
                    {tujuan ? `Untuk akun ${tujuan}. ` : ""}
                    Gunakan kata sandi yang kuat dan belum pernah dipakai.
                  </p>
                </div>
              </div>

              <form onSubmit={mintaSimpan} className="mt-6 space-y-5">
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

                <button type="submit" disabled={loading} className={KELAS_TOMBOL}>
                  {loading ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
                </button>
              </form>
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
                className={`${KELAS_TOMBOL} mt-8`}
              >
                Masuk
              </button>
            </>
          )}
        </div>
      </main>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !loading && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={loading}
        isi="Simpan kata sandi baru ini? Kata sandi lama tidak lagi berlaku setelah disimpan."
      />

      <PublicAuthFooter className="relative z-10" />
    </div>
  );
}
