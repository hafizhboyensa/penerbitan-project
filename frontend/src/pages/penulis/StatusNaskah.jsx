import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import {
  IconDownload,
  IconEye,
  IconFileText,
  IconPlus,
  IconSearch,
  IconWallet,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { formatDateTime, formatRupiah, formatShortDate } from "../../lib/format";
import { hitungTahap, labelPembayaran, statusPipeline } from "../../lib/penulis";

const SEMUA = "Semua";

const WARNA_STATUS = {
  "Naskah Diterima": "bg-blue-500",
  "Proses Editing": "bg-violet-500",
  "Pengajuan ISBN": "bg-orange-500",
  "Proses Cetak": "bg-teal-500",
  Terbit: "bg-emerald-500",
  "Perlu Revisi": "bg-red-500",
};

const ProgresTahap = ({ tahap, status, pipeline }) => (
  <ol className="space-y-3">
    {pipeline.map((item, i) => {
      const lewat = i < tahap;
      const aktif = i === tahap - 1;

      return (
        <li key={item.id_status} className="flex items-center gap-3">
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
            {item.nama_status}
          </span>
          {aktif && status !== "Perlu Revisi" && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              Saat ini
            </span>
          )}
        </li>
      );
    })}
  </ol>
);

const InfoDetail = ({ label, value }) => (
  <div className="rounded-lg border border-line bg-slate-50/60 px-3.5 py-3">
    <p className="text-xs text-muted-light">{label}</p>
    <p className="mt-0.5 break-words text-sm font-medium text-ink">
      {value || "—"}
    </p>
  </div>
);

const StatusNaskah = () => {
  const [naskahList, setNaskahList] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [kataKunci, setKataKunci] = useState("");
  const [filter, setFilter] = useState(SEMUA);
  const [detail, setDetail] = useState(null);
  const [memuatDetail, setMemuatDetail] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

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

  const bukaDetail = useCallback(async (id) => {
    setMemuatDetail(true);
    setDetail({ id_naskah: id, judul: "Memuat detail…" });

    try {
      const res = await api.get(`/penulis/naskah/${id}`);
      setDetail(res.data.naskah);
    } catch (err) {
      setDetail(null);
      setError(getErrorMessage(err, "Gagal memuat detail naskah."));
    } finally {
      setMemuatDetail(false);
    }
  }, []);

  useEffect(() => {
    const id = Number(searchParams.get("naskah"));
    if (!id || !naskahList.some((item) => item.id_naskah === id)) return;

    bukaDetail(id);
    const berikutnya = new URLSearchParams(searchParams);
    berikutnya.delete("naskah");
    setSearchParams(berikutnya, { replace: true });
  }, [searchParams, naskahList, bukaDetail, setSearchParams]);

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
                        onClick={() => bukaDetail(item.id)}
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

      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.judul}
        subtitle={
          detail
            ? `${detail.kode_pesanan ?? ""}${
                detail.tanggal_pesan
                  ? ` · ${formatShortDate(detail.tanggal_pesan)}`
                  : ""
              }`
            : undefined
        }
        footer={
          <div className="flex justify-end">
            <button type="button" onClick={() => setDetail(null)} className="btn-outline">
              Tutup
            </button>
          </div>
        }
      >
        {memuatDetail ? (
          <p className="text-sm text-muted-light">Memuat detail naskah…</p>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {detail.layanan?.nama && <PaketBadge paket={detail.layanan.nama} />}
              {detail.status?.nama && <StatusBadge status={detail.status.nama} />}
              {detail.pembayaran?.status && (
                <StatusBadge status={labelPembayaran(detail.pembayaran.status)} />
              )}
            </div>

            {(detail.status?.nama === "Perlu Revisi" || detail.catatan_revisi) && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
                {detail.catatan_revisi ||
                  "Admin meminta perbaikan berkas. Silakan hubungi admin atau kirim ulang naskah yang sudah diperbaiki."}
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              <InfoDetail label="Institusi Asal" value={detail.institusi_asal} />
              <InfoDetail label="Jumlah Penulis" value={`${detail.jumlah_penulis} penulis`} />
              {detail.layanan?.satuan === "bab" && (
                <InfoDetail label="Jumlah Bab" value={`${detail.jumlah_bab} bab`} />
              )}
              <InfoDetail
                label="Total Pembayaran"
                value={formatRupiah(detail.pembayaran?.jumlah ?? 0)}
              />
              <InfoDetail
                label="Status Pembayaran"
                value={labelPembayaran(detail.pembayaran?.status)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {detail.berkas_url && (
                <a
                  href={detail.berkas_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline btn-sm"
                >
                  <IconDownload className="h-4 w-4" />
                  Unduh naskah
                </a>
              )}
              {detail.pembayaran?.bukti_url && (
                <a
                  href={detail.pembayaran.bukti_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline btn-sm"
                >
                  <IconWallet className="h-4 w-4" />
                  Lihat bukti bayar
                </a>
              )}
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-ink">Progres Penerbitan</p>
              <ProgresTahap
                tahap={hitungTahap(detail.status, pipeline)}
                status={detail.status?.nama}
                pipeline={pipeline}
              />
            </div>

            <div>
              <p className="mb-3 text-sm font-semibold text-ink">Riwayat Status</p>
              {detail.riwayat?.length ? (
                <ol className="space-y-3 border-l border-line pl-4">
                  {detail.riwayat.map((item) => (
                    <li key={item.id_riwayat} className="relative">
                      <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-navy-600 ring-2 ring-white" />
                      <p className="text-sm font-semibold text-ink">
                        {item.status || "Status diperbarui"}
                      </p>
                      <p className="text-xs text-muted-light">
                        {formatDateTime(item.waktu)}
                      </p>
                      {item.catatan && (
                        <p className="mt-1 text-sm leading-5 text-muted">
                          {item.catatan}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-light">Belum ada riwayat status.</p>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default StatusNaskah;
