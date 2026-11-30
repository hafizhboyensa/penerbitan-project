import { useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { IconCheckCircle, IconShield, IconUpload, IconWallet } from "../../components/icons";
import { pengaturanSistem } from "./dashboardData";

const FORMAT_NASKAH = ["PDF", "DOC", "DOCX"];
const FORMAT_BUKTI = ["JPG", "PNG"];

const PengaturanSistem = () => {
  const [form, setForm] = useState(pengaturanSistem);
  const [draft, setDraft] = useState(pengaturanSistem);
  const [logoPreview, setLogoPreview] = useState(null);
  const [pesan, setPesan] = useState("");

  const kotor = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(draft),
    [form, draft]
  );

  const ubah = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setPesan("");
  };

  const pilihLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(URL.createObjectURL(file));
    ubah("logo", file.name);
  };

  const toggleFormat = (key, nilai) => {
    setDraft((prev) => {
      const ada = prev[key].includes(nilai);
      return {
        ...prev,
        [key]: ada ? prev[key].filter((v) => v !== nilai) : [...prev[key], nilai],
      };
    });
    setPesan("");
  };

  const simpan = () => {
    setForm(draft);
    setPesan("Pengaturan sistem disimpan (sesi ini).");
  };

  const batal = () => {
    setDraft(form);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
    setPesan("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem"
        subtitle="Konfigurasi profil penerbit, rekening pembayaran, unggahan berkas, dan keamanan akun."
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title">Profil Perusahaan</h2>
            <p className="card-subtitle">Identitas penerbit yang tampil di halaman publik.</p>
          </div>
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
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt="Pratinjau logo"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <IconUpload className="h-6 w-6 text-slate-400" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{draft.logo}</p>
                  <p className="text-xs text-muted-light">PNG, JPG, atau SVG. Maks. 2 MB.</p>
                </div>
                <label htmlFor="set-logo" className="btn-outline btn-sm cursor-pointer">
                  Ganti Logo
                </label>
                <input
                  id="set-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml"
                  onChange={pilihLogo}
                  className="sr-only"
                />
              </div>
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

        <div className="space-y-6">
          <Card>
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <IconWallet className="h-5 w-5 text-navy-600" />
              <div>
                <h2 className="card-title">Rekening Pembayaran</h2>
                <p className="card-subtitle">Tujuan transfer yang ditampilkan ke penulis.</p>
              </div>
            </div>
            <div className="space-y-4 px-5 py-5">
              <div>
                <label htmlFor="set-bank" className="label">
                  Bank
                </label>
                <select
                  id="set-bank"
                  className="input"
                  value={draft.bank}
                  onChange={(e) => ubah("bank", e.target.value)}
                >
                  <option>Bank BRI</option>
                  <option>Bank BCA</option>
                  <option>Bank BNI</option>
                  <option>Bank Mandiri</option>
                </select>
              </div>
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

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Unggahan Berkas</h2>
              <p className="card-subtitle">Batas ukuran dan format berkas yang diterima.</p>
            </div>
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

          <Card>
            <div className="flex items-center gap-2 border-b border-line px-5 py-4">
              <IconShield className="h-5 w-5 text-navy-600" />
              <div>
                <h2 className="card-title">Keamanan</h2>
                <p className="card-subtitle">Pengaturan keamanan akun pengguna.</p>
              </div>
            </div>
            <div className="space-y-3 px-5 py-5">
              <div>
                <label htmlFor="set-token" className="label">
                  Masa Berlaku Token Reset Password
                </label>
                <select
                  id="set-token"
                  className="input"
                  value={draft.tokenReset}
                  onChange={(e) => ubah("tokenReset", Number(e.target.value))}
                >
                  <option value={15}>15 menit</option>
                  <option value={30}>30 menit</option>
                  <option value={60}>60 menit</option>
                </select>
                <p className="field-hint">
                  Token yang lebih singkat lebih aman, tetapi memberi waktu lebih sedikit
                  bagi pengguna untuk membuka email.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-light">
            {kotor ? "Ada perubahan yang belum disimpan." : "Semua perubahan tersimpan."}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={batal} disabled={!kotor} className="btn-ghost">
              Batalkan
            </button>
            <button type="button" onClick={simpan} disabled={!kotor} className="btn-primary">
              <IconCheckCircle className="h-4 w-4" />
              Simpan Pengaturan
            </button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default PengaturanSistem;
