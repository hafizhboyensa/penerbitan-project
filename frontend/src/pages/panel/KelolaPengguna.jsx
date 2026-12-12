import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../../lib/api";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Pagination from "../../components/ui/Pagination";
import Dropdown from "../../components/ui/Dropdown";
import { StatusBadge } from "../../components/ui/Badge";
import { IconEdit, IconEye, IconPlus, IconSearch } from "../../components/icons";
import { initials, roleLabel } from "../../lib/format";
import { penggunaKeUI } from "../../lib/admin";

const PER_HALAMAN = 8;

const CHIP = [
  { value: "semua", label: "Semua" },
  { value: "penulis", label: "Penulis" },
  { value: "admin", label: "Admin" },
  { value: "super_admin", label: "Super Admin" },
];

const KelolaPengguna = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pesan] = useState(() => location.state?.pesan ?? "");

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [page, setPage] = useState(1);

  // Pesan sukses dari halaman edit: tampilkan sekali, lalu bersihkan state.
  useEffect(() => {
    if (location.state?.pesan) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const muat = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/pengguna");
      setUsers((res.data.pengguna ?? []).map(penggunaKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat daftar pengguna."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    setPage(1);
  }, [q, roleFilter, statusFilter]);

  const jumlah = useMemo(
    () => ({
      semua: users.length,
      penulis: users.filter((u) => u.role === "penulis").length,
      admin: users.filter((u) => u.role === "admin").length,
      super_admin: users.filter((u) => u.role === "super_admin").length,
    }),
    [users]
  );

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    return users.filter((u) => {
      const cocokKata =
        !kata ||
        [u.nama_lengkap, u.email, u.no_kontak].some((v) =>
          String(v ?? "").toLowerCase().includes(kata)
        );
      const cocokRole = roleFilter === "semua" || u.role === roleFilter;
      const cocokStatus = statusFilter === "semua" || u.status === statusFilter;
      return cocokKata && cocokRole && cocokStatus;
    });
  }, [users, q, roleFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(hasil.length / PER_HALAMAN));
  const halaman = Math.min(page, totalPages);
  const mulai = (halaman - 1) * PER_HALAMAN;
  const tampil = hasil.slice(mulai, mulai + PER_HALAMAN);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Pengguna"
        subtitle="Pantau akun penulis, admin, dan super admin. Ubah peran atau status akun (khusus super admin)."
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/pengguna/tambah")}
            className="btn-primary"
            disabled={loading}
          >
            <IconPlus className="h-4 w-4" />
            Tambah Pengguna
          </button>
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

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama, email, atau no. kontak…"
              aria-label="Cari pengguna"
              className="input pl-9"
            />
          </div>
          <Dropdown
            id="pengguna-role"
            ariaLabel="Filter role"
            value={roleFilter}
            onChange={setRoleFilter}
            options={[
              { value: "semua", label: "Semua role" },
              { value: "penulis", label: "Penulis" },
              { value: "admin", label: "Admin" },
              { value: "super_admin", label: "Super Admin" },
            ]}
            className="w-full sm:w-44"
          />
          <Dropdown
            id="pengguna-status"
            ariaLabel="Filter status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: "semua", label: "Semua status" },
              { value: "Aktif", label: "Aktif" },
              { value: "Nonaktif", label: "Nonaktif" },
            ]}
            className="w-full sm:w-40"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto border-t border-line px-5 py-3">
          {CHIP.map((chip) => {
            const aktif = roleFilter === chip.value;
            return (
              <button
                key={chip.value}
                type="button"
                onClick={() => setRoleFilter(chip.value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                  aktif
                    ? "border-navy-700 bg-navy-700 text-white"
                    : "border-line bg-white text-muted hover:border-slate-300 hover:text-navy-700"
                }`}
              >
                {chip.label}
                <span
                  className={`rounded-full px-1.5 text-xs font-semibold ${
                    aktif ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {jumlah[chip.value] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <Card>
        {error && (
          <div className="border-b border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Nama</th>
                <th className="px-5 py-3">No. Kontak</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat data pengguna…
                  </td>
                </tr>
              )}
              {!loading && tampil.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada pengguna yang cocok.
                  </td>
                </tr>
              )}
              {!loading &&
                tampil.map((u) => (
                  <tr key={u.id_pengguna} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            u.role === "penulis"
                              ? "bg-navy-700 text-white"
                              : "bg-amber-100 text-amber-700"
                          }`}
                        >
                          {initials(u.nama_lengkap)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {u.nama_lengkap}
                          </p>
                          <p className="truncate text-xs text-muted-light">
                            {roleLabel(u.role)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {u.no_kontak || "—"}
                    </td>
                    <td className="px-5 py-4 text-sm text-ink">
                      {u.email}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        status={u.status}
                        variant={u.status === "Aktif" ? "blue" : "red"}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          to={`/panel/pengguna/${u.id_pengguna}`}
                          className="btn-outline btn-sm"
                        >
                          <IconEye className="h-4 w-4" />
                          Detail
                        </Link>
                        <Link
                          to={`/panel/pengguna/${u.id_pengguna}/edit`}
                          className="btn-outline btn-sm"
                        >
                          <IconEdit className="h-4 w-4" />
                          Edit
                        </Link>
                      </div>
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

export default KelolaPengguna;
