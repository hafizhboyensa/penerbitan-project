import { useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import Pagination from "../../components/ui/Pagination";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import { IconEye, IconSearch, IconTrash } from "../../components/icons";
import { semuaNaskah } from "./dashboardData";

const PER_HALAMAN = 8;
const TAHAP = [
  "Naskah Diterima",
  "Proses Editing",
  "Pengajuan ISBN",
  "Proses Cetak",
  "Terbit",
];
const STATUS = [...TAHAP, "Perlu Revisi"];
const TAHAP_ANGKA = {
  "Naskah Diterima": 1,
  "Proses Editing": 2,
  "Pengajuan ISBN": 3,
  "Proses Cetak": 4,
  Terbit: 5,
  "Perlu Revisi": 1,
};

const KelolaNaskah = () => {
  const [data, setData] = useState(semuaNaskah);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [layanan, setLayanan] = useState("Semua layanan");
  const [page, setPage] = useState(1);
  const [pesan, setPesan] = useState("");

  const [detail, setDetail] = useState(null);
  const [editStatus, setEditStatus] = useState("");
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [q, status, layanan]);

  const daftarLayanan = useMemo(
    () => ["Semua layanan", ...Array.from(new Set(data.map((n) => n.paket)))],
    [data]
  );

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    return data.filter((n) => {
      const cocokKata =
        !kata ||
        [n.kode, n.judul, n.penulis, n.institusi].some((v) =>
          String(v ?? "").toLowerCase().includes(kata)
        );
      const cocokStatus = status === "Semua status" || n.status === status;
      const cocokLayanan = layanan === "Semua layanan" || n.paket === layanan;
      return cocokKata && cocokStatus && cocokLayanan;
    });
  }, [data, q, status, layanan]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  const bukaDetail = (item) => {
    setDetail(item);
    setEditStatus(item.status);
    setKonfirmasiHapus(false);
    setPesan("");
  };

  const simpanStatus = () => {
    const tahap = TAHAP_ANGKA[editStatus] ?? detail.tahap;
    setData((prev) =>
      prev.map((n) => (n.kode === detail.kode ? { ...n, status: editStatus, tahap } : n))
    );
    setPesan(`Status ${detail.kode} diubah menjadi “${editStatus}” (sesi ini).`);
    setDetail(null);
  };

  const hapusNaskah = () => {
    setData((prev) => prev.filter((n) => n.kode !== detail.kode));
    setPesan(`Naskah ${detail.kode} dihapus (sesi ini).`);
    setDetail(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Naskah"
        subtitle="Seluruh naskah dari semua penulis. Super Admin dapat mengoreksi data, override status, dan menghapus naskah."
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
              placeholder="Cari kode, judul, penulis, institusi…"
              aria-label="Cari naskah"
              className="input pl-9"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter status naskah"
            className="input w-full sm:w-52"
          >
            <option>Semua status</option>
            {STATUS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            value={layanan}
            onChange={(e) => setLayanan(e.target.value)}
            aria-label="Filter layanan"
            className="input w-full sm:w-52"
          >
            {daftarLayanan.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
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

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Kode</th>
                <th className="px-5 py-3">Judul</th>
                <th className="px-5 py-3">Penulis</th>
                <th className="px-5 py-3">Layanan</th>
                <th className="px-5 py-3">Pembayaran</th>
                <th className="px-5 py-3">Status Naskah</th>
                <th className="px-5 py-3">Tgl. Pesan</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {tampil.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada naskah yang cocok dengan filter.
                  </td>
                </tr>
              )}
              {tampil.map((n) => (
                <tr key={n.kode} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-4 font-mono text-xs text-muted">
                    {n.kode}
                  </td>
                  <td className="max-w-[280px] px-5 py-4">
                    <p className="text-sm font-semibold leading-5 text-ink">{n.judul}</p>
                  </td>
                  <td className="max-w-[190px] px-5 py-4">
                    <p className="truncate text-sm text-ink">{n.penulis}</p>
                    <p className="truncate text-xs text-muted-light">{n.institusi}</p>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <PaketBadge paket={n.paket} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={n.pembayaran} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={n.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                    {n.tanggal}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => bukaDetail(n)}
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
        subtitle={detail ? `${detail.kode} · ${detail.tanggal}` : undefined}
        footer={
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={() => (konfirmasiHapus ? hapusNaskah() : setKonfirmasiHapus(true))}
              className={`btn ${konfirmasiHapus ? "btn-danger" : "btn-ghost text-red-600"}`}
            >
              <IconTrash className="h-4 w-4" />
              {konfirmasiHapus ? "Yakin hapus?" : "Hapus Naskah"}
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDetail(null)} className="btn-ghost">
                Tutup
              </button>
              <button type="button" onClick={simpanStatus} className="btn-primary">
                Simpan Status
              </button>
            </div>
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

            <dl className="space-y-2 rounded-lg border border-line bg-slate-50/60 px-4 py-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Penulis</dt>
                <dd className="text-right font-medium text-ink">{detail.penulis}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Institusi</dt>
                <dd className="text-right font-medium text-ink">{detail.institusi}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-light">Layanan</dt>
                <dd className="text-right font-medium text-ink">{detail.paket}</dd>
              </div>
            </dl>

            <div>
              <p className="mb-3 text-sm font-semibold text-ink">Progres Penerbitan</p>
              <div className="flex items-center gap-1.5">
                {TAHAP.map((nama, i) => (
                  <div key={nama} className="flex-1" title={nama}>
                    <div
                      className={`h-1.5 rounded-full ${
                        i < detail.tahap ? "bg-emerald-500" : "bg-slate-200"
                      }`}
                    />
                    <p className="mt-1 hidden truncate text-[10px] text-muted-light sm:block">
                      {nama}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="override-status" className="label">
                Override Status Naskah
              </label>
              <select
                id="override-status"
                className="input"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
              >
                {STATUS.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <p className="field-hint">
                Perubahan status hanya berlaku pada sesi ini dan belum tersimpan ke server.
              </p>
            </div>

            {konfirmasiHapus && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                Naskah akan dihapus dari daftar. Tekan tombol hapus sekali lagi untuk
                melanjutkan.
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default KelolaNaskah;
