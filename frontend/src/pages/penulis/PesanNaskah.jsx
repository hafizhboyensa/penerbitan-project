import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import {
  IconAlert,
  IconCheckCircle,
  IconChevronRight,
  IconFile,
  IconFileText,
  IconUpload,
  IconWallet,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";
import { formatRupiah as rupiah } from "../../lib/format";

const LANGKAH = ["Pilih Paket", "Data Naskah", "Unggah Berkas", "Pembayaran", "Tinjau & Kirim"];

const AKSEN_PAKET = [
  "bg-amber-500",
  "bg-sky-600",
  "bg-emerald-600",
  "bg-fuchsia-600",
  "bg-cyan-600",
  "bg-navy-700",
];

const ukuranBerkas = (file) =>
  file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "";

const kePaketUI = (layanan, index) => ({
  id: layanan.id_layanan,
  label: `Paket ${index + 1}`,
  nama: layanan.nama_layanan,
  harga:
    layanan.satuan === "bab"
      ? `${rupiah(layanan.biaya)} / bab`
      : rupiah(layanan.biaya),
  hargaAngka: layanan.biaya,
  biayaPertama: layanan.biaya_pertama,
  catatan:
    layanan.satuan === "bab" && layanan.biaya_pertama
      ? `${rupiah(layanan.biaya)} / bab · bab pertama ${rupiah(layanan.biaya_pertama)}`
      : layanan.termasuk_haki
        ? "Sudah termasuk HAKI & ISBN"
        : "Sudah termasuk ISBN",
  deskripsi: layanan.deskripsi,
  penulis: layanan.maks_penulis
    ? `Maks. ${layanan.maks_penulis} penulis`
    : "1 penulis per bab",
  maksPenulis: layanan.maks_penulis,
  haki: layanan.termasuk_haki,
  perBab: layanan.satuan === "bab",
  aksen: AKSEN_PAKET[index % AKSEN_PAKET.length],
});

const Stepper = ({ aktif }) => (
  <ol className="flex items-start gap-2 overflow-x-auto pb-1">
    {LANGKAH.map((label, i) => {
      const nomor = i + 1;
      const lewat = nomor < aktif;
      const ini = nomor === aktif;

      return (
        <li key={label} className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
              ini
                ? "bg-amber-400 text-navy-900"
                : lewat
                  ? "bg-emerald-500 text-white"
                  : "bg-slate-100 text-slate-400"
            }`}
          >
            {lewat ? "✓" : nomor}
          </span>
          <span
            className={`hidden truncate text-sm sm:block ${
              ini ? "font-semibold text-ink" : "text-muted-light"
            }`}
          >
            {label}
          </span>
          {nomor < LANGKAH.length && (
            <span
              className={`hidden h-px flex-1 sm:block ${lewat ? "bg-emerald-300" : "bg-line"}`}
            />
          )}
        </li>
      );
    })}
  </ol>
);

const PaketCard = ({ paket, aktif, onPilih }) => (
  <button
    type="button"
    onClick={onPilih}
    aria-pressed={aktif}
    className={`relative overflow-hidden rounded-xl border bg-white p-4 text-left transition-all ${
      aktif
        ? "border-amber-400 ring-2 ring-amber-300"
        : "border-line hover:border-slate-300 hover:shadow-card"
    }`}
  >
    <span className={`absolute inset-x-0 top-0 h-1 ${paket.aksen}`} />

    <div className="flex items-start justify-between gap-2">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-light">
          {paket.label}
        </p>
        <p className="mt-0.5 text-base font-bold leading-6 text-ink">{paket.nama}</p>
      </div>
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
          aktif ? "border-amber-500 bg-amber-500" : "border-slate-300"
        }`}
      >
        {aktif && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </span>
    </div>

    <p className="mt-2 text-lg font-bold text-navy-700">{paket.harga}</p>
    <p className="text-xs text-muted-light">{paket.catatan}</p>
    <p className="mt-2 min-h-[40px] text-xs leading-5 text-muted">{paket.deskripsi}</p>

    <div className="mt-3 flex flex-wrap gap-1.5">
      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
        {paket.penulis}
      </span>
      {paket.haki && (
        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
          Termasuk HAKI
        </span>
      )}
      {paket.badge && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
          {paket.badge}
        </span>
      )}
    </div>
  </button>
);

const RingkasanBaris = ({ label, value }) => (
  <div className="flex flex-col gap-0.5 border-b border-line py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
    <p className="text-sm text-muted-light">{label}</p>
    <p className="break-words text-sm font-medium text-ink sm:max-w-[60%] sm:text-right">
      {value || "—"}
    </p>
  </div>
);

const PesanNaskah = () => {
  const { user } = useAuth();

  const [langkah, setLangkah] = useState(1);
  const [paketList, setPaketList] = useState([]);
  const [memuatPaket, setMemuatPaket] = useState(true);
  const [pengaturan, setPengaturan] = useState({});
  const [paketId, setPaketId] = useState(null);
  const [error, setError] = useState("");
  const [selesai, setSelesai] = useState(null);
  const [mengirim, setMengirim] = useState(false);
  const [berkas, setBerkas] = useState({ naskah: null, bukti: null });

  const [form, setForm] = useState({
    nama: user?.nama_lengkap ?? "",
    institusi: user?.institusi ?? "",
    judul: "",
    jumlahPenulis: "1",
    jumlahBab: "1",
    turnitin: false,
    template: false,
    haki: false,
    catatan: "",
    bankAsal: "",
    namaPengirim: user?.nama_lengkap ?? "",
  });

  useEffect(() => {
    let aktif = true;

    Promise.all([
      api.get("/layanan"),
      api.get("/pengaturan").catch(() => ({ data: { pengaturan: {} } })),
    ])
      .then(([resLayanan, resPengaturan]) => {
        if (!aktif) return;
        setPaketList((resLayanan.data.layanan ?? []).map(kePaketUI));
        setPengaturan(resPengaturan.data.pengaturan ?? {});
      })
      .catch((err) => {
        if (aktif) setError(getErrorMessage(err, "Gagal memuat paket penerbitan."));
      })
      .finally(() => {
        if (aktif) setMemuatPaket(false);
      });

    return () => {
      aktif = false;
    };
  }, []);

  const paket = paketList.find((p) => p.id === paketId) ?? null;
  const total = paket
    ? paket.perBab
      ? (paket.biayaPertama ?? paket.hargaAngka) +
        (Math.max(1, Number(form.jumlahBab || 1)) - 1) * paket.hargaAngka
      : paket.hargaAngka
    : 0;

  const ubah = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const pilihBerkas = (jenis, file) =>
    setBerkas((prev) => ({ ...prev, [jenis]: file ?? null }));

  const keLangkah = (nomor) => {
    setError("");
    setLangkah(nomor);
  };

  const lanjut = () => {
    setError("");

    if (langkah === 1) {
      if (!paket) return setError("Pilih paket penerbitan terlebih dahulu.");
      setLangkah(2);
      return;
    }

    if (langkah === 2) {
      if (!form.judul.trim()) return setError("Judul naskah wajib diisi.");
      if (!form.institusi.trim()) return setError("Institusi asal wajib diisi.");
      setLangkah(3);
      return;
    }

    if (langkah === 3) {
      if (!berkas.naskah) return setError("Unggah berkas naskah terlebih dahulu.");
      setLangkah(4);
      return;
    }

    if (langkah === 4) {
      if (!berkas.bukti) return setError("Unggah bukti pembayaran terlebih dahulu.");
      setLangkah(5);
    }
  };

  const kirim = async () => {
    setError("");
    if (mengirim) return;

    // Validate Paket Hemat requirements at final step
    if (paket.nama === "Paket Hemat" && !form.turnitin) {
      return setError("Centang pernyataan lolos Turnitin untuk Paket Hemat.");
    }
    if (paket.nama === "Paket Hemat" && !form.template) {
      return setError("Centang pernyataan penggunaan template penerbit.");
    }

    const data = new FormData();
    data.append("id_layanan", String(paket.id));
    data.append("judul", form.judul.trim());
    data.append("institusi_asal", form.institusi.trim());
    data.append("jumlah_penulis", String(form.jumlahPenulis));
    data.append("jumlah_bab", String(form.jumlahBab));
    data.append("turnitin_lolos", String(form.turnitin));
    data.append("template_penerbit", String(form.template));
    data.append("opsi_haki", String(form.haki));
    data.append("catatan_penulis", form.catatan);
    data.append("bank_asal", form.bankAsal);
    data.append("nama_pengirim", form.namaPengirim);
    data.append("naskah", berkas.naskah);
    data.append("bukti_transfer", berkas.bukti);

    setMengirim(true);
    try {
      const res = await api.post("/penulis/naskah", data);
      setSelesai(res.data.naskah);
      setBerkas({ naskah: null, bukti: null });
      setLangkah(1);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengirim pesanan. Silakan coba lagi."));
    } finally {
      setMengirim(false);
    }
  };

  const pesanLagi = () => {
    setSelesai(null);
    setPaketId(null);
    setForm((prev) => ({
      ...prev,
      judul: "",
      jumlahPenulis: "1",
      jumlahBab: "1",
      turnitin: false,
      template: false,
      haki: false,
      catatan: "",
      bankAsal: "",
    }));
    setError("");
  };

  if (selesai) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Pesan Naskah"
          subtitle="Pemesanan paket penerbitan naskah Anda."
        />

        <Card className="px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <IconCheckCircle className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-xl font-bold text-ink">Pesanan berhasil dikirim</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
            Pesanan <span className="font-semibold text-ink">{selesai.judul}</span> dengan{" "}
            {selesai.layanan?.nama ?? paket?.nama} sudah kami terima dengan kode{" "}
            <span className="font-mono font-semibold text-ink">{selesai.kode_pesanan}</span>.
            Admin akan memverifikasi kelengkapan berkas dan pembayaran.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <Link to="/penulis/status" className="btn-primary">
              Lihat Status Naskah
            </Link>
            <button type="button" onClick={pesanLagi} className="btn-outline">
              Pesan Naskah Lain
            </button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pesan Naskah"
        subtitle="Pilih paket, lengkapi data, lalu kirim pesanan ke admin."
      />

      <Card className="px-5 py-4">
        <Stepper aktif={langkah} />
      </Card>

      {langkah === 1 && (
        <Card>
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="card-title">Pilih Paket Penerbitan</h2>
            <p className="card-subtitle">Harga sudah termasuk ISBN kecuali disebutkan lain.</p>
          </div>

          <div className="grid gap-3 px-5 py-5 sm:grid-cols-2 sm:px-6 xl:grid-cols-3">
            {memuatPaket ? (
              <p className="col-span-full py-6 text-center text-sm text-muted-light">
                Memuat paket penerbitan…
              </p>
            ) : paketList.length === 0 ? (
              <p className="col-span-full rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Belum ada paket penerbitan aktif. Hubungi admin untuk informasi
                lebih lanjut.
              </p>
            ) : (
              paketList.map((p) => (
                <PaketCard
                  key={p.id}
                  paket={p}
                  aktif={paketId === p.id}
                  onPilih={() => {
                    setPaketId(p.id);
                    if (p.nama === "Paket Hemat") ubah("jumlahPenulis", "1");
                    if (p.perBab && !p.haki) ubah("haki", false);
                  }}
                />
              ))
            )}
          </div>

          <div className="px-5 pb-5 sm:px-6">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-amber-800">
                <IconAlert className="h-4 w-4" />
                Note Paket
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-amber-900">
                <li>Harga di atas belum termasuk ongkos kirim buku fisik.</li>
                <li>Paket Hemat wajib lolos Turnitin maks. 30% dan memakai template penerbit.</li>
                <li>Buku Kolaborasi dihitung per bab; bab pertama Rp 300.000.</li>
                <li>Pembayaran DP 50% dapat dilakukan setelah naskah diverifikasi admin.</li>
                <li>Template penerbit bisa diminta melalui WhatsApp admin di bagian bawah halaman.</li>
              </ul>
            </div>
          </div>

          {error && (
            <div className="px-5 pb-4 sm:px-6">
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <Link to="/penulis/status" className="btn-outline">
              Batal
            </Link>
            <button type="button" onClick={lanjut} className="btn-primary">
              Lanjut ke Data Naskah
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Card>
      )}

      {langkah === 2 && (
        <Card>
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="card-title">Data Naskah</h2>
            <p className="card-subtitle">Isi data penulis dan naskah yang akan diterbitkan.</p>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nama-penulis" className="label">
                  Nama Penulis
                </label>
                <input
                  id="nama-penulis"
                  className="input bg-slate-50 text-muted"
                  value={form.nama}
                  readOnly
                />
                <p className="field-hint">
                  Sesuai profil akun. Ubah melalui menu{" "}
                  <Link to="/penulis/profil" className="font-semibold text-navy-700 underline">
                    Profil Saya
                  </Link>
                  .
                </p>
              </div>

              <div>
                <label htmlFor="institusi" className="label">
                  Institusi Asal
                </label>
                <input
                  id="institusi"
                  className="input"
                  value={form.institusi}
                  onChange={(e) => ubah("institusi", e.target.value)}
                  placeholder="Contoh: Universitas Negeri Yogyakarta"
                />
              </div>
            </div>

            <div>
              <label htmlFor="judul" className="label">
                Judul Naskah <span className="text-red-500">*</span>
              </label>
              <input
                id="judul"
                className="input"
                value={form.judul}
                onChange={(e) => ubah("judul", e.target.value)}
                placeholder="Masukkan judul naskah"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="jumlah-penulis" className="label">
                  Jumlah Penulis
                </label>
                <select
                  id="jumlah-penulis"
                  className={`input ${
                    paket?.nama === "Paket Hemat" ? "bg-slate-50 text-muted" : ""
                  }`}
                  value={form.jumlahPenulis}
                  disabled={paket?.nama === "Paket Hemat"}
                  onChange={(e) => ubah("jumlahPenulis", e.target.value)}
                >
                  {[1, 2, 3].map((jumlah) => (
                    <option
                      key={jumlah}
                      value={String(jumlah)}
                      disabled={Boolean(
                        paket?.maksPenulis && jumlah > paket.maksPenulis
                      )}
                    >
                      {jumlah} penulis
                    </option>
                  ))}
                </select>
                {paket?.nama === "Paket Hemat" && (
                  <p className="field-hint">Paket Hemat hanya untuk 1 penulis.</p>
                )}
              </div>

              {paket?.perBab && (
                <div>
                  <label htmlFor="jumlah-bab" className="label">
                    Jumlah Bab
                  </label>
                  <input
                    id="jumlah-bab"
                    type="number"
                    min="1"
                    max="100"
                    className="input"
                    value={form.jumlahBab}
                    onChange={(e) => ubah("jumlahBab", e.target.value)}
                  />
                  <p className="field-hint">
                    {rupiah(paket.hargaAngka)} per bab, bab pertama{" "}
                    {rupiah(paket.biayaPertama ?? paket.hargaAngka)}.
                  </p>
                </div>
              )}
            </div>

            {paket?.nama === "Paket Hemat" && (
              <div className="rounded-xl border border-line bg-slate-50/70 p-4">
                <p className="text-sm font-semibold text-ink">Ketentuan Paket Hemat</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-muted">
                  <li>Hanya untuk 1 penulis.</li>
                  <li>Naskah wajib lolos Turnitin maksimal 30%.</li>
                  <li>Naskah wajib menggunakan template penerbit.</li>
                </ul>
                <div className="mt-3 space-y-2">
                  <label className="flex items-start gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={form.turnitin}
                      onChange={(e) => ubah("turnitin", e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
                    />
                    Saya menyatakan naskah sudah lolos Turnitin maks. 30%.
                  </label>
                  <label className="flex items-start gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={form.template}
                      onChange={(e) => ubah("template", e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
                    />
                    Saya sudah menggunakan template penerbit.
                  </label>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="haki" className="flex items-start gap-2 text-sm text-ink">
                <input
                  id="haki"
                  type="checkbox"
                  checked={form.haki}
                  onChange={(e) => ubah("haki", e.target.checked)}
                  disabled={paket?.haki}
                  className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
                />
                <span>
                  Tambah HAKI (Hak Asasi Kekayaan Intelektual) & Pendaftaran ISBN
                  {paket?.haki && <span className="text-muted-light"> (sudah termasuk)</span>}
                </span>
              </label>
            </div>

            <div>
              <label htmlFor="catatan" className="label">
                Catatan Tambahan
              </label>
              <textarea
                id="catatan"
                rows={4}
                maxLength={500}
                className="input min-h-[110px] resize-y py-3"
                value={form.catatan}
                onChange={(e) => ubah("catatan", e.target.value)}
                placeholder="Contoh: mohon nama penulis di cover ditulis lengkap dengan gelar."
              />
              <p className="field-hint text-right">{form.catatan.length}/500</p>
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button type="button" onClick={() => keLangkah(1)} className="btn-ghost">
              Kembali
            </button>
            <div className="flex flex-col items-end gap-2">
              <div>
                <p className="text-xs text-muted-light">Estimasi biaya</p>
                <p className="text-xl font-bold text-navy-700">{paket ? rupiah(total) : "—"}</p>
                {paket?.perBab && (
                  <p className="text-[11px] text-muted-light">
                    {form.jumlahBab || 1} bab
                  </p>
                )}
              </div>
              <button type="button" onClick={lanjut} className="btn-primary">
                Lanjut ke Unggah Berkas
                <IconChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </Card>
      )}

      {langkah === 3 && (
        <Card>
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="card-title">Unggah Berkas</h2>
            <p className="card-subtitle">
              Unggah naskah utama. Berkas pendukung bisa ditambahkan menyusul.
            </p>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div>
              <p className="label">Berkas Naskah</p>
              <label
                htmlFor="berkas-naskah"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-slate-50/60 px-6 py-10 text-center transition-colors hover:border-amber-300 hover:bg-amber-50/40"
              >
                <IconUpload className="h-8 w-8 text-slate-400" />
                <p className="mt-3 text-sm font-semibold text-ink">
                  {berkas.naskah ? berkas.naskah.name : "Klik untuk memilih berkas naskah"}
                </p>
                <p className="mt-1 text-xs text-muted-light">
                  PDF, DOC, atau DOCX · maks. {pengaturan.maxNaskah ?? 20} MB
                </p>
              </label>
              <input
                id="berkas-naskah"
                type="file"
                accept=".pdf,.doc,.docx"
                className="sr-only"
                onChange={(e) => pilihBerkas("naskah", e.target.files?.[0])}
              />

              {berkas.naskah && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
                  <IconFile className="h-5 w-5 shrink-0 text-navy-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {berkas.naskah.name}
                    </p>
                    <p className="text-xs text-muted-light">{ukuranBerkas(berkas.naskah)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => pilihBerkas("naskah", null)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-lg border border-line bg-slate-50/70 px-4 py-3">
              <p className="flex items-start gap-2 text-xs leading-5 text-muted">
                <IconFileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                Pastikan naskah menggunakan template penerbit (khusus Paket Hemat) dan
                sudah lolos Turnitin maks. 30% bila disyaratkan.
              </p>
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button type="button" onClick={() => keLangkah(2)} className="btn-ghost">
              Kembali
            </button>
            <button type="button" onClick={lanjut} className="btn-primary">
              Lanjut ke Pembayaran
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Card>
      )}

      {langkah === 4 && (
        <Card>
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="card-title">Pembayaran</h2>
            <p className="card-subtitle">
              Transfer sesuai nominal, lalu unggah bukti pembayaran.
            </p>
          </div>

          <div className="space-y-4 px-5 py-5 sm:px-6">
            <div className="rounded-xl border border-line bg-navy-50/60 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-navy-700">
                  <IconWallet className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    Transfer {pengaturan.bank || "Bank"}
                  </p>
                  <p className="mt-1 font-mono text-lg font-bold tracking-wide text-navy-700">
                    {pengaturan.rekening || "Hubungi admin"}
                  </p>
                  <p className="text-xs text-muted-light">
                    a.n. {pengaturan.atasNama || "CV Literasi Langsung Terbit"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-light">Nominal</p>
                  <p className="text-lg font-bold text-navy-700">
                    {paket ? rupiah(total) : "—"}
                  </p>
                  {paket?.perBab && (
                    <p className="text-[11px] text-muted-light">
                      {form.jumlahBab || 1} bab
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="bank-asal" className="label">
                  Bank Asal
                </label>
                <input
                  id="bank-asal"
                  className="input"
                  value={form.bankAsal}
                  onChange={(e) => ubah("bankAsal", e.target.value)}
                  placeholder="Contoh: BRI"
                />
              </div>
              <div>
                <label htmlFor="nama-pengirim" className="label">
                  Nama Pengirim
                </label>
                <input
                  id="nama-pengirim"
                  className="input"
                  value={form.namaPengirim}
                  onChange={(e) => ubah("namaPengirim", e.target.value)}
                  placeholder="Nama pada rekening pengirim"
                />
              </div>
            </div>

            <div>
              <p className="label">Bukti Pembayaran</p>
              <label
                htmlFor="berkas-bukti"
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-slate-50/60 px-6 py-8 text-center transition-colors hover:border-amber-300 hover:bg-amber-50/40"
              >
                <IconUpload className="h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-ink">
                  {berkas.bukti ? berkas.bukti.name : "Unggah bukti transfer"}
                </p>
                <p className="mt-1 text-xs text-muted-light">
                  JPG atau PNG · maks. {pengaturan.maxBukti ?? 5} MB
                </p>
              </label>
              <input
                id="berkas-bukti"
                type="file"
                accept=".jpg,.jpeg,.png"
                className="sr-only"
                onChange={(e) => pilihBerkas("bukti", e.target.files?.[0])}
              />

              {berkas.bukti && (
                <div className="mt-3 flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
                  <IconFile className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{berkas.bukti.name}</p>
                    <p className="text-xs text-muted-light">{ukuranBerkas(berkas.bukti)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => pilihBerkas("bukti", null)}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button type="button" onClick={() => keLangkah(3)} className="btn-ghost">
              Kembali
            </button>
            <button type="button" onClick={lanjut} className="btn-primary">
              Lanjut ke Tinjau
              <IconChevronRight className="h-4 w-4" />
            </button>
          </div>
        </Card>
      )}

      {langkah === 5 && (
        <Card>
          <div className="border-b border-line px-5 py-4 sm:px-6">
            <h2 className="card-title">Tinjau &amp; Kirim</h2>
            <p className="card-subtitle">
              Periksa kembali data pesanan sebelum dikirim ke admin.
            </p>
          </div>

          <div className="px-5 py-2 sm:px-6">
            <RingkasanBaris label="Paket" value={paket ? `${paket.nama} — ${paket.harga}` : "—"} />
            <RingkasanBaris label="Judul Naskah" value={form.judul} />
            <RingkasanBaris label="Nama Penulis" value={form.nama} />
            <RingkasanBaris label="Institusi" value={form.institusi} />
            <RingkasanBaris label="Jumlah Penulis" value={`${form.jumlahPenulis} penulis`} />
            {paket?.perBab && (
              <RingkasanBaris label="Jumlah Bab" value={`${form.jumlahBab || 1} bab`} />
            )}
            <RingkasanBaris label="Berkas Naskah" value={berkas.naskah?.name} />
            <RingkasanBaris label="Bukti Pembayaran" value={berkas.bukti?.name} />
            <RingkasanBaris
              label="Pengirim"
              value={[form.bankAsal, form.namaPengirim].filter(Boolean).join(" · ")}
            />
            <RingkasanBaris label="Catatan" value={form.catatan} />
            <RingkasanBaris label="Total Biaya" value={paket ? rupiah(total) : "—"} />
          </div>

          {error && (
            <div className="px-5 pb-4 sm:px-6">
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <button
              type="button"
              onClick={() => keLangkah(4)}
              className="btn-ghost"
              disabled={mengirim}
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={kirim}
              className="btn-primary"
              disabled={mengirim}
            >
              <IconCheckCircle className="h-4 w-4" />
              {mengirim ? "Mengirim…" : "Kirim Pesanan"}
            </button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default PesanNaskah;
