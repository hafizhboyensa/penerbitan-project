import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import {
  IconCheckCircle,
  IconChevronDown,
  IconChevronUp,
  IconEdit,
  IconEye,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { layananKeUI } from "../../lib/admin";
import { formatRupiah as rupiah } from "../../lib/format";

// Deskripsi di tabel dipotong: maks 8 kata, ditambah "…" bila lebih panjang.
const potongDeskripsi = (teks) => {
  const kata = (teks ?? "").trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "—";
  return kata.length > 8 ? `${kata.slice(0, 8).join(" ")}…` : kata.join(" ");
};

const LayananPenerbitan = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [pesan, setPesan] = useState(() => location.state?.pesan ?? "");

  const [hapus, setHapus] = useState(null);
  const [konfirmasiStatus, setKonfirmasiStatus] = useState(null);
  const [memproses, setMemproses] = useState(false);

  // Pesan sukses dari halaman form: tampilkan sekali, lalu bersihkan state.
  useEffect(() => {
    if (location.state?.pesan) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/layanan");
      setData((res.data.layanan ?? []).map(layananKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat layanan."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    if (!kata) return data;
    return data.filter(
      (s) =>
        s.nama.toLowerCase().includes(kata) || s.deskripsi.toLowerCase().includes(kata)
    );
  }, [data, q]);

  const ubahStatus = async () => {
    const item = konfirmasiStatus;
    if (!item || memproses) return;
    setMemproses(true);
    setError("");
    try {
      await api.patch(`/admin/layanan/${item.id}/status`, { aktif: !item.aktif });
      setPesan(`Layanan “${item.nama}” ${item.aktif ? "dinonaktifkan" : "diaktifkan"}.`);
      setKonfirmasiStatus(null);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengubah status layanan."));
      setKonfirmasiStatus(null);
    } finally {
      setMemproses(false);
    }
  };

  const geser = async (item, arah) => {
    if (memproses) return;
    setMemproses(true);
    setError("");
    try {
      const res = await api.patch(`/admin/layanan/${item.id}/urutan`, { arah });
      setData((res.data.layanan ?? []).map(layananKeUI));
      setPesan(`Urutan layanan “${item.nama}” diperbarui.`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengubah urutan layanan."));
    } finally {
      setMemproses(false);
    }
  };

  // Posisi dalam daftar lengkap (bukan hasil saring) agar tombol geser
  // selalu menukar dengan tetangga global yang benar.
  const posisiGlobal = (id) => data.findIndex((item) => item.id === id);

  const hapusLayanan = async () => {
    if (!hapus || memproses) return;
    setMemproses(true);
    setError("");
    try {
      await api.delete(`/admin/layanan/${hapus.id}`);
      setPesan(`Layanan “${hapus.nama}” berhasil dihapus.`);
      setHapus(null);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menghapus layanan."));
      setHapus(null);
    } finally {
      setMemproses(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Layanan Penerbitan"
        subtitle="Master data jenis layanan beserta biayanya."
        action={
          <Link to="/panel/layanan/tambah" className="btn-primary">
            <IconPlus className="h-4 w-4" />
            Tambah Layanan
          </Link>
        }
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm leading-6 text-amber-900">
        Layanan yang sudah dipakai naskah hanya dapat dinonaktifkan, tidak dapat dihapus.
        Perubahan biaya tidak mengubah tagihan pesanan yang sudah dibuat.
      </div>

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau deskripsi layanan…"
              aria-label="Cari layanan"
              className="input pl-9"
            />
          </div>
          <p className="text-sm text-muted-light">{hasil.length} layanan</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="w-36 px-5 py-3">Urutan</th>
                <th className="px-5 py-3">Nama Layanan</th>
                <th className="px-5 py-3">Deskripsi</th>
                <th className="px-5 py-3">Biaya</th>
                <th className="px-5 py-3">Dipakai</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {memuat && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat layanan…
                  </td>
                </tr>
              )}
              {!memuat && hasil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Layanan tidak ditemukan.
                  </td>
                </tr>
              )}
              {!memuat &&
                hasil.map((s) => (
                  <tr
                    key={s.id}
                    className={`hover:bg-slate-50/60 ${s.aktif ? "" : "opacity-60"}`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy-700 text-xs font-semibold text-white">
                          {posisiGlobal(s.id) + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => geser(s, "naik")}
                          disabled={memproses || posisiGlobal(s.id) === 0}
                          title="Naikkan urutan"
                          aria-label={`Naikkan ${s.nama}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-slate-100 hover:text-navy-700 disabled:text-slate-300 disabled:hover:bg-transparent"
                        >
                          <IconChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => geser(s, "turun")}
                          disabled={memproses || posisiGlobal(s.id) === data.length - 1}
                          title="Turunkan urutan"
                          aria-label={`Turunkan ${s.nama}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-muted transition hover:bg-slate-100 hover:text-navy-700 disabled:text-slate-300 disabled:hover:bg-transparent"
                        >
                          <IconChevronDown className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                      {s.nama}
                      {s.bestseller && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                          HOT SALE
                        </span>
                      )}
                    </td>
                    <td className="max-w-[360px] px-5 py-4 text-sm leading-6 text-muted">
                      {potongDeskripsi(s.deskripsi)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                      {rupiah(s.biaya)}
                      {s.satuan === "bab" && (
                        <span className="block text-xs font-normal text-muted-light">
                          per bab
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {s.dipakai} naskah
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link to={`/panel/layanan/${s.id}`} className="btn-outline btn-sm">
                          <IconEye className="h-4 w-4" />
                          Detail
                        </Link>
                        <Link to={`/panel/layanan/${s.id}/edit`} className="btn-outline btn-sm">
                          <IconEdit className="h-4 w-4" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setKonfirmasiStatus(s)}
                          disabled={memproses}
                          className="btn-outline btn-sm"
                        >
                          {s.aktif ? (
                            <>
                              <IconX className="h-4 w-4" />
                              Nonaktifkan
                            </>
                          ) : (
                            <>
                              <IconCheckCircle className="h-4 w-4" />
                              Aktifkan
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setHapus(s)}
                          disabled={s.dipakai > 0}
                          title={
                            s.dipakai > 0
                              ? "Layanan yang sudah dipakai tidak dapat dihapus."
                              : "Hapus layanan"
                          }
                          className="btn-outline btn-sm text-red-600 disabled:text-slate-300"
                        >
                          <IconTrash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(hapus)}
        onClose={() => setHapus(null)}
        title="Hapus Layanan"
        subtitle={hapus?.nama}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHapus(null)} className="btn-outline">
              Batal
            </button>
            <button
              type="button"
              onClick={hapusLayanan}
              disabled={memproses}
              className="btn-danger"
            >
              {memproses ? "Menghapus…" : "Hapus Layanan"}
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Layanan ini belum dipakai naskah mana pun. Setelah dihapus, layanan tidak lagi
          muncul pada pilihan paket penulis.
        </p>
      </Modal>

      <Modal
        open={Boolean(konfirmasiStatus)}
        onClose={() => !memproses && setKonfirmasiStatus(null)}
        title={konfirmasiStatus?.aktif ? "Nonaktifkan Layanan" : "Aktifkan Layanan"}
        subtitle={konfirmasiStatus?.nama}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setKonfirmasiStatus(null)}
              className="btn-outline"
              disabled={memproses}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={ubahStatus}
              disabled={memproses}
              className="btn-primary"
            >
              {memproses
                ? "Memproses…"
                : konfirmasiStatus?.aktif
                  ? "Ya, Nonaktifkan"
                  : "Ya, Aktifkan"}
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          {konfirmasiStatus?.aktif
            ? "Layanan ini akan dinonaktifkan dan tidak lagi muncul pada pilihan paket penulis. Pesanan yang sudah dibuat tidak berubah."
            : "Layanan ini akan diaktifkan dan kembali muncul pada pilihan paket penulis."}
        </p>
      </Modal>
    </div>
  );
};

export default LayananPenerbitan;
