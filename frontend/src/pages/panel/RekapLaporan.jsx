import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import Modal from "../../components/ui/Modal";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import Dropdown from "../../components/ui/Dropdown";
import { IconDownload, IconRefresh, IconSearch } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { naskahKeUI } from "../../lib/admin";
import { formatRupiah as rupiah } from "../../lib/format";

const PER_HALAMAN = 6;
const WARNA_PAKET = ["#F59E0B", "#0284C7", "#059669", "#C026D3", "#0891B2", "#1E3A5F"];

const PERIODE = [
  { value: "semua", label: "Semua periode" },
  { value: "hariIni", label: "Hari ini" },
  { value: "6bulan", label: "6 bulan terakhir" },
  { value: "30hari", label: "30 hari terakhir" },
  { value: "tahun", label: "Tahun ini" },
  { value: "kustom", label: "Periode kustom" },
];

const PEMBAYARAN = [
  { value: "semua", label: "Semua pembayaran" },
  { value: "menunggu", label: "Menunggu" },
  { value: "terkonfirmasi", label: "Terkonfirmasi" },
  { value: "ditolak", label: "Ditolak" },
];

/** "YYYY-MM-DD" -> Date lokal (hindari geser UTC dari parsing bawaan). */
const parseTanggalLokal = (teks) => {
  const [y, m, d] = String(teks).split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
};

const formatTanggalSingkat = (tanggal) =>
  new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(tanggal);

/** Satu penulis -> "Nama - Institusi" (institusi kosong dihilangkan). */
const teksPenulis = (p) =>
  p?.institusi ? `${p.nama} - ${p.institusi}` : (p?.nama ?? "—");

/** Tanggal pesan mentah (ISO) -> apakah masuk periode laporan. */
const dalamPeriode = (tanggal, periode, tglAwal, tglAkhir) => {
  if (periode === "semua") return true;
  if (!tanggal) return false;

  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return false;

  const sekarang = new Date();
  if (periode === "hariIni") {
    return (
      d.getFullYear() === sekarang.getFullYear() &&
      d.getMonth() === sekarang.getMonth() &&
      d.getDate() === sekarang.getDate()
    );
  }

  if (periode === "kustom") {
    if (!tglAwal || !tglAkhir) return false;
    const awal = parseTanggalLokal(tglAwal);
    const akhir = parseTanggalLokal(tglAkhir);
    akhir.setHours(23, 59, 59, 999);
    return d >= awal && d <= akhir;
  }

  if (periode === "tahun") return d.getFullYear() === sekarang.getFullYear();

  if (periode === "30hari") {
    const batas = new Date(sekarang);
    batas.setDate(batas.getDate() - 30);
    return d >= batas;
  }

  const batas = new Date(sekarang.getFullYear(), sekarang.getMonth() - 5, 1);
  return d >= batas;
};

