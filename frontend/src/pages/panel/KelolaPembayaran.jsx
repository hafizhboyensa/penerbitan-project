import { useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import Pagination from "../../components/ui/Pagination";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import { IconCheckCircle, IconEye, IconFile, IconSearch, IconX } from "../../components/icons";
import { pembayaran as dataAwal } from "./dashboardData";

const PER_HALAMAN = 8;
const FILTER = ["Semua", "Menunggu Konfirmasi", "Terkonfirmasi", "Ditolak"];

const rupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;

const KelolaPembayaran = () => {
  const [data, setData] = useState(dataAwal);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [page, setPage] = useState(1);
  const [pesan, setPesan] = useState("");

  const [detail, setDetail] = useState(null);
  const [tolakMode, setTolakMode] = useState(false);
  const [alasan, setAlasan] = useState("");

  useEffect(() => {
    setPage(1);
  }, [q, filter]);

  const jumlah = useMemo(() => {
    const hasil = { Semua: data.length };
    FILTER.slice(1).forEach((status) => {
      hasil[status] = data.filter((p) => p.status === status).length;
    });
    return hasil;
  }, [data]);

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    return data.filter((p) => {
      const cocokKata =
        !kata ||
        [p.kode, p.judul, p.penulis].some((v) =>
          String(v ?? "").toLowerCase().includes(kata)
        );
      const cocokStatus = filter === "Semua" || p.status === filter;
      return cocokKata && cocokStatus;
    });
  }, [data, q, filter]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  const bukaDetail = (item, modeTolak = false) => {
    setDetail(item);
    setTolakMode(modeTolak);
    setAlasan("");
    setPesan("");
  };

  const ubahStatus = (kode, status, catatan = "") => {
    setData((prev) =>
      prev.map((p) =>
        p.kode === kode
          ? { ...p, status, ...(catatan ? { alasan: catatan } : {}) }
          : p
      )
    );
    setPesan(
      status === "Terkonfirmasi"
        ? `Pembayaran ${kode} berhasil dikonfirmasi (sesi ini).`
        : `Pembayaran ${kode} ditolak (sesi ini).`
    );
    setDetail(null);
    setTolakMode(false);
    setAlasan("");
  };

  const kirimPenolakan = () => {
    if (!alasan.trim()) return;
    ubahStatus(detail.kode, "Ditolak", alasan.trim());
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Pembayaran"
        subtitle="Verifikasi bukti transfer dari penulis. Pembayaran dikonfirmasi manual, tanpa payment gateway."
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari kode pesanan, judul, atau penulis…"
              aria-label="Cari pembayaran"
              className="input pl-9"
            />
          </div>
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
                {status === "Semua" ? "Semua" : status}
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Pesanan</th>
                <th className="px-5 py-3">Layanan</th>
                <th className="px-5 py-3">Jumlah</th>
                <th className="px-5 py-3">Bukti</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tampil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada pembayaran yang cocok.
                  </td>
                </tr>
              )}
              {tampil.map((p) => (
                <tr key={p.kode} className="hover:bg-slate-50/60">
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs text-muted-light">{p.kode}</p>
                    <p className="mt-0.5 max-w-[280px] text-sm font-semibold leading-5 text-ink">
                      {p.judul}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-light">{p.penulis}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <PaketBadge paket={p.paket} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                    {rupiah(p.jumlah)}
                  </td>
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => bukaDetail(p)}
                      className="flex items-center gap-2 rounded-lg border border-line bg-slate-50 px-2.5 py-2 text-left transition-colors hover:border-slate-300 hover:bg-white"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white text-navy-600 shadow-sm">
                        <IconFile className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-ink">
                          {p.bank}
                        </span>
                        <span className="block truncate text-[11px] text-muted-light">
                          {p.waktu}
                        </span>
                      </span>
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    {p.status === "Menunggu Konfirmasi" ? (
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => bukaDetail(p, true)}
                          className="btn-ghost btn-sm text-red-600"
                        >
                          <IconX className="h-4 w-4" />
                          Tolak
                        </button>
                        <button
                          type="button"
                          onClick={() => ubahStatus(p.kode, "Terkonfirmasi")}
                          className="btn-primary btn-sm"
                        >
                          <IconCheckCircle className="h-4 w-4" />
                          Verifikasi
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => bukaDetail(p)}
                        className="btn-outline btn-sm"
                      >
                        <IconEye className="h-4 w-4" />
                        Lihat
                      </button>
                    )}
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
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title={detail?.judul}
        subtitle={detail ? `${detail.kode} · ${detail.penulis}` : undefined}
        footer={
          detail && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                {detail.status === "Menunggu Konfirmasi" && !tolakMode && (
                  <button
                    type="button"
                    onClick={() => setTolakMode(true)}
                    className="btn-ghost btn-sm text-red-600"
                  >
                    <IconX className="h-4 w-4" />
                    Tolak Pembayaran
                  </button>
                )}
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setDetail(null)} className="btn-ghost">
                  Tutup
                </button>
                {detail.status === "Menunggu Konfirmasi" && !tolakMode && (
                  <button
                    type="button"
                    onClick={() => ubahStatus(detail.kode, "Terkonfirmasi")}
                    className="btn-primary"
                  >
                    <IconCheckCircle className="h-4 w-4" />
                    Verifikasi
                  </button>
                )}
                {tolakMode && (
                  <button
                    type="button"
                    onClick={kirimPenolakan}
                    disabled={!alasan.trim()}
                    className="btn-danger"
                  >
                    Kirim Penolakan
                  </button>
                )}
              </div>
            </div>
          )
        }
      >
        {detail && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <PaketBadge paket={detail.paket} />
              <StatusBadge status={detail.status} />
            </div>

            <dl className="space-y-2 rounded-lg border border-line bg-slate-50/60 px-4 py-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Jumlah</dt>
                <dd className="font-semibold text-ink">{rupiah(detail.jumlah)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Waktu transfer</dt>
                <dd className="text-right font-medium text-ink">{detail.waktu}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Bank pengirim</dt>
                <dd className="font-medium text-ink">{detail.bank}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Rekening tujuan</dt>
                <dd className="font-mono text-xs text-ink">{detail.tujuan}</dd>
              </div>
            </dl>

            <div>
              <p className="mb-2 text-sm font-semibold text-ink">Bukti Transfer</p>
              <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-slate-50 px-6 py-8 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-navy-600 shadow-sm">
                  <IconFile className="h-6 w-6" />
                </span>
                <p className="mt-3 text-sm font-bold uppercase tracking-wide text-emerald-600">
                  Transfer Berhasil
                </p>
                <p className="mt-1 text-sm text-ink">{detail.bank}</p>
                <p className="text-xs text-muted-light">{detail.waktu}</p>
                <p className="mt-2 font-mono text-xs text-muted">Ke: {detail.tujuan}</p>
                <p className="mt-3 text-lg font-bold text-navy-700">{rupiah(detail.jumlah)}</p>
              </div>
            </div>

            {detail.alasan && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <span className="font-semibold">Alasan penolakan: </span>
                {detail.alasan}
              </div>
            )}

            {tolakMode && (
              <div>
                <label htmlFor="alasan-tolak" className="label">
                  Alasan Penolakan
                </label>
                <textarea
                  id="alasan-tolak"
                  rows={3}
                  className="input min-h-[90px] resize-y py-3"
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Contoh: foto bukti transfer buram / nominal tidak sesuai."
                />
                <p className="field-hint">
                  Alasan akan ditampilkan ke penulis pada halaman status naskah.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default KelolaPembayaran;
