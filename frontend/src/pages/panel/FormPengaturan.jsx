import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Dropdown from "../../components/ui/Dropdown";
import {
  IconCheckCircle,
  IconChevronLeft,
  IconUpload,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { resetLogoCache, resetPengaturanCache } from "../../lib/logo";
import { pengaturanSistem as BAWAAN } from "./dashboardData";

const FORMAT_NASKAH = ["PDF", "DOC", "DOCX"];
const FORMAT_BUKTI = ["JPG", "PNG", "JPEG"];

const BANK = ["Bank BRI", "Bank BCA", "Bank BNI", "Bank Mandiri"];

// Kunci per bagian mengikuti KUNCI_PENGATURAN di backend. Simpan hanya
// mengirim kunci bagiannya; kunci lain dipertahankan backend dari DB.
const SEKSI_META = {
  profil: {
    judul: "Profil Perusahaan",
    subtitle: "Identitas penerbit yang tampil di halaman publik.",
    kunci: ["namaCV", "email", "wa1", "wa2", "alamat"],
  },
  rekening: {
    judul: "Rekening Pembayaran",
    subtitle: "Tujuan transfer yang ditampilkan ke penulis.",
    kunci: ["bank", "rekening", "atasNama"],
  },
  unggahan: {
    judul: "Unggahan Berkas",
    subtitle: "Batas ukuran dan format berkas yang diterima.",
    kunci: ["maxNaskah", "maxBukti", "formatNaskah", "formatBukti"],
  },
  keamanan: {
    judul: "Keamanan",
    subtitle: "Pengaturan keamanan akun pengguna.",
    kunci: ["tokenReset"],
  },
};

/** Hanya ambil kunci yang dikenal form agar draft tetap bersih. */
const rapikan = (nilai = {}) => ({
  namaCV: nilai.namaCV ?? BAWAAN.namaCV,
  logo: nilai.logo ?? BAWAAN.logo,
  email: nilai.email ?? BAWAAN.email,
  wa1: nilai.wa1 ?? BAWAAN.wa1,
  wa2: nilai.wa2 ?? BAWAAN.wa2,
  alamat: nilai.alamat ?? BAWAAN.alamat,
  bank: nilai.bank ?? BAWAAN.bank,
  rekening: nilai.rekening ?? BAWAAN.rekening,
  atasNama: nilai.atasNama ?? BAWAAN.atasNama,
  maxNaskah: Number(nilai.maxNaskah ?? BAWAAN.maxNaskah),
  maxBukti: Number(nilai.maxBukti ?? BAWAAN.maxBukti),
  formatNaskah: Array.isArray(nilai.formatNaskah)
    ? nilai.formatNaskah
    : BAWAAN.formatNaskah,
  formatBukti: Array.isArray(nilai.formatBukti) ? nilai.formatBukti : BAWAAN.formatBukti,
  tokenReset: Number(nilai.tokenReset ?? BAWAAN.tokenReset),
});

const sebagian = (obj, kunci) => Object.fromEntries(kunci.map((k) => [k, obj[k]]));

const FormPengaturan = ({ seksi }) => {
  const navigate = useNavigate();
  const meta = SEKSI_META[seksi];

  const [form, setForm] = useState(rapikan());
  const [draft, setDraft] = useState(rapikan());
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  const [logoUrl, setLogoUrl] = useState(null);
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);
  const [mengunggah, setMengunggah] = useState(false);
  const [diperbarui, setDiperbarui] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pengaturan");
      const bersih = rapikan(res.data.pengaturan ?? {});
      setForm(bersih);
      setDraft(bersih);
      setDiperbarui(res.data.updated_at ?? null);

      const logo = res.data.pengaturan?.logo_file;
      setLogoUrl(logo ? `/api/pengaturan/logo?v=${Date.now()}` : null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat pengaturan sistem."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(
    () => () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    },
    [logoPreview]
  );

  const kotor = useMemo(
    () =>
      JSON.stringify(sebagian(form, meta.kunci)) !==
      JSON.stringify(sebagian(draft, meta.kunci)),
    [form, draft, meta.kunci]
  );

  const ubah = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setPesan("");
    setError("");
  };

  const pilihLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(URL.createObjectURL(file));
    setLogoFile(file);
    setPesan("");
    setError("");
  };

  const unggahLogo = async () => {
    if (!logoFile || mengunggah) return;

    setMengunggah(true);
    setError("");
    try {
      const data = new FormData();
      data.append("logo", logoFile);

      const res = await api.post("/admin/pengaturan/logo", data);
      const bersih = rapikan(res.data.pengaturan ?? {});
      setForm(bersih);
      setDraft(bersih);
      setLogoUrl(`/api/pengaturan/logo?v=${Date.now()}`);
      resetLogoCache();
      resetPengaturanCache();
      setLogoFile(null);
      setPesan("Logo perusahaan berhasil diperbarui.");
      if (logoPreview) URL.revokeObjectURL(logoPreview);
      setLogoPreview(null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengunggah logo."));
    } finally {
      setMengunggah(false);
    }
  };

  const toggleFormat = (key, nilai) => {
    setDraft((prev) => {
      const ada = prev[key].includes(nilai);
      // Minimal satu format harus tetap terpilih.
      if (ada && prev[key].length === 1) return prev;
      return {
        ...prev,
        [key]: ada ? prev[key].filter((v) => v !== nilai) : [...prev[key], nilai],
      };
    });
    setPesan("");
    setError("");
  };

  const mintaSimpan = () => {
    if (menyimpan) return;

    if (seksi === "profil") {
      if (!draft.namaCV.trim()) return setError("Nama CV wajib diisi.");
      if (!draft.email.trim()) return setError("Email resmi wajib diisi.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim()))
        return setError("Email resmi tidak valid.");
    }

    if (seksi === "rekening") {
      if (!draft.rekening.trim()) return setError("Nomor rekening wajib diisi.");
    }

    if (seksi === "unggahan") {
      if (!draft.maxNaskah || draft.maxNaskah < 1 || draft.maxNaskah > 100)
        return setError("Maks. ukuran naskah harus antara 1 dan 100 MB.");
      if (!draft.maxBukti || draft.maxBukti < 1 || draft.maxBukti > 50)
        return setError("Maks. ukuran bukti transfer harus antara 1 dan 50 MB.");
      if (draft.formatNaskah.length === 0)
        return setError("Format naskah minimal satu pilihan.");
      if (draft.formatBukti.length === 0)
        return setError("Format bukti transfer minimal satu pilihan.");
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    setMenyimpan(true);
    setError("");
    try {
      const payload = Object.fromEntries(
        meta.kunci.map((k) => [k, k === "tokenReset" ? Number(draft[k]) : draft[k]])
      );
      await api.patch("/admin/pengaturan", payload);
      resetLogoCache();
      resetPengaturanCache();
      navigate("/panel/pengaturan", {
        state: { pesan: `${meta.judul} berhasil disimpan.` },
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan pengaturan."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const batal = () => {
    setDraft(form);
    setLogoFile(null);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
    setPesan("");
    setError("");
  };

  const logoTampil = logoPreview ?? logoUrl;

  // Nilai bank dari database selalu menjadi opsi, walau di luar daftar umum.
  const opsiBank = [...BANK];
  if (draft.bank && !opsiBank.includes(draft.bank)) opsiBank.unshift(draft.bank);

  return (
    <div className="space-y-6">
      <PageHeader
        title={meta.judul}
        subtitle={meta.subtitle}
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/pengaturan")}
            className="btn-ghost"
            disabled={menyimpan}
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {memuat && (
        <Card>
          <p className="px-5 py-10 text-center text-sm text-muted-light">
            Memuat pengaturan sistem…
          </p>
        </Card>
      )}

      {!memuat && seksi === "profil" && (
        <Card>
          <div className="space-y-4 px-5 py-5">
            <div>
              <label htmlFor="set-nama-cv" className="label">
                Nama CV
              </label>
              <input
                id="set-nama-cv"
                className="input"
                value={draft.namaCV}
                onChange={(e) => ubah("namaCV", e.target.value)}
              />
            </div>

            <div>
              <p className="label">Logo Perusahaan</p>
              <div className="flex flex-col gap-3 rounded-lg border border-line bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
                  {logoTampil ? (
                    <img
                      src={logoTampil}
                      alt="Logo perusahaan"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <IconUpload className="h-6 w-6 text-slate-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {logoFile?.name ?? draft.logo}
                  </p>
                  <p className="text-xs text-muted-light">PNG atau JPG. Maks. 2 MB.</p>
                </div>
                <div className="flex gap-2">
                  <label htmlFor="set-logo" className="btn-outline btn-sm cursor-pointer">
                    Pilih Logo
                  </label>
                  <input
                    id="set-logo"
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={pilihLogo}
                    className="sr-only"
                  />
                  {logoFile && (
                    <button
                      type="button"
                      onClick={unggahLogo}
                      disabled={mengunggah}
                      className="btn-primary btn-sm"
                    >
                      {mengunggah ? "Mengunggah…" : "Unggah"}
                    </button>
                  )}
                </div>
              </div>
              <p className="field-hint">
                Logo diunggah terpisah dari formulir di bawah dan langsung tersimpan.
              </p>
            </div>

            <div>
              <label htmlFor="set-email" className="label">
                Email Resmi
              </label>
              <input
                id="set-email"
                type="email"
                className="input"
                value={draft.email}
                onChange={(e) => ubah("email", e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-wa1" className="label">
                  WhatsApp 1
                </label>
                <input
                  id="set-wa1"
                  className="input"
                  value={draft.wa1}
                  onChange={(e) => ubah("wa1", e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="set-wa2" className="label">
                  WhatsApp 2
                </label>
                <input
                  id="set-wa2"
                  className="input"
                  value={draft.wa2}
                  onChange={(e) => ubah("wa2", e.target.value)}
                />
              </div>
            </div>

            <div>
              <label htmlFor="set-alamat" className="label">
                Alamat
              </label>
              <textarea
                id="set-alamat"
                rows={3}
                className="input min-h-[90px] resize-y py-3"
                value={draft.alamat}
                onChange={(e) => ubah("alamat", e.target.value)}
              />
            </div>
          </div>
        </Card>
      )}

      {!memuat && seksi === "rekening" && (
        <Card>
          <div className="space-y-4 px-5 py-5">
            <Dropdown
              id="set-bank"
              label="Bank"
              ariaLabel="Bank"
              value={draft.bank}
              onChange={(v) => ubah("bank", v)}
              options={opsiBank.map((b) => ({ value: b, label: b }))}
            />
            <div>
              <label htmlFor="set-rekening" className="label">
                Nomor Rekening
              </label>
              <input
                id="set-rekening"
                className="input font-mono"
                value={draft.rekening}
                onChange={(e) => ubah("rekening", e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="set-atas-nama" className="label">
                Atas Nama
              </label>
              <input
                id="set-atas-nama"
                className="input"
                value={draft.atasNama}
                onChange={(e) => ubah("atasNama", e.target.value)}
              />
            </div>
            <p className="field-hint">
              Konfirmasi pembayaran dilakukan manual oleh admin setelah bukti transfer
              diperiksa.
            </p>
          </div>
        </Card>
      )}

      {!memuat && seksi === "unggahan" && (
        <Card>
          <div className="space-y-4 px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-max-naskah" className="label">
                  Maks. Ukuran Naskah (MB)
                </label>
                <input
                  id="set-max-naskah"
                  type="number"
                  min="1"
                  max="100"
                  className="input"
                  value={draft.maxNaskah}
                  onChange={(e) => ubah("maxNaskah", Number(e.target.value))}
                />
              </div>
              <div>
                <label htmlFor="set-max-bukti" className="label">
                  Maks. Ukuran Bukti (MB)
                </label>
                <input
                  id="set-max-bukti"
                  type="number"
                  min="1"
                  max="50"
                  className="input"
                  value={draft.maxBukti}
                  onChange={(e) => ubah("maxBukti", Number(e.target.value))}
                />
              </div>
            </div>

            <div>
              <p className="label">Format Naskah</p>
              <div className="flex flex-wrap gap-2">
                {FORMAT_NASKAH.map((f) => {
                  const aktif = draft.formatNaskah.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => toggleFormat("formatNaskah", f)}
                      aria-pressed={aktif}
                      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                        aktif
                          ? "border-navy-700 bg-navy-700 text-white"
                          : "border-line bg-white text-muted hover:border-slate-300"
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <p className="label">Format Bukti Transfer</p>
              <div className="flex flex-wrap gap-2">
                {FORMAT_BUKTI.map((f) => {
                  const aktif = draft.formatBukti.includes(f);
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => toggleFormat("formatBukti", f)}
                      aria-pressed={aktif}
                      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                        aktif
                          ? "border-navy-700 bg-navy-700 text-white"
                          : "border-line bg-white text-muted hover:border-slate-300"
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {!memuat && seksi === "keamanan" && (
        <Card>
          <div className="space-y-3 px-5 py-5">
            <Dropdown
              id="set-token"
              label="Masa Berlaku Token Reset Password"
              ariaLabel="Masa Berlaku Token Reset Password"
              value={String(draft.tokenReset)}
              onChange={(v) => ubah("tokenReset", Number(v))}
              options={[
                { value: "15", label: "15 menit" },
                { value: "30", label: "30 menit" },
                { value: "60", label: "60 menit" },
              ]}
            />
            <p className="field-hint">
              Token yang lebih singkat lebih aman, tetapi memberi waktu lebih sedikit
              bagi pengguna untuk membuka email.
            </p>
          </div>
        </Card>
      )}

      {!memuat && (
        <Card>
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-light">
              {kotor ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan."}
              {diperbarui && (
                <span className="ml-1 text-xs">
                  (terakhir diperbarui{" "}
                  {new Date(diperbarui).toLocaleString("id-ID", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  )
                </span>
              )}
            </p>
            <div className="flex gap-2">
              <button type="button" onClick={batal} disabled={!kotor} className="btn-ghost">
                Batalkan
              </button>
              <button
                type="button"
                onClick={mintaSimpan}
                disabled={!kotor || menyimpan}
                className="btn-primary"
              >
                <IconCheckCircle className="h-4 w-4" />
                {menyimpan ? "Menyimpan…" : "Simpan Pengaturan"}
              </button>
            </div>
          </div>
        </Card>
      )}

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
        labelTombol="Simpan Pengaturan"
      />
    </div>
  );
};

export default FormPengaturan;
