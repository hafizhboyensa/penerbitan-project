import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import { IconAlert, IconCheckCircle, IconChevronLeft } from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";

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
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  // Email & nomor WhatsApp terkunci sampai terverifikasi.
  // Manual: verifikasi kata sandi. Google: email terkunci permanen,
  // nomor WhatsApp via OTP email.
  const akunGoogle = Boolean(user?.akun_google);
  const [terbuka, setTerbuka] = useState({ email: false, kontak: false });
  const [tokenKontak, setTokenKontak] = useState("");
  const [modalTarget, setModalTarget] = useState(null); // "email" | "kontak"
  const [sandiModal, setSandiModal] = useState("");
  const [errorModal, setErrorModal] = useState("");
  const [memverifikasi, setMemverifikasi] = useState(false);
  const emailRef = useRef(null);
  const kontakRef = useRef(null);

  // OTP email khusus ganti nomor WhatsApp akun Google
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpTerkirim, setOtpTerkirim] = useState(false);
  const [cooldownOtp, setCooldownOtp] = useState(0);
  const [mengirimOtp, setMengirimOtp] = useState(false);
  const [memverifikasiOtp, setMemverifikasiOtp] = useState(false);
  const otpInputRefs = useRef([]);

  const emailBisaEdit = !akunGoogle && terbuka.email;
  const kontakBisaEdit = terbuka.kontak;
  const modalOtp = modalTarget === "kontak" && akunGoogle;
  const otpLengkap = otpDigits.every(Boolean);

  useEffect(() => {
    if (cooldownOtp <= 0) return;
    const t = setTimeout(() => setCooldownOtp((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownOtp]);

  const resetStateModal = () => {
    setSandiModal("");
    setErrorModal("");
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpTerkirim(false);
    setCooldownOtp(0);
  };

  const bukaModal = (target) => {
    resetStateModal();
    setModalTarget(target);
  };

  const tutupModal = () => {
    if (memverifikasi || mengirimOtp || memverifikasiOtp) return;
    setModalTarget(null);
    resetStateModal();
  };

  const isiDigitMulai = (teksDigit, index) => {
    const digits = teksDigit.replace(/\D/g, "").slice(0, 6 - index);
    if (!digits) return;
    const updated = [...otpDigits];
    digits.split("").forEach((d, i) => {
      updated[index + i] = d;
    });
    setOtpDigits(updated);
    const fokusIndex = Math.min(index + digits.length, 5);
    otpInputRefs.current[fokusIndex]?.focus();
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
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e, index) => {
    e.preventDefault();
    isiDigitMulai(e.clipboardData.getData("text"), index);
  };

  const handleOtpKeyDown = (e, index) => {
    if (e.key === "Enter") {
      e.preventDefault();
      verifikasiOtpKontak();
      return;
    }
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const kirimOtpKontak = async () => {
    if (mengirimOtp || cooldownOtp > 0) return;
    setMengirimOtp(true);
    setErrorModal("");
    try {
      const res = await api.post("/auth/kirim-otp-kontak");
      const expiryMs = Date.parse(res.data?.otp_expiry ?? "");
      const sisa = Number.isFinite(expiryMs)
        ? Math.ceil((expiryMs - 240000 - Date.now()) / 1000)
        : 60;
      setCooldownOtp(Math.min(60, Math.max(0, sisa || 60)));
      setOtpTerkirim(true);
      setTimeout(() => otpInputRefs.current[0]?.focus(), 50);
    } catch (err) {
      setErrorModal(getErrorMessage(err, "Gagal mengirim kode verifikasi."));
    } finally {
      setMengirimOtp(false);
    }
  };

  const verifikasiOtpKontak = async () => {
    const kode = otpDigits.join("");
    if (kode.length < 6 || memverifikasiOtp) return;
    setMemverifikasiOtp(true);
    setErrorModal("");
    try {
      const res = await api.post("/auth/verifikasi-otp-kontak", { otp: kode });
      if (res.data?.token) setTokenKontak(res.data.token);
      setTerbuka((prev) => ({ ...prev, kontak: true }));
      setModalTarget(null);
      resetStateModal();
      setTimeout(() => kontakRef.current?.focus(), 0);
    } catch (err) {
      setErrorModal(getErrorMessage(err, "Kode verifikasi salah."));
    } finally {
      setMemverifikasiOtp(false);
    }
  };

  const verifikasiSandi = async () => {
    if (!sandiModal || memverifikasi || !modalTarget) return;
    setMemverifikasi(true);
    setErrorModal("");
    try {
      const res = await api.post("/auth/verifikasi-sandi", { password: sandiModal });
      if (res.data?.token) setTokenKontak(res.data.token);
      setTerbuka((prev) => ({ ...prev, [modalTarget]: true }));
      const target = modalTarget;
      setModalTarget(null);
      setSandiModal("");
      setTimeout(() => {
        (target === "email" ? emailRef : kontakRef).current?.focus();
      }, 0);
    } catch (err) {
      setErrorModal(getErrorMessage(err, "Kata sandi salah."));
    } finally {
      setMemverifikasi(false);
    }
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    setPesan({ jenis: "", teks: "" });

    if (!form.nama.trim() || !form.email.trim() || !form.kontak.trim()) {
      setPesan({ jenis: "error", teks: "Nama lengkap, email, dan nomor WhatsApp wajib diisi." });
      return;
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;
    setMenyimpan(true);
    try {
      await updateProfile({
        nama_lengkap: form.nama.trim(),
        email: form.email.trim(),
        no_kontak: form.kontak.trim(),
        institusi: form.institusi.trim(),
        ...(tokenKontak ? { token_kontak: tokenKontak } : {}),
      });
      navigate("/penulis/profil");
    } catch (err) {
      setPesan({ jenis: "error", teks: getErrorMessage(err, "Gagal menyimpan perubahan.") });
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
        <PageHeader title="Ubah Profil" />
      </div>

      <Card>
        <form onSubmit={mintaSimpan} className="space-y-5 px-5 py-6 sm:px-6">
          <div className="space-y-5">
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
              <div className="relative">
                <input
                  ref={emailRef}
                  id="email"
                  type="email"
                  className={`input disabled:bg-slate-50 disabled:text-muted ${
                    !akunGoogle ? "pr-24" : ""
                  }`}
                  value={form.email}
                  disabled={!emailBisaEdit}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="alamat@email.com"
                />
                {!akunGoogle && !terbuka.email && (
                  <button
                    type="button"
                    onClick={() => bukaModal("email")}
                    className="btn-outline btn-sm absolute right-2 top-1/2 -translate-y-1/2"
                  >
                    Ganti
                  </button>
                )}
              </div>
              {akunGoogle && (
                <p className="field-hint">
                  Email terhubung ke akun Google sehingga tidak bisa diganti.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="kontak" className="label text-sm font-semibold text-ink">
                Nomor WhatsApp
              </label>
              <div className="relative">
                <input
                  ref={kontakRef}
                  id="kontak"
                  className="input disabled:bg-slate-50 disabled:text-muted pr-24"
                  value={form.kontak}
                  disabled={!kontakBisaEdit}
                  onChange={(e) => setForm({ ...form, kontak: e.target.value })}
                  placeholder="Contoh: 081234567890"
                />
                {!terbuka.kontak && (
                  <button
                    type="button"
                    onClick={() => bukaModal("kontak")}
                    className="btn-outline btn-sm absolute right-2 top-1/2 -translate-y-1/2"
                  >
                    Ganti
                  </button>
                )}
              </div>
              <p className="field-hint">
                Admin akan menghubungi nomor ini bila ada kendala dalam penerbitan
                naskah, jadi pastikan nomor WhatsApp selalu aktif.
              </p>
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

          <div className="flex justify-end pt-2">
            <button type="submit" className="btn-primary w-full sm:w-auto" disabled={menyimpan}>
              {menyimpan ? "Menyimpan…" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </Card>

      <Modal
        open={modalTarget !== null}
        onClose={tutupModal}
        title={modalOtp ? "Verifikasi Email" : "Konfirmasi Kata Sandi"}
        subtitle={
          modalOtp
            ? "Masukkan kode verifikasi yang dikirim ke email Anda untuk mengganti nomor WhatsApp."
            : modalTarget === "email"
              ? "Masukkan kata sandi Anda untuk mengganti email."
              : "Masukkan kata sandi Anda untuk mengganti nomor WhatsApp."
        }
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={tutupModal}
              className="btn-outline"
              disabled={memverifikasi || mengirimOtp || memverifikasiOtp}
            >
              Batal
            </button>
            {modalOtp && !otpTerkirim ? (
              <button
                type="button"
                onClick={kirimOtpKontak}
                className="btn-primary"
                disabled={mengirimOtp}
              >
                {mengirimOtp ? "Mengirim…" : "Kirim Kode"}
              </button>
            ) : modalOtp ? (
              <button
                type="button"
                onClick={verifikasiOtpKontak}
                className="btn-primary"
                disabled={memverifikasiOtp || !otpLengkap}
              >
                {memverifikasiOtp ? "Memverifikasi…" : "Verifikasi"}
              </button>
            ) : (
              <button
                type="button"
                onClick={verifikasiSandi}
                className="btn-primary"
                disabled={memverifikasi || !sandiModal}
              >
                {memverifikasi ? "Memverifikasi…" : "Verifikasi"}
              </button>
            )}
          </div>
        }
      >
        {modalOtp ? (
          <div className="space-y-4">
            {otpTerkirim ? (
              <>
                <p className="text-sm text-muted">
                  Kode dikirim ke{" "}
                  <span className="font-semibold text-ink">{form.email}</span>.
                  Masukkan 6 digit kode.
                </p>
                <div className="flex justify-between gap-2">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => (otpInputRefs.current[index] = el)}
                      type="text"
                      inputMode="numeric"
                      autoComplete={index === 0 ? "one-time-code" : "off"}
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handleOtpChange(e.target.value, index)}
                      onPaste={(e) => handleOtpPaste(e, index)}
                      onKeyDown={(e) => handleOtpKeyDown(e, index)}
                      className="h-12 w-11 rounded-lg border border-line bg-white px-0 text-center text-xl font-bold text-ink outline-none transition focus:border-navy-700 focus:ring-2 focus:ring-navy-700/15"
                    />
                  ))}
                </div>
                <div className="flex items-center justify-center gap-2 text-center text-sm text-muted">
                  <span>Tidak menerima kode?</span>
                  {cooldownOtp > 0 ? (
                    <span>tunggu {cooldownOtp} detik</span>
                  ) : (
                    <button
                      type="button"
                      onClick={kirimOtpKontak}
                      disabled={mengirimOtp}
                      className="font-semibold text-navy-700 hover:underline disabled:opacity-50"
                    >
                      Kirim Ulang
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">
                Kami akan mengirim kode verifikasi 6 digit ke email Anda. Kode
                berlaku 5 menit.
              </p>
            )}
            {errorModal && <p className="text-sm text-red-600">{errorModal}</p>}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="sandi-modal" className="label">
                Kata Sandi
              </label>
              <input
                id="sandi-modal"
                type="password"
                className="input"
                value={sandiModal}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi Anda"
                autoFocus
                onChange={(e) => setSandiModal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    verifikasiSandi();
                  }
                }}
              />
            </div>
            {errorModal && <p className="text-sm text-red-600">{errorModal}</p>}
          </div>
        )}
      </Modal>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
      />
    </div>
  );
};

export default UbahProfil;
