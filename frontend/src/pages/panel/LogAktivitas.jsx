import { useCallback, useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import Dropdown from "../../components/ui/Dropdown";
import Badge from "../../components/ui/Badge";
import { IconAlert, IconRefresh, IconSearch } from "../../components/icons";
import { initials, roleLabel } from "../../lib/format";
import api, { getErrorMessage } from "../../lib/api";
import { logKeUI } from "../../lib/admin";

const PER_HALAMAN = 10;

const AKSI_VARIANTS = {
  "Buat Pesanan": "blue",
  Login: "blue",
  "Konfirmasi Pembayaran": "blue",
  "Ubah Pengaturan": "blue",
  "Tolak Pembayaran": "blue",
  "Perbarui Status": "blue",
  "Tandai Revisi": "blue",
  "Tambah Pengguna": "blue",
  "Ubah Layanan": "blue",
  "Kirim Notifikasi": "blue",
  "Unggah Revisi": "blue",
  "Nonaktifkan Layanan": "blue",
  // "Buat Pesanan": "blue",
  // Login: "slate",
  // "Konfirmasi Pembayaran": "green",
  // "Ubah Pengaturan": "violet",
  // "Tolak Pembayaran": "red",
  // "Perbarui Status": "orange",
  // "Tandai Revisi": "amber",
  // "Tambah Pengguna": "teal",
  // "Ubah Layanan": "violet",
  // "Kirim Notifikasi": "blue",
  // "Unggah Revisi": "amber",
  // "Nonaktifkan Layanan": "slate",
};

const LogAktivitas = () => {
  const [data, setData] = useState([]);
  const [opsiAksi, setOpsiAksi] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("Semua role");
  const [aksi, setAksi] = useState("Semua aksi");
  const [page, setPage] = useState(1);

  const muat = useCallback(
    async (signal) => {
      setMemuat(true);
      setError("");
      try {
        const res = await api.get("/admin/log", {
          params: {
            q: q.trim() || undefined,
            role: role === "Semua role" ? undefined : role,
            aksi: aksi === "Semua aksi" ? undefined : aksi,
          },
          signal,
        });
        setData((res.data.log ?? []).map(logKeUI));
        setOpsiAksi(res.data.opsi_aksi ?? []);
      } catch (err) {
        if (err?.code === "ERR_CANCELED") return;
        setError(getErrorMessage(err, "Gagal memuat log aktivitas."));
      } finally {
        if (!signal?.aborted) setMemuat(false);
      }
    },
    [q, role, aksi]
  );

  useEffect(() => {
    const controller = new AbortController();
    const jeda = setTimeout(() => muat(controller.signal), 250);
    return () => {
      clearTimeout(jeda);
      controller.abort();
    };
  }, [muat]);

  useEffect(() => {
    setPage(1);
  }, [q, role, aksi]);

  const daftarAksi = useMemo(() => ["Semua aksi", ...opsiAksi], [opsiAksi]);

  const hasil = data;

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Log Aktivitas"
        subtitle="Jejak audit seluruh aktivitas penulis, admin, dan super admin. Data hanya dapat dibaca."
      />

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4">
        <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
        <div>
          <p className="text-sm font-semibold text-blue-900">Log tidak dapat diubah</p>
          <p className="mt-1 text-sm leading-6 text-blue-900">
            Catatan aktivitas disimpan otomatis oleh sistem dan tidak dapat diedit atau
            dihapus dari panel. Hubungi pengembang bila perlu pembersihan data.
          </p>
        </div>
      </div>

      <Card>
        <div className="grid gap-3 px-5 py-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari aktivitas…"
              aria-label="Cari aktivitas"
              className="input pl-9"
            />
          </div>
          <Dropdown
            id="log-role"
            ariaLabel="Filter role"
            value={role}
            onChange={setRole}
            options={[
              { value: "Semua role", label: "Semua role" },
              { value: "penulis", label: "Penulis" },
              { value: "admin", label: "Admin" },
              { value: "super_admin", label: "Super Admin" },
            ]}
            className="w-full"
          />
          <Dropdown
            id="log-aksi"
            ariaLabel="Filter aksi"
            value={aksi}
            onChange={setAksi}
            options={daftarAksi}
            className="w-full"
          />
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="card-title">Riwayat Aktivitas</h2>
            <p className="card-subtitle">
              {memuat ? "Memuat catatan…" : `${hasil.length} catatan ditemukan`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => muat()}
            disabled={memuat}
            className="btn-outline btn-sm"
          >
            <IconRefresh className="h-4 w-4" />
            Muat ulang
          </button>
        </div>

        {error && (
          <p className="border-b border-line px-5 py-3 text-sm text-red-700">{error}</p>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Waktu</th>
                <th className="px-5 py-3">Pengguna</th>
                <th className="px-5 py-3">Aksi</th>
                <th className="px-5 py-3">Objek Terkait</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {memuat && (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat log aktivitas…
                  </td>
                </tr>
              )}
              {!memuat && tampil.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada aktivitas yang cocok.
                  </td>
                </tr>
              )}
              {!memuat &&
                tampil.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-4">
                    <p className="text-sm font-medium text-ink">{l.tanggal}</p>
                    <p className="text-xs text-muted-light">{l.jam}</p>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            l.role === "penulis"
                              ? "bg-navy-700 text-white"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {initials(l.pengguna)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {l.pengguna}
                          </p>
                          <p className="truncate text-xs text-muted-light">
                            {roleLabel(l.role)}
                          </p>
                        </div>
                      </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <Badge variant={AKSI_VARIANTS[l.aksi] ?? "blue"} dot={false}>
                      {l.aksi}
                    </Badge>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-mono text-xs text-navy-700">{l.objek}</p>
                    <p className="mt-0.5 max-w-[280px] truncate text-xs text-muted-light">
                      {l.detail}
                    </p>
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

export default LogAktivitas;
