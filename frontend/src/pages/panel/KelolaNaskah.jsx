import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import {
  IconRefresh,
  IconSearch,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { naskahKeUI, statusKeUI } from "../../lib/admin";

const PER_HALAMAN = 8;

/** Pilihan filter cepat antrean kerja. */
const FILTER_ANTREAN = [
  { id: "semua", label: "Semua Naskah" },
  { id: "tindak", label: "Perlu Ditindak" },
  { id: "bayar", label: "Menunggu Pembayaran" },
];

const KelolaNaskah = () => {
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [statusList, setStatusList] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("Semua status");
  const [layanan, setLayanan] = useState("Semua layanan");
  const [antrean, setAntrean] = useState("semua");
  const [page, setPage] = useState(1);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resNaskah, resStatus] = await Promise.all([
        api.get("/admin/naskah"),
        api.get("/admin/status"),
      ]);
      setData((resNaskah.data.naskah ?? []).map(naskahKeUI));
      setStatusList((resStatus.data.status ?? []).map(statusKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data naskah."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    setPage(1);
  }, [q, status, layanan, antrean]);

  /** Peta id_status -> urutan, untuk mengenali naskah yang masih di tahap awal. */
  const urutanPerStatus = useMemo(() => {
    const peta = new Map();
    statusList.forEach((s) => peta.set(s.id_status, s.urutan));
    return peta;
  }, [statusList]);

  const urutanAwal = useMemo(() => {
    const terhubung = statusList.filter((s) => s.terhubung).sort((a, b) => a.urutan - b.urutan);
    return terhubung[0]?.urutan ?? 1;
  }, [statusList]);

  /** Naskah butuh tindakan bila pembayaran belum dikonfirmasi atau masih di tahap awal. */
  const perluTindakan = useCallback(
    (n) =>
      n.statusPembayaran === "menunggu" ||
      (urutanPerStatus.get(n.idStatus) ?? 99) <= urutanAwal,
    [urutanPerStatus, urutanAwal]
  );

  const daftarLayanan = useMemo(
    () => ["Semua layanan", ...Array.from(new Set(data.map((n) => n.paket)))],
    [data]
  );

  const jumlahPerluTindakan = useMemo(
    () => data.filter(perluTindakan).length,
    [data, perluTindakan]
  );

  const jumlahMenungguBayar = useMemo(
    () => data.filter((n) => n.statusPembayaran === "menunggu").length,
    [data]
  );

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    const hasilSaring = data.filter((n) => {
      const cocokKata =
        !kata ||
        [n.kode, n.judul, n.penulis, n.institusi].some((v) =>
          String(v ?? "").toLowerCase().includes(kata)
        );
      const cocokStatus = status === "Semua status" || n.status === status;
      const cocokLayanan = layanan === "Semua layanan" || n.paket === layanan;

      let cocokAntrean = true;
      if (antrean === "tindak") cocokAntrean = perluTindakan(n);
      else if (antrean === "bayar") cocokAntrean = n.statusPembayaran === "menunggu";

      return cocokKata && cocokStatus && cocokLayanan && cocokAntrean;
    });

    // Urutkan terbaru lebih dulu; pada filter antrean, pembayaran menunggu diprioritaskan.
    return hasilSaring.sort((a, b) => {
      if (antrean === "tindak" || antrean === "bayar") {
        const aBayar = a.statusPembayaran === "menunggu" ? 0 : 1;
        const bBayar = b.statusPembayaran === "menunggu" ? 0 : 1;
        if (aBayar !== bBayar) return aBayar - bBayar;
        return String(a.tanggalMentah ?? "").localeCompare(String(b.tanggalMentah ?? ""));
      }
      return String(b.tanggalMentah ?? "").localeCompare(String(a.tanggalMentah ?? ""));
    });
  }, [data, q, status, layanan, antrean, perluTindakan]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  const daftarStatus = statusList.map((s) => s.nama);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Naskah"
        subtitle="Seluruh naskah dari semua penulis. Lihat detail, ubah status, konfirmasi pembayaran, dan tinjau riwayat tiap naskah."
        action={
          <button type="button" onClick={muat} disabled={memuat} className="btn-outline">
            <IconRefresh className="h-4 w-4" />
            Muat Ulang
          </button>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-light">
              Perlu Ditindak
            </p>
            <p className="mt-1 text-2xl font-bold text-ink">{jumlahPerluTindakan}</p>
          </div>
        </Card>
        <Card>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-light">
              Menunggu Pembayaran
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-600">{jumlahMenungguBayar}</p>
          </div>
        </Card>
        <Card>
          <div className="px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-light">
              Total Naskah
            </p>
            <p className="mt-1 text-2xl font-bold text-navy-700">{data.length}</p>
          </div>
        </Card>
      </div>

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
            {daftarStatus.map((s) => (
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

        <div className="flex flex-wrap gap-2 border-t border-line px-5 py-3">
          {FILTER_ANTREAN.map((f) => {
            const aktif = antrean === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setAntrean(f.id)}
                aria-pressed={aktif}
                className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  aktif
                    ? "border-navy-700 bg-navy-700 text-white"
                    : "border-line bg-white text-muted hover:border-slate-300"
                }`}
              >
                {f.label}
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
              {memuat && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat data naskah…
                  </td>
                </tr>
              )}
              {!memuat && tampil.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada naskah yang cocok dengan filter.
                  </td>
                </tr>
              )}
              {!memuat &&
                tampil.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50/60">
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
                        onClick={() => navigate(`/panel/naskah/${n.id}`)}
                        className="btn-outline btn-sm"
                      >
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
    </div>
  );
};

export default KelolaNaskah;
