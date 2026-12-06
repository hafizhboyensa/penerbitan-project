import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import {
  IconEye,
  IconFileText,
  IconPlus,
  IconSearch,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { formatShortDate } from "../../lib/format";
import { hitungTahap, labelPembayaran, statusPipeline } from "../../lib/penulis";

const SEMUA = "Semua";

const StatusNaskah = () => {
  const navigate = useNavigate();

  const [naskahList, setNaskahList] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [kataKunci, setKataKunci] = useState("");
  const [filter, setFilter] = useState(SEMUA);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");

    try {
      const [resNaskah, resStatus] = await Promise.all([
        api.get("/penulis/naskah"),
        api.get("/status-naskah"),
      ]);
      setNaskahList(resNaskah.data.naskah ?? []);
      setStatusList(resStatus.data.status ?? []);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data naskah."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const pipeline = useMemo(() => statusPipeline(statusList), [statusList]);
  const filterList = useMemo(
    () => [SEMUA, ...statusList.map((item) => item.nama_status)],
    [statusList]
  );

  const data = useMemo(
    () =>
      naskahList.map((item) => ({
        id: item.id_naskah,
        kode: item.kode_pesanan,
        judul: item.judul,
        tanggal: formatShortDate(item.tanggal_pesan),
        paket: item.layanan?.nama ?? "—",
        status: item.status?.nama ?? "—",
        pembayaran: labelPembayaran(item.pembayaran?.status),
        tahap: hitungTahap(item.status, pipeline),
      })),
    [naskahList, pipeline]
  );

  const jumlah = useMemo(() => {
    const hasil = { [SEMUA]: data.length };
    filterList.slice(1).forEach((status) => {
      hasil[status] = data.filter((item) => item.status === status).length;
    });
    return hasil;
  }, [data, filterList]);

  const hasil = useMemo(() => {
    const kata = kataKunci.trim().toLowerCase();
    return data.filter((item) => {
      const cocokStatus = filter === SEMUA || item.status === filter;
      const cocokKata =
        !kata ||
        item.judul.toLowerCase().includes(kata) ||
        item.kode.toLowerCase().includes(kata);
      return cocokStatus && cocokKata;
    });
  }, [data, kataKunci, filter]);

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

      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between">
          <span>{error}</span>
          <button type="button" onClick={muat} className="btn-outline btn-sm self-start">
            Coba lagi
          </button>
        </div>
      )}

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
            {filterList.map((status) => (
              <option key={status} value={status}>
                {status === SEMUA ? "Semua status" : status}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-line px-5 py-3">
          {filterList.map((status) => {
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
              {hasil.length} dari {data.length} naskah ditampilkan
            </p>
          </div>
        </div>

        {memuat ? (
          <div className="px-6 py-14 text-center text-sm text-muted-light">
            Memuat naskah…
          </div>
        ) : data.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-navy-50 text-navy-700">
              <IconFileText className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink">
              Belum ada naskah
            </p>
            <p className="mt-1 text-sm text-muted-light">
              Kirim naskah pertama Anda untuk mulai proses penerbitan.
            </p>
            <Link to="/penulis/pesan" className="btn-primary mt-5">
              <IconPlus className="h-4 w-4" />
              Pesan Naskah
            </Link>
          </div>
        ) : hasil.length === 0 ? (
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
                  <tr key={item.id} className="align-top hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="max-w-[320px] text-sm font-semibold leading-5 text-ink">
                        {item.judul}
                      </p>
                      <p className="mt-1 font-mono text-xs text-muted-light">{item.kode}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        {pipeline.map((tahap, i) => (
                          <span
                            key={tahap.id_status}
                            className={`h-1.5 w-5 rounded-full ${
                              i < item.tahap
                                ? item.status === "Perlu Revisi"
                                  ? "bg-red-500"
                                  : "bg-blue-500"
                                : "bg-slate-200"
                            }`}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-ink">{item.paket}</span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {item.tanggal}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={item.status}
                        dot={false}
                        variant={item.status === "Perlu Revisi" ? "red" : "blue"}
                      />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={item.pembayaran}
                        dot={false}
                        variant={
                          item.pembayaran === "Ditolak"
                            ? "red"
                            : item.pembayaran === "Menunggu"
                              ? "slate"
                              : "blue"
                        }
                      />
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/penulis/status/${item.id}`)}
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

        <div className="border-t border-line px-5 py-4 text-sm text-muted-light">
          Menampilkan {hasil.length} dari {data.length} naskah
        </div>
      </Card>
    </div>
  );
};

export default StatusNaskah;
