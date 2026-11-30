import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import { StatusBadge } from "../../components/ui/Badge";
import { IconDownload, IconPrinter, IconSearch } from "../../components/icons";
import { parseShortDate } from "../../lib/format";
import {
  distribusiPaket,
  distribusiStatus,
  pembayaran,
  rekapPendapatan,
  semuaNaskah,
} from "./dashboardData";

const PER_HALAMAN = 6;
const STATUS = [...distribusiStatus.map((s) => s.label), "Perlu Revisi"];
const PAKET = distribusiPaket.map((p) => p.label);
const PERIODE = [
  { value: "6bulan", label: "6 bulan terakhir" },
  { value: "30hari", label: "30 hari terakhir" },
  { value: "tahun", label: "Tahun 2026" },
  { value: "semua", label: "Semua periode" },
];

const rupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;

const dalamPeriode = (tanggal, periode) => {
  if (periode === "semua") return true;
  const d = parseShortDate(tanggal);
  const sekarang = new Date();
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

  const [periode, setPeriode] = useState("6bulan");
  const [status, setStatus] = useState("Semua status");
  const [paket, setPaket] = useState("Semua paket");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [periode, status, paket]);

  const dataPeriode = useMemo(
    () => semuaNaskah.filter((n) => dalamPeriode(n.tanggal, periode)),
    [periode]
  );

  const jumlahStatus = useMemo(() => {
    const hasil = { Semua: dataPeriode.length };
    STATUS.forEach((s) => {
      hasil[s] = dataPeriode.filter((n) => n.status === s).length;
    });
    return hasil;
  }, [dataPeriode]);

  const hasil = useMemo(
    () =>
      dataPeriode.filter((n) => {
        const cocokStatus = status === "Semua status" || n.status === status;
        const cocokPaket = paket === "Semua paket" || n.paket === paket;
        return cocokStatus && cocokPaket;
      }),
    [dataPeriode, status, paket]
  );

  const totalPendapatan = useMemo(() => {
    const kode = new Set(
      hasil.filter((n) => n.pembayaran === "Terkonfirmasi").map((n) => n.kode)
    );
    return pembayaran
      .filter((p) => kode.has(p.kode))
      .reduce((jumlah, p) => jumlah + p.jumlah, 0);
  }, [hasil]);

  const paketData = useMemo(
    () =>
      distribusiPaket
        .map((p) => ({
          ...p,
          value: hasil.filter((n) => n.paket === p.label).length,
        }))
        .filter((p) => p.value > 0),
    [hasil]
  );

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  const maksPendapatan = Math.max(...rekapPendapatan.map((r) => r.value), 1);

  const reset = () => {
    setPeriode("6bulan");
    setStatus("Semua status");
    setPaket("Semua paket");
  };

  const unduhCsv = () => {
    const baris = [
      ["Kode", "Judul", "Status Naskah", "Pembayaran"],
      ...hasil.map((n) => [n.kode, n.judul, n.status, n.pembayaran]),
    ];
    const csv = baris
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rekap-naskah.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={global ? "Rekap & Laporan Global" : "Rekap & Laporan"}
        subtitle="Rekap seluruh naskah lintas layanan dan status. Pilih periode dan filter, lalu unduh laporan."
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={unduhCsv} className="btn-outline">
              <IconDownload className="h-4 w-4" />
              Unduh CSV
            </button>
            <button type="button" onClick={() => window.print()} className="btn-primary">
              <IconPrinter className="h-4 w-4" />
              Cetak PDF
            </button>
          </div>
        }
      />

      <Card>
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="rekap-periode" className="label">
              Periode
            </label>
            <select
              id="rekap-periode"
              className="input"
              value={periode}
              onChange={(e) => setPeriode(e.target.value)}
            >
              {PERIODE.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rekap-status" className="label">
              Status naskah
            </label>
            <select
              id="rekap-status"
              className="input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option>Semua status</option>
              {STATUS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="rekap-paket" className="label">
              Paket
            </label>
            <select
              id="rekap-paket"
              className="input"
              value={paket}
              onChange={(e) => setPaket(e.target.value)}
            >
              <option>Semua paket</option>
              {PAKET.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end">
            <button type="button" onClick={reset} className="btn-outline w-full">
              Reset Filter
            </button>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-line px-5 py-3">
          <button
            type="button"
            onClick={() => setStatus("Semua status")}
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
              status === "Semua status"
                ? "border-navy-700 bg-navy-700 text-white"
                : "border-line bg-white text-muted hover:border-slate-300"
            }`}
          >
            Semua
            <span
              className={`rounded-full px-1.5 text-xs font-semibold ${
                status === "Semua status" ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
              }`}
            >
              {jumlahStatus.Semua}
            </span>
          </button>
          {STATUS.map((s) => {
            const aktif = status === s;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium ${
                  aktif
                    ? "border-navy-700 bg-navy-700 text-white"
                    : "border-line bg-white text-muted hover:border-slate-300"
                }`}
              >
                {s}
                <span
                  className={`rounded-full px-1.5 text-xs font-semibold ${
                    aktif ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {jumlahStatus[s] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-muted-light">Total naskah</p>
          <p className="mt-1 text-[32px] font-bold leading-9 text-ink">{hasil.length}</p>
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
            {PERIODE.find((p) => p.value === periode)?.label}
          </p>
          <p className="mt-1 text-xs text-muted-light">
            {status === "Semua status" ? "Semua status naskah" : status}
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
            <DonutChart
              data={paketData}
              total={paketData.reduce((a, p) => a + p.value, 0)}
              centerLabel="Total pesanan"
            />
            <DonutLegend data={paketData} />
          </div>
        </Card>

        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title">Pendapatan Terkonfirmasi per Layanan</h2>
            <p className="card-subtitle">Total {rupiah(rekapPendapatan.reduce((a, r) => a + r.value, 0))}</p>
          </div>
          <ul className="space-y-3 px-5 py-5">
            {rekapPendapatan.map((r) => (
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
            <p className="card-subtitle">{hasil.length} naskah akan dimasukkan ke laporan</p>
          </div>
          <div className="relative w-full sm:w-64">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Cari kode atau judul…"
              aria-label="Cari data laporan"
              className="input pl-9"
              onChange={(e) => {
                const kata = e.target.value.trim().toLowerCase();
                if (!kata) return;
                const ketemu = hasil.find((n) =>
                  `${n.kode} ${n.judul}`.toLowerCase().includes(kata)
                );
                if (ketemu) {
                  setStatus(ketemu.status);
                }
              }}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Kode</th>
                <th className="px-5 py-3">Judul</th>
                <th className="px-5 py-3">Status Naskah</th>
                <th className="px-5 py-3">Pembayaran</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tampil.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada data pada filter ini.
                  </td>
                </tr>
              )}
              {tampil.map((n) => (
                <tr key={n.kode} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-muted">
                    {n.kode}
                  </td>
                  <td className="max-w-[420px] px-5 py-4 text-sm font-semibold text-ink">
                    {n.judul}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={n.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={n.pembayaran} />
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
    </div>
  );
};

export default RekapLaporan;
