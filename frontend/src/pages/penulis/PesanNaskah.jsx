import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import {
  IconCheckCircle,
  IconChevronRight,
  IconCopy,
  IconFile,
  IconPlus,
  IconTrash,
  IconUpload,
  IconWallet,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import PaketCardBersama from "../../components/PaketCard";
import api, { getErrorMessage } from "../../lib/api";
import { formatRupiah as rupiah } from "../../lib/format";

const LANGKAH = ["Pilih Paket", "Data Naskah", "Unggah Berkas", "Pembayaran", "Tinjau & Kirim"];

const ukuranBerkas = (file) =>
  file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "";

const kePaketUI = (layanan) => ({
  id: layanan.id_layanan,
  nama: layanan.nama_layanan,
  harga:
    layanan.satuan === "bab"
      ? `${rupiah(layanan.biaya)} / bab`
      : rupiah(layanan.biaya),
  hargaAngka: layanan.biaya,
  deskripsi: layanan.deskripsi ?? "",
  ketentuan: layanan.ketentuan ?? "",
  benefit: layanan.benefit ?? "",
  bestseller: Boolean(layanan.bestseller),
  maksPenulis: layanan.maks_penulis,
  perBab: layanan.satuan === "bab",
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
                  ? "bg-navy-700 text-white"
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
              className={`hidden h-px flex-1 sm:block ${lewat ? "bg-navy-700" : "bg-line"}`}
            />
          )}
        </li>
      );
    })}
  </ol>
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

  // Form selalu mulai kosong tiap halaman dimuat (termasuk refresh).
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
    jumlahBab: "1",
    catatan: "",
    bankAsal: "",
    namaPengirim: user?.nama_lengkap ?? "",
  });
  const [penulisTambahan, setPenulisTambahan] = useState([]);
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    let aktif = true;

    // Bersihkan draf versi lama bila masih tersimpan di tab ini.
    try {
      sessionStorage.removeItem("pesan_naskah_draf");
    } catch {
      // Abaikan bila storage tidak tersedia.
    }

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

  // Paket terpilih sudah tidak tersedia (mis. dihapus admin): bersih, mulai langkah 1.
  useEffect(() => {
    if (memuatPaket || paketId == null) return;
    if (!paketList.some((p) => p.id === paketId)) {
      setPaketId(null);
      setLangkah(1);
      setPenulisTambahan([]);
      setForm((prev) => ({
        ...prev,
        judul: "",
        jumlahBab: "1",
        catatan: "",
        bankAsal: "",
      }));
    }
  }, [memuatPaket, paketList, paketId]);

  const paket = paketList.find((p) => p.id === paketId) ?? null;
  const total = paket
    ? paket.perBab
      ? paket.hargaAngka * Math.max(1, Number(form.jumlahBab || 1))
      : paket.hargaAngka
    : 0;

  const maksPenulisPaket = paket?.maksPenulis ?? 1;
  const bisaTambahPenulis =
    maksPenulisPaket > 1 && penulisTambahan.length < maksPenulisPaket - 1;
  const daftarPenulisTinjau = [
    { nama: form.nama, institusi: form.institusi },
    ...penulisTambahan.map((p) => ({
      nama: p.nama.trim(),
      institusi: p.institusi.trim(),
    })),
  ];

  // Ganti paket ke maks penulis lebih kecil: potong penulis tambahan.
  useEffect(() => {
    const maksTambahan = Math.max(0, (paket?.maksPenulis ?? 1) - 1);
    setPenulisTambahan((prev) => prev.slice(0, maksTambahan));
  }, [paket]);

  const ubah = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const tambahPenulis = () => {
    if (!bisaTambahPenulis) return;
    setPenulisTambahan((prev) => [...prev, { nama: "", institusi: "" }]);
  };

  const hapusPenulisTambahan = (indeks) =>
    setPenulisTambahan((prev) => prev.filter((_, i) => i !== indeks));

  const ubahPenulisTambahan = (indeks, field, value) =>
    setPenulisTambahan((prev) =>
      prev.map((p, i) => (i === indeks ? { ...p, [field]: value } : p))
    );

  const salinRekening = async () => {
    const nomor = String(pengaturan.rekening ?? "").trim();
    if (!nomor || nomor === "Hubungi admin") return;
    try {
      await navigator.clipboard.writeText(nomor);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = nomor;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setTersalin(true);
    window.setTimeout(() => setTersalin(false), 2000);
  };

  const pilihBerkas = (jenis, file) =>
    setBerkas((prev) => ({ ...prev, [jenis]: file ?? null }));

  const keLangkah = (nomor) => {
    setError("");
    setLangkah(nomor);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };

  const lanjut = () => {
    setError("");

    if (langkah === 1) {
      if (!paket) return setError("Pilih paket penerbitan terlebih dahulu.");
      keLangkah(2);
      return;
    }

    if (langkah === 2) {
      if (!form.judul.trim()) return setError("Judul naskah wajib diisi.");
      if (!form.institusi.trim())
        return setError("Institusi belum diisi. Lengkapi melalui Profil Saya terlebih dahulu.");
      for (let i = 0; i < penulisTambahan.length; i += 1) {
        if (!penulisTambahan[i].nama.trim())
          return setError(`Nama penulis ke-${i + 2} wajib diisi.`);
        if (!penulisTambahan[i].institusi.trim())
          return setError(`Institusi penulis ke-${i + 2} wajib diisi.`);
      }
      if (penulisTambahan.length + 1 > maksPenulisPaket)
        return setError(`Paket ini maksimal ${maksPenulisPaket} penulis.`);
      keLangkah(3);
      return;
    }

    if (langkah === 3) {
      if (!berkas.naskah) return setError("Unggah berkas naskah terlebih dahulu.");
      keLangkah(4);
      return;
    }

    if (langkah === 4) {
      if (!berkas.bukti) return setError("Unggah bukti pembayaran terlebih dahulu.");
      keLangkah(5);
    }
  };

  const kirim = async () => {
    setError("");
    if (mengirim) return;

    const data = new FormData();
    data.append("id_layanan", String(paket.id));
    data.append("judul", form.judul.trim());
    data.append(
      "penulis_tambahan",
      JSON.stringify(
        penulisTambahan.map((p) => ({
          nama: p.nama.trim(),
          institusi: p.institusi.trim(),
        }))
      )
    );
    data.append("jumlah_bab", String(form.jumlahBab));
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
      keLangkah(1);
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
    setPenulisTambahan([]);
    setForm((prev) => ({
      ...prev,
      judul: "",
      jumlahBab: "1",
      catatan: "",
      bankAsal: "",
      namaPengirim: user?.nama_lengkap ?? "",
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

          <div
            role="radiogroup"
            aria-label="Paket penerbitan"
            className="grid gap-3 px-5 py-5 sm:grid-cols-2 sm:px-6 xl:grid-cols-3"
          >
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
                <PaketCardBersama
                  key={p.id}
                  paket={p}
                  aktif={paketId === p.id}
                  onPilih={() => setPaketId(p.id)}
                />
              ))
            )}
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
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-ink">Penulis 1</p>
                {maksPenulisPaket > 1 && (
                  <button
                    type="button"
                    onClick={tambahPenulis}
                    disabled={!bisaTambahPenulis}
                    aria-label="Tambah penulis"
                    title={
                      bisaTambahPenulis
                        ? "Tambah penulis"
                        : `Maksimal ${maksPenulisPaket} penulis untuk paket ini`
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-navy-700 transition hover:border-amber-400 hover:text-amber-600 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <IconPlus className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <span className="label">Nama Penulis</span>
                  <div className="input flex select-none items-center overflow-hidden bg-slate-50 text-muted">
                    <span className="truncate">{form.nama || "—"}</span>
                  </div>
                </div>

                <div>
                  <span className="label">Institusi Asal</span>
                  <div className="input flex select-none items-center overflow-hidden bg-slate-50 text-muted">
                    <span className="truncate">
                      {form.institusi || "Belum diisi. Lengkapi melalui Profil Saya"}
                    </span>
                  </div>
                </div>
              </div>
              <p className="field-hint">
                Penulis 1 sesuai profil akun. Ubah melalui menu{" "}
                <Link to="/penulis/profil" className="font-semibold text-navy-700 underline">
                  Profil Saya
                </Link>
                .
              </p>
            </div>

            {penulisTambahan.map((p, idx) => (
              <div key={idx} className="space-y-3 rounded-xl border border-line p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-ink">Penulis {idx + 2}</p>
                  <button
                    type="button"
                    onClick={() => hapusPenulisTambahan(idx)}
                    className="flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
                    aria-label={`Hapus penulis ${idx + 2}`}
                  >
                    <IconTrash className="h-4 w-4" />
                    Hapus
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`nama-penulis-${idx + 2}`} className="label">
                      Nama Penulis
                    </label>
                    <input
                      id={`nama-penulis-${idx + 2}`}
                      className="input"
                      value={p.nama}
                      maxLength={150}
                      onChange={(e) => ubahPenulisTambahan(idx, "nama", e.target.value)}
                      placeholder="Nama penulis"
                    />
                  </div>
                  <div>
                    <label htmlFor={`institusi-penulis-${idx + 2}`} className="label">
                      Institusi
                    </label>
                    <input
                      id={`institusi-penulis-${idx + 2}`}
                      className="input"
                      value={p.institusi}
                      maxLength={255}
                      onChange={(e) => ubahPenulisTambahan(idx, "institusi", e.target.value)}
                      placeholder="Institusi penulis"
                    />
                  </div>
                </div>
              </div>
            ))}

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
                <p className="field-hint">{rupiah(paket.hargaAngka)} per bab.</p>
              </div>
            )}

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
                  <button
                    type="button"
                    onClick={salinRekening}
                    disabled={!pengaturan.rekening}
                    className="btn-outline btn-sm mt-3 disabled:opacity-50"
                  >
                    <IconCopy className="h-4 w-4" />
                    {tersalin ? "Tersalin" : "Salin Nomor Rekening"}
                  </button>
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
            {daftarPenulisTinjau.length > 1 ? (
              daftarPenulisTinjau.map((p, i) => (
                <RingkasanBaris
                  key={i}
                  label={`Penulis ${i + 1}`}
                  value={`${p.nama} - ${p.institusi}`}
                />
              ))
            ) : (
              <>
                <RingkasanBaris label="Nama Penulis" value={form.nama} />
                <RingkasanBaris label="Institusi" value={form.institusi} />
              </>
            )}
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
