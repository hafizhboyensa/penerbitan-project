import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { PublicAuthNavbar } from "../../components/layout/PublicNavbar";
import { PublicAuthFooter } from "../../components/layout/PublicFooter";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";
import { getHomePath } from "../../utils/roles";

export default function VerifikasiPage() {
  const [searchParams] = useSearchParams();
  const emailParam = searchParams.get("email");
  const [email, setEmail] = useState(emailParam || sessionStorage.getItem("reg_email") || "");
  const [phone] = useState(() => sessionStorage.getItem("reg_phone") || "");

  const [step, setStep] = useState(() => {
    const savedExpiry = Number(sessionStorage.getItem("reg_expiraAt"));
    return sessionStorage.getItem("reg_step") === "otp" &&
      Number.isFinite(savedExpiry) &&
      savedExpiry > 0
      ? "otp"
      : "kanal";
  }); // "kanal" atau "otp"
  const [kanal, setKanal] = useState(() =>
    sessionStorage.getItem("reg_kanal") === "whatsapp" ? "whatsapp" : "email"
  );
  
  // 6 digit OTP terpisah
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const inputRefs = useRef([]);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [expiraAt, setExpiraAt] = useState(() => {
    const ts = Number(sessionStorage.getItem("reg_expiraAt"));
    return Number.isFinite(ts) && ts > 0 ? ts : null;
  }); // timestamp ms kode sudah kadaluwarsa
  const [masaNow, setMasaNow] = useState(0); // tick counter tiap detik

  const { verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();

  // Efek: tick hitung mundur tiap detik
  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
      sessionStorage.setItem("reg_email", emailParam);
    }
  }, [emailParam]);

  useEffect(() => {
    sessionStorage.setItem("reg_step", step);
    sessionStorage.setItem("reg_kanal", kanal);
  }, [step, kanal]);

  useEffect(() => {
    const tick = () => setMasaNow(Date.now());
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiraAt]);

  // Menghitung waktu tersisa
  const waktuTersisa =
    expiraAt !== null && Number.isFinite(expiraAt)
      ? Math.ceil((expiraAt - (masaNow || Date.now())) / 1000)
      : null;

  const resetOtp = () => {
    setOtpDigits(["", "", "", "", "", ""]);
    setTimeout(() => inputRefs.current[0]?.focus(), 50);
  };

  const aturExpiraAt = (nilai) => {
    const ts = Date.parse(nilai ?? "");
    const v = Number.isFinite(ts) ? ts : null;
    setExpiraAt(v);
    if (v) {
      sessionStorage.setItem("reg_expiraAt", String(v));
    } else {
      sessionStorage.removeItem("reg_expiraAt");
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    if (!email) {
      setError("Email tidak ditemukan. Silakan daftar ulang.");
      return;
    }

    setLoading(true);
    try {
      const resData = await api.post("/auth/resend-otp", {
        email: email.trim(),
        kanal_verifikasi: kanal,
      });
      resetOtp();
      setSuccessMsg(
        `Kode verifikasi berhasil dikirim via ${kanal === "email" ? "Email" : "WhatsApp"}`
      );
      aturExpiraAt(resData.data?.otp_expiry);
      setStep("otp");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim kode verifikasi."));
    } finally {
      setLoading(false);
    }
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

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    const finalOtp = otpDigits.join("");
    if (finalOtp.length !== 6) {
      setError("Masukkan 6 digit kode verifikasi dengan lengkap.");
      return;
    }

    setLoading(true);
    try {
      const user = await verifyOtp(email.trim(), finalOtp);
      sessionStorage.removeItem("reg_email");
      sessionStorage.removeItem("reg_phone");
      sessionStorage.removeItem("reg_step");
      sessionStorage.removeItem("reg_kanal");
      sessionStorage.removeItem("reg_expiraAt");
      navigate(getHomePath(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Kode verifikasi salah atau sudah kedaluwarsa."));
      resetOtp();
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const data = await resendOtp(email.trim(), kanal);
      resetOtp();
      setSuccessMsg("Kode verifikasi baru telah dikirim ulang.");
      aturExpiraAt(data?.otp_expiry);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim ulang kode."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#1E3A5F] flex flex-col relative font-inter">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="rounded-full bg-[#FE9A00]/15 w-96 h-96 absolute -right-16 -top-24" />
        <div className="rounded-full bg-[#3B6998]/30 w-[448px] h-[448px] absolute -left-24 -bottom-24" />
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: "linear-gradient(to bottom, transparent 27px, #ffffff 27px)",
            backgroundSize: "100% 28px",
          }}
        />
      </div>

      <PublicAuthNavbar />

      <main className="relative z-10 flex-1 flex justify-center items-center px-4 sm:px-6 py-8">
        <div className="w-full max-w-[512px] p-6 sm:p-10 rounded-2xl bg-white shadow-[0_12px_40px_-8px_rgba(15,23,42,0.22)]">

          {step === "kanal" && (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <h1 className="text-[#0F172B] text-2xl font-bold leading-tight">
                  Pilih Metode Verifikasi
                </h1>
                <p className="mt-2 text-[#45556C] text-sm leading-6">
                  Akun untuk <span className="font-semibold text-[#0F172B]">
                    {email || "Anda"}
                  </span> belum diverifikasi. Pilih di mana Anda ingin menerima kode verifikasi 6 digit.
                </p>
              </div>

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="space-y-3">
                <label className={`flex items-center p-4 rounded-xl border cursor-pointer transition ${kanal === "email" ? "border-[#1E3A5F] bg-blue-50/50" : "border-slate-200"}`}>
                  <input
                    type="radio"
                    name="kanal"
                    value="email"
                    checked={kanal === "email"}
                    onChange={() => setKanal("email")}
                    className="w-4 h-4 text-[#1E3A5F]"
                  />
                  <div className="ml-3">
                    <p className="text-sm font-semibold text-[#0F172B]">Kirim ke Email</p>
                    <p className="text-xs text-[#62748E]">{email}</p>
                  </div>
                </label>

                <label className={`flex items-center p-4 rounded-xl border cursor-pointer transition ${kanal === "whatsapp" ? "border-[#1E3A5F] bg-blue-50/50" : "border-slate-200"}`}>
                  <input
                    type="radio"
                    name="kanal"
                    value="whatsapp"
                    checked={kanal === "whatsapp"}
                    onChange={() => setKanal("whatsapp")}
                    className="w-4 h-4 text-[#1E3A5F]"
                  />
                  <div className="ml-3">
                    <p className="text-sm font-semibold text-[#0F172B]">Kirim ke Nomor WhatsApp</p>
                    <p className="text-xs text-[#62748E]">{phone || "Nomor terdaftar"}</p>
                  </div>
                </label>
              </div>

              <div className="flex gap-3 pt-2">
                <Link
                  to="/register"
                  className="w-1/3 h-12 px-4 rounded-lg border border-slate-200 text-[#1E3A5F] font-semibold flex items-center justify-center hover:bg-slate-50 transition"
                >
                  Daftar Ulang
                </Link>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-2/3 h-12 px-6 rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] text-white font-semibold disabled:opacity-60 transition cursor-pointer"
                >
                  {loading ? "Mengirim..." : "Kirim Kode OTP"}
                </button>
              </div>
            </form>
          )}

          {step === "otp" && (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  aria-label="Kembali ke pemilihan metode"
                  title="Kembali ke pemilihan metode"
                  onClick={() => {
                    setStep("kanal");
                    setError("");
                    setSuccessMsg("");
                    resetOtp();
                  }}
                  className="mt-0.5 w-10 h-10 shrink-0 flex items-center justify-center rounded-full border border-slate-200 hover:bg-slate-50 transition cursor-pointer"
                >
                  <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" aria-hidden="true">
                    <path d="M12.5 3.75L6.25 10l6.25 6.25" stroke="#1E3A5F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <div>
                  <h1 className="text-[#0F172B] text-2xl font-bold leading-tight">
                    Masukkan Kode Verifikasi
                  </h1>
                  <p className="mt-2 text-[#45556C] text-sm leading-6">
                    Kode 6 digit telah dikirim via {kanal === "email" ? "Email" : "WhatsApp"}.
                  </p>
                </div>
              </div>

              {successMsg && (
                <div role="alert" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                  {successMsg}
                </div>
              )}

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
                  {error}
                </div>
              )}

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
                      onClick={handleResend}
                      disabled={loading}
                      className="text-sm font-semibold text-[#1E3A5F] hover:underline cursor-pointer disabled:opacity-50"
                    >
                      Kirim Ulang
                    </button>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="cursor-pointer w-full h-12 px-6 flex justify-center items-center rounded-lg bg-[#1E3A5F] hover:bg-[#172E4B] text-white text-base font-semibold disabled:opacity-60 transition"
              >
                {loading ? "Memverifikasi..." : "Verifikasi"}
              </button>

            </form>
          )}

          <div className="pt-6 text-center">
            <span className="text-[#1E3A5F] text-sm">Sudah punya akun? </span>
            <Link to="/login" className="text-[#1E3A5F] hover:underline text-sm font-semibold">
              Masuk di sini
            </Link>
          </div>
        </div>
      </main>

      <PublicAuthFooter className="relative z-10" />
    </div>
  );
}