const RekapLaporan = () => {
  const { user } = useAuth();
  const global = user?.role === "super_admin";

  const [data, setData] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  // State draf: terikat ke input filter, belum memengaruhi hasil.
  const [periode, setPeriode] = useState("semua");
  const [status, setStatus] = useState("Semua status");
  const [paket, setPaket] = useState("Semua paket");
  const [pembayaran, setPembayaran] = useState("semua");
  const [tglAwal, setTglAwal] = useState("");
  const [tglAkhir, setTglAkhir] = useState("");
  const [filterError, setFilterError] = useState("");
  const [konfirmasiUnduh, setKonfirmasiUnduh] = useState(false);
  const [cari, setCari] = useState("");
  const [page, setPage] = useState(1);

  // Filter aktif: hanya berubah saat Terapkan Filter / Reset diklik.
  const [aktif, setAktif] = useState({
    periode: "semua",
    status: "Semua status",
    paket: "Semua paket",
    pembayaran: "semua",
    tglAwal: "",
    tglAkhir: "",
  });

  // Isi dropdown dari master data di database.
  const [masterStatus, setMasterStatus] = useState([]);
  const [masterPaket, setMasterPaket] = useState([]);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resNaskah, resStatus, resLayanan] = await Promise.all([
        api.get("/admin/naskah"),
        api.get("/admin/status"),
        api.get("/admin/layanan"),
      ]);
      setData((resNaskah.data.naskah ?? []).map(naskahKeUI));
      setMasterStatus(
        (resStatus.data.status ?? [])
          .map((s) => s.nama_status)
          .filter(Boolean)
      );
      setMasterPaket(
        (resLayanan.data.layanan ?? [])
          .map((s) => s.nama_layanan)
          .filter(Boolean)
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data laporan."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    setPage(1);
  }, [aktif, cari]);

  const dataPeriode = useMemo(
    () =>
      data.filter((n) =>
        dalamPeriode(n.tanggalMentah, aktif.periode, aktif.tglAwal, aktif.tglAkhir)
      ),
    [data, aktif]
  );

  const hasil = useMemo(() => {
    const kata = cari.trim().toLowerCase();
    return dataPeriode.filter((n) => {
      const cocokStatus = aktif.status === "Semua status" || n.status === aktif.status;
      const cocokPaket = aktif.paket === "Semua paket" || n.paket === aktif.paket;
      const cocokPembayaran =
        aktif.pembayaran === "semua" || n.statusPembayaran === aktif.pembayaran;
      const cocokKata =
        !kata || `${n.kode} ${n.judul}`.toLowerCase().includes(kata);
      return cocokStatus && cocokPaket && cocokPembayaran && cocokKata;
    });
  }, [dataPeriode, aktif, cari]);

  const totalPendapatan = useMemo(
    () =>
      hasil
        .filter((n) => n.statusPembayaran === "terkonfirmasi")
        .reduce((jumlah, n) => jumlah + Number(n.jumlahBayar ?? 0), 0),
    [hasil]
  );

  const paketData = useMemo(() => {
    const peta = new Map();
    hasil.forEach((n) => {
      if (!n.paket || n.paket === "—") return;
      peta.set(n.paket, (peta.get(n.paket) ?? 0) + 1);
    });
    return Array.from(peta.entries())
      .map(([label, value], index) => ({
        label,
        value,
        color: WARNA_PAKET[index % WARNA_PAKET.length],
      }))
      .filter((p) => p.value > 0);
  }, [hasil]);

  const pendapatanLayanan = useMemo(() => {
    const peta = new Map();
    hasil
      .filter((n) => n.statusPembayaran === "terkonfirmasi")
      .forEach((n) => {
        const label = n.paket === "—" ? "Tanpa layanan" : n.paket;
        peta.set(label, (peta.get(label) ?? 0) + Number(n.jumlahBayar ?? 0));
      });
    return Array.from(peta.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [hasil]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  const maksPendapatan = Math.max(...pendapatanLayanan.map((r) => r.value), 1);

  const terapkan = () => {
    if (periode === "kustom") {
      if (!tglAwal || !tglAkhir)
        return setFilterError("Periode awal dan akhir wajib diisi.");
      if (parseTanggalLokal(tglAkhir) < parseTanggalLokal(tglAwal))
        return setFilterError("Periode akhir harus setelah periode awal.");
    }
    setFilterError("");
    setAktif({ periode, status, paket, pembayaran, tglAwal, tglAkhir });
  };

  const reset = () => {
    const awal = {
      periode: "semua",
      status: "Semua status",
      paket: "Semua paket",
      pembayaran: "semua",
      tglAwal: "",
      tglAkhir: "",
    };
    setPeriode(awal.periode);
    setStatus(awal.status);
    setPaket(awal.paket);
    setPembayaran(awal.pembayaran);
    setTglAwal("");
    setTglAkhir("");
    setFilterError("");
    setCari("");
    setAktif(awal);
  };

  const unduhCsv = () => {
    const baris = [
      ["Kode", "Penulis", "Judul", "Paket", "Status Naskah", "Pembayaran", "Total Pembayaran"],
      ...hasil.map((n) => [
        n.kode,
        n.daftarPenulis.map(teksPenulis).join(", "),
        n.judul,
        n.paket,
        n.status,
        n.pembayaran,
        n.jumlahBayar ?? 0,
      ]),
    ];
    // Delimiter ";" agar terbaca benar di Excel Indonesia; BOM agar UTF-8 dikenali.
    // Pemisah penulis memakai koma supaya tidak tabrakan dengan delimiter.
    const kutip = (v) => `"${String(v).replace(/"/g, '""')}"`;
    const csv = baris
      .map((r, i) =>
        r
          .map((v, j) => (i > 0 && j === r.length - 1 ? String(v) : kutip(v)))
          .join(";")
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rekap-naskah.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const labelPeriodeAktif =
    aktif.periode === "kustom" && aktif.tglAwal && aktif.tglAkhir
      ? `${formatTanggalSingkat(parseTanggalLokal(aktif.tglAwal))} – ${formatTanggalSingkat(parseTanggalLokal(aktif.tglAkhir))}`
      : PERIODE.find((p) => p.value === aktif.periode)?.label;

  // Ringkasan filter spesifik saja; semua default -> tampilkan ketiganya.
  const ringkasanFilter = [
    aktif.paket !== "Semua paket" ? aktif.paket : null,
    aktif.status !== "Semua status" ? aktif.status : null,
    aktif.pembayaran !== "semua"
      ? PEMBAYARAN.find((p) => p.value === aktif.pembayaran)?.label
      : null,
  ]
    .filter(Boolean)
    .join(" | ");

  return (
    <div className="space-y-6">
      <PageHeader
        title={global ? "Rekap & Laporan Global" : "Rekap & Laporan"}
        subtitle="Rekap seluruh naskah lintas layanan dan status. Pilih periode dan filter, lalu unduh laporan."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setKonfirmasiUnduh(true)}
              className="btn-primary"
            >
              <IconDownload className="h-4 w-4" />
              Unduh Laporan
            </button>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-wrap items-end gap-3 px-5 pt-4">
          <Dropdown
            id="rekap-periode"
            label="Periode"
            value={periode}
            onChange={setPeriode}
            options={PERIODE}
            className="w-full sm:w-64"
          />
          {periode === "kustom" && (
            <>
              <div className="w-full sm:w-44">
                <label htmlFor="rekap-awal" className="label">
                  Periode Awal
                </label>
                <input
                  id="rekap-awal"
                  type="date"
                  className="input"
                  value={tglAwal}
                  onChange={(e) => setTglAwal(e.target.value)}
                />
              </div>
              <div className="w-full sm:w-44">
                <label htmlFor="rekap-akhir" className="label">
                  Periode Akhir
                </label>
                <input
                  id="rekap-akhir"
                  type="date"
                  className="input"
                  value={tglAkhir}
                  onChange={(e) => setTglAkhir(e.target.value)}
                />
              </div>
            </>
          )}
        </div>

        <div className="grid gap-3 px-5 pt-3 sm:grid-cols-3">
          <Dropdown
            id="rekap-paket"
            label="Paket"
            value={paket}
            onChange={setPaket}
            options={[
              { value: "Semua paket", label: "Semua paket" },
              ...masterPaket.map((p) => ({ value: p, label: p })),
            ]}
          />
          <Dropdown
            id="rekap-status"
            label="Status naskah"
            value={status}
            onChange={setStatus}
            options={[
              { value: "Semua status", label: "Semua status" },
              ...masterStatus.map((s) => ({ value: s, label: s })),
            ]}
          />
          <Dropdown
            id="rekap-pembayaran"
            label="Status pembayaran"
            value={pembayaran}
            onChange={setPembayaran}
            options={PEMBAYARAN}
          />
        </div>

        {filterError && (
          <p className="mx-5 mt-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {filterError}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2 px-5 pb-4 pt-3">
          <button type="button" onClick={reset} className="btn-outline">
            Reset Filter
          </button>
          <button type="button" onClick={terapkan} className="btn-primary">
            Terapkan Filter
          </button>
        </div>

      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-muted-light">Total naskah</p>
          <p className="mt-1 text-[32px] font-bold leading-9 text-ink">
            {memuat ? "…" : hasil.length}
          </p>
          <p className="mt-1 text-xs text-muted-light">Sesuai filter aktif</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-light">Pembayaran terkonfirmasi</p>
          <p className="mt-1 text-2xl font-bold leading-9 text-emerald-600">
            {rupiah(totalPendapatan)}
          </p>
          <p className="mt-1 text-xs text-muted-light">Dari naskah yang ditampilkan</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-muted-light">Periode laporan</p>
          <p className="mt-1 text-lg font-bold leading-9 text-ink">
            {labelPeriodeAktif}
          </p>
          <p className="mt-1 text-xs text-muted-light">
            {ringkasanFilter || "Semua paket | Semua status | Semua pembayaran"}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title">Distribusi Pesanan per Paket</h2>
            <p className="card-subtitle">Berdasarkan filter aktif</p>
          </div>
          <div className="flex flex-col items-center gap-6 px-5 py-5 sm:flex-row">
            {paketData.length === 0 ? (
              <p className="w-full py-10 text-center text-sm text-muted-light">
                Belum ada data paket.
              </p>
            ) : (
              <>
                <DonutChart
                  data={paketData}
                  total={paketData.reduce((a, p) => a + p.value, 0)}
                  centerLabel="Total pesanan"
                />
                <DonutLegend data={paketData} />
              </>
            )}
          </div>
        </Card>

        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title">Pendapatan Terkonfirmasi per Layanan</h2>
            <p className="card-subtitle">
              Total {rupiah(pendapatanLayanan.reduce((a, r) => a + r.value, 0))}
            </p>
          </div>
          <ul className="space-y-3 px-5 py-5">
            {pendapatanLayanan.length === 0 && (
              <li className="py-6 text-center text-sm text-muted-light">
                Belum ada pembayaran terkonfirmasi.
              </li>
            )}
            {pendapatanLayanan.map((r) => (
              <li key={r.label}>
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-muted">{r.label}</span>
                  <span className="font-semibold text-ink">{rupiah(r.value)}</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-navy-600"
                    style={{ width: `${Math.max((r.value / maksPendapatan) * 100, 2)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="card-title">Pratinjau Data Laporan</h2>
            <p className="card-subtitle">
              {memuat ? "Memuat data…" : `${hasil.length} naskah akan dimasukkan ke laporan`}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={cari}
              placeholder="Cari kode atau judul…"
              aria-label="Cari data laporan"
              className="input pl-9"
              onChange={(e) => setCari(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Kode</th>
                <th className="px-5 py-3">Penulis</th>
                <th className="px-5 py-3">Judul</th>
                <th className="px-5 py-3">Paket</th>
                <th className="px-5 py-3">Status Naskah</th>
                <th className="px-5 py-3">Pembayaran</th>
                <th className="px-5 py-3">Total Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {memuat && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat data laporan…
                  </td>
                </tr>
              )}
              {!memuat && tampil.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada data pada filter ini.
                  </td>
                </tr>
              )}
              {!memuat &&
                tampil.map((n) => (
                  <tr key={n.kode} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-muted">
                      {n.kode}
                    </td>
                    <td className="px-5 py-4 text-sm text-ink">
                      {n.daftarPenulis.map((p, i) => (
                        <p key={i} className="whitespace-nowrap">
                          {teksPenulis(p)}
                        </p>
                      ))}
                    </td>
                    <td className="max-w-[420px] px-5 py-4 text-sm font-semibold text-ink">
                      {n.judul}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-ink">
                      {n.paket}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-ink">
                      {n.status}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-ink">
                      {n.pembayaran}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-ink">
                      {rupiah(n.jumlahBayar)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <Pagination
          page={halaman}
          totalPages={totalPages}
          onChange={setPage}
          from={hasil.length ? mulai + 1 : 0}
          to={Math.min(mulai + PER_HALAMAN, hasil.length)}
          total={hasil.length}
        />
      </Card>

      <Modal
        open={konfirmasiUnduh}
        onClose={() => setKonfirmasiUnduh(false)}
        title="Konfirmasi Unduh Laporan"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setKonfirmasiUnduh(false)}
              className="btn-outline"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={hasil.length === 0}
              onClick={() => {
                setKonfirmasiUnduh(false);
                unduhCsv();
              }}
              className="btn-primary"
            >
              Unduh Laporan
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Unduh {hasil.length} naskah sebagai CSV, sesuai filter aktif:{" "}
          <span className="font-semibold text-ink">{labelPeriodeAktif}</span> (
          {ringkasanFilter || "Semua paket | Semua status | Semua pembayaran"}).
        </p>
      </Modal>
    </div>
  );
};

export default RekapLaporan;
