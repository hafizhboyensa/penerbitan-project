import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import { IconEye, IconPlus, IconSearch } from "../../components/icons";
import { naskahSaya, TAHAP } from "./dashboardData";

const SEMUA = "Semua";
const FILTER = [SEMUA, ...TAHAP, "Perlu Revisi"];

const WARNA_STATUS = {
  "Naskah Diterima": "bg-blue-500",
  "Proses Editing": "bg-violet-500",
  "Pengajuan ISBN": "bg-orange-500",
  "Proses Cetak": "bg-teal-500",
  Terbit: "bg-emerald-500",
  "Perlu Revisi": "bg-red-500",
};

const ProgresTahap = ({ item }) => (
  <ol className="space-y-3">
    {TAHAP.map((nama, i) => {
      const lewat = i < item.tahap;
      const aktif = i === item.tahap - 1;

      return (
        <li key={nama} className="flex items-center gap-3">
          <span
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              lewat ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"
            }`}
          >
            {lewat ? "✓" : i + 1}
          </span>
          <span
            className={`text-sm ${
              aktif ? "font-semibold text-ink" : lewat ? "text-ink" : "text-muted-light"
            }`}
          >
            {nama}
          </span>
          {aktif && item.status !== "Perlu Revisi" && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              Saat ini
            </span>
          )}
        </li>
      );
    })}
  </ol>
);

const StatusNaskah = () => {
  const [kataKunci, setKataKunci] = useState("");
  const [filter, setFilter] = useState(SEMUA);
  const [detail, setDetail] = useState(null);

  const jumlah = useMemo(() => {
    const hasil = { [SEMUA]: naskahSaya.length };
    FILTER.slice(1).forEach((status) => {
      hasil[status] = naskahSaya.filter((n) => n.status === status).length;
    });
    return hasil;
  }, []);

  const hasil = useMemo(() => {
    const kata = kataKunci.trim().toLowerCase();
    return naskahSaya.filter((n) => {
      const cocokStatus = filter === SEMUA || n.status === filter;
      const cocokKata =
        !kata ||
        n.judul.toLowerCase().includes(kata) ||
        n.kode.toLowerCase().includes(kata);
      return cocokStatus && cocokKata;
    });
  }, [kataKunci, filter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Status Naskah Saya"
        subtitle="Semua naskah yang Anda ajukan beserta tahap penerbitannya."
        action={
          <Link to="/penulis/pesan" className="btn-amber">
            <IconPlus className="h-4 w-4" />
            Pesan Naskah Baru
          </Link>
        }
      />

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari judul atau kode pesanan…"
              aria-label="Cari naskah"
              className="input pl-9"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter status"
            className="input w-full sm:w-52"
          >
            {FILTER.map((status) => (
              <option key={status} value={status}>
                {status === SEMUA ? "Semua status" : status}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-line px-5 py-3">
          {FILTER.map((status) => {
            const aktif = filter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  aktif
                    ? "border-navy-700 bg-navy-700 text-white"
                    : "border-line bg-white text-muted hover:border-slate-300 hover:text-navy-700"
                }`}
              >
                {status === SEMUA ? "Semua" : status}
                <span
                  className={`rounded-full px-1.5 text-xs font-semibold ${
                    aktif ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {jumlah[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="card-title">Daftar Naskah</h2>
            <p className="card-subtitle">
              {hasil.length} dari {naskahSaya.length} naskah ditampilkan
            </p>
          </div>
        </div>

        {hasil.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-semibold text-ink">Naskah tidak ditemukan</p>
            <p className="mt-1 text-sm text-muted-light">
              Coba ubah kata kunci atau pilih status lain.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-line bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-muted-light">
                  <th className="px-5 py-3">Naskah</th>
                  <th className="px-5 py-3">Paket</th>
                  <th className="px-5 py-3">Tgl. Pesan</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Pembayaran</th>
                  <th className="px-5 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {hasil.map((item) => (
                  <tr key={item.kode} className="align-top hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="max-w-[320px] text-sm font-semibold leading-5 text-ink">
                        {item.judul}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-light">{item.kode}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        {TAHAP.map((_, i) => (
                          <span
                            key={i}
                            className={`h-1.5 w-5 rounded-full ${
                              i < item.tahap
                                ? WARNA_STATUS[item.status] ?? "bg-navy-600"
                                : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <PaketBadge paket={item.paket} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {item.tanggal}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={item.pembayaran} />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => setDetail(item)}
                        className="btn-outline btn-sm"
                      >
                        <IconEye className="h-4 w-4" />
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-2 border-t border-line px-5 py-4 text-sm text-muted-light sm:flex-row sm:items-center sm:justify-between">
          <p>
            Menampilkan {hasil.length ? `1–${hasil.length}` : 0} dari {naskahSaya.length} data
          </p>
          <div className="flex items-center gap-1">
            <button type="button" disabled className="btn-outline btn-sm disabled:opacity-50">
              Sebelumnya
            </button>
            <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg bg-navy-700 px-2 text-sm font-semibold text-white">
              1
            </span>
            <button type="button" disabled className="btn-outline btn-sm disabled:opacity-50">
              Berikutnya
            </button>
          </div>
        </div>
      </Card>

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.judul}
        subtitle={detail ? `${detail.kode} · ${detail.tanggal}` : undefined}
        footer={
          <div className="flex justify-end">
            <button type="button" onClick={() => setDetail(null)} className="btn-outline">
              Tutup
            </button>
          </div>
        }
      >
        {detail && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <PaketBadge paket={detail.paket} />
              <StatusBadge status={detail.status} />
              <StatusBadge status={detail.pembayaran} />
            </div>

            {detail.status === "Perlu Revisi" && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
                Admin meminta perbaikan berkas. Silakan unggah ulang melalui menu{" "}
                <Link to="/penulis/pesan" className="font-semibold underline">
                  Pesan Naskah
                </Link>
                .
              </div>
            )}

            <div>
              <p className="mb-3 text-sm font-semibold text-ink">Progres Penerbitan</p>
              <ProgresTahap item={detail} />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default StatusNaskah;
