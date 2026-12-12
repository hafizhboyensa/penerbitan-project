import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import { StatusBadge } from "../../components/ui/Badge";
import { IconEye, IconSearch } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { pembayaranKeUI } from "../../lib/admin";

const PER_HALAMAN = 8;
const FILTER = ["Semua", "Menunggu", "Terkonfirmasi", "Ditolak"];
const PARAM_FILTER = {
  Semua: "semua",
  Menunggu: "menunggu",
  Terkonfirmasi: "terkonfirmasi",
  Ditolak: "ditolak",
};

const KelolaPembayaran = () => {
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [jumlahData, setJumlahData] = useState({
    semua: 0,
    menunggu: 0,
    terkonfirmasi: 0,
    ditolak: 0,
  });
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [page, setPage] = useState(1);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pembayaran");
      setData((res.data.pembayaran ?? []).map(pembayaranKeUI));
      setJumlahData(
        res.data.jumlah ?? { semua: 0, menunggu: 0, terkonfirmasi: 0, ditolak: 0 }
      );
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data pembayaran."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    setPage(1);
  }, [q, filter]);

  const jumlah = useMemo(
    () => ({
      Semua: jumlahData.semua ?? 0,
      Menunggu: jumlahData.menunggu ?? 0,
      Terkonfirmasi: jumlahData.terkonfirmasi ?? 0,
      Ditolak: jumlahData.ditolak ?? 0,
    }),
    [jumlahData]
  );

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    return data.filter((p) => {
      const cocokKata =
        !kata ||
        [p.kode, p.judul, p.penulis].some((v) =>
          String(v ?? "").toLowerCase().includes(kata)
        );
      const cocokStatus =
        filter === "Semua" ||
        p.statusMentah === PARAM_FILTER[filter];
      return cocokKata && cocokStatus;
    });
  }, [data, q, filter]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Pembayaran"
        subtitle="Verifikasi bukti transfer dari penulis. Pembayaran dikonfirmasi manual, tanpa payment gateway."
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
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
                {status}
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
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Pesanan</th>
                <th className="px-5 py-3">Layanan</th>
                <th className="px-5 py-3">Jumlah</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {memuat && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat data pembayaran…
                  </td>
                </tr>
              )}
              {!memuat && tampil.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada pembayaran yang cocok.
                  </td>
                </tr>
              )}
              {!memuat &&
                tampil.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <p className="font-mono text-xs text-muted-light">{p.kode}</p>
                      <p className="mt-0.5 max-w-[280px] text-sm font-semibold leading-5 text-ink">
                        {p.judul}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-light">{p.penulis}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-ink">
                      {p.paket}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                      {p.jumlahTeks}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <StatusBadge status={p.status} dot={false} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          p.idPembayaran &&
                          navigate(`/panel/pembayaran/${p.idPembayaran}`)
                        }
                        disabled={!p.idPembayaran}
                        className="btn-outline btn-sm"
                      >
                        <IconEye className="h-4 w-4" />
                        Lihat Detail Bukti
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

export default KelolaPembayaran;
