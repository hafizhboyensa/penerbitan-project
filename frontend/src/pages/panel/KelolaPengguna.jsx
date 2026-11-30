import { useEffect, useMemo, useState } from "react";
import api, { getErrorMessage } from "../../lib/api";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import Pagination from "../../components/ui/Pagination";
import { RoleBadge, StatusBadge } from "../../components/ui/Badge";
import { IconEye, IconPlus, IconSearch } from "../../components/icons";
import { formatShortDate, initials } from "../../lib/format";

const PER_HALAMAN = 8;

const CHIP = [
  { value: "semua", label: "Semua" },
  { value: "penulis", label: "Penulis" },
  { value: "admin", label: "Admin" },
  { value: "super_admin", label: "Super Admin" },
];

const FORM_KOSONG = { nama_lengkap: "", email: "", no_kontak: "", role: "penulis" };

const KelolaPengguna = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("semua");
  const [statusFilter, setStatusFilter] = useState("semua");
  const [page, setPage] = useState(1);

  const [modal, setModal] = useState(null); // { mode: "tambah" } | { mode: "detail", user }
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");
  const [edit, setEdit] = useState({ role: "penulis", status: "Aktif" });

  useEffect(() => {
    let aktif = true;
    api
      .get("/admin/users")
      .then((res) => {
        if (!aktif) return;
        setUsers(res.data.map((u) => ({ ...u, status: "Aktif" })));
      })
      .catch((err) => aktif && setError(getErrorMessage(err, "Gagal memuat daftar pengguna.")))
      .finally(() => aktif && setLoading(false));
    return () => {
      aktif = false;
    };
  }, []);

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

  const bukaTambah = () => {
    setForm(FORM_KOSONG);
    setFormError("");
    setPesan("");
    setModal({ mode: "tambah" });
  };

  const bukaDetail = (user) => {
    setEdit({ role: user.role, status: user.status });
    setFormError("");
    setPesan("");
    setModal({ mode: "detail", user });
  };

  const simpanTambah = (e) => {
    e.preventDefault();
    if (!form.nama_lengkap.trim() || !form.email.trim()) {
      setFormError("Nama lengkap dan email wajib diisi.");
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === form.email.trim().toLowerCase())) {
      setFormError("Email sudah digunakan pengguna lain.");
      return;
    }
    setUsers((prev) => [
      {
        id_pengguna: `lokal-${Date.now()}`,
        nama_lengkap: form.nama_lengkap.trim(),
        email: form.email.trim(),
        no_kontak: form.no_kontak.trim(),
        role: form.role,
        status: "Aktif",
        created_at: new Date().toISOString(),
      },
      ...prev,
    ]);
    setModal(null);
    setPesan("Pengguna baru ditambahkan. Data hanya tersimpan pada sesi ini.");
  };

  const simpanDetail = (e) => {
    e.preventDefault();
    setUsers((prev) =>
      prev.map((u) =>
        u.id_pengguna === modal.user.id_pengguna ? { ...u, ...edit } : u
      )
    );
    setModal(null);
    setPesan("Perubahan pengguna disimpan pada sesi ini.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kelola Pengguna"
        subtitle="Tambah, ubah, dan atur status akun penulis, admin, dan super admin."
        action={
          <button type="button" onClick={bukaTambah} className="btn-primary">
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
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            aria-label="Filter role"
            className="input w-full sm:w-44"
          >
            <option value="semua">Semua role</option>
            <option value="penulis">Penulis</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className="input w-full sm:w-40"
          >
            <option value="semua">Semua status</option>
            <option value="Aktif">Aktif</option>
            <option value="Nonaktif">Nonaktif</option>
          </select>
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
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Dibuat</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat data pengguna…
                  </td>
                </tr>
              )}
              {!loading && tampil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Tidak ada pengguna yang cocok.
                  </td>
                </tr>
              )}
              {!loading &&
                tampil.map((u) => (
                  <tr key={u.id_pengguna} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-700">
                          {initials(u.nama_lengkap)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-ink">
                            {u.nama_lengkap}
                          </p>
                          <p className="truncate text-xs text-muted-light">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {u.no_kontak || "—"}
                    </td>
                    <td className="px-5 py-4">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={u.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {u.created_at ? formatShortDate(u.created_at) : "—"}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => bukaDetail(u)}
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
        open={modal?.mode === "tambah"}
        onClose={() => setModal(null)}
        title="Tambah Pengguna"
        subtitle="Data disimpan pada sesi ini; endpoint tambah pengguna belum tersedia."
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="btn-ghost">
              Batal
            </button>
            <button type="submit" form="form-tambah-pengguna" className="btn-primary">
              Simpan Pengguna
            </button>
          </div>
        }
      >
        <form id="form-tambah-pengguna" onSubmit={simpanTambah} className="space-y-4">
          <div>
            <label htmlFor="tambah-nama" className="label">
              Nama Lengkap
            </label>
            <input
              id="tambah-nama"
              className="input"
              value={form.nama_lengkap}
              onChange={(e) => setForm({ ...form, nama_lengkap: e.target.value })}
              placeholder="Nama lengkap pengguna"
            />
          </div>
          <div>
            <label htmlFor="tambah-email" className="label">
              Email
            </label>
            <input
              id="tambah-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="nama@contoh.com"
            />
          </div>
          <div>
            <label htmlFor="tambah-kontak" className="label">
              Nomor WhatsApp
            </label>
            <input
              id="tambah-kontak"
              className="input"
              value={form.no_kontak}
              onChange={(e) => setForm({ ...form, no_kontak: e.target.value })}
              placeholder="08xxxxxxxxxx"
            />
          </div>
          <div>
            <label htmlFor="tambah-role" className="label">
              Role
            </label>
            <select
              id="tambah-role"
              className="input"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="penulis">Penulis</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}
        </form>
      </Modal>

      <Modal
        open={modal?.mode === "detail"}
        onClose={() => setModal(null)}
        title={modal?.user?.nama_lengkap}
        subtitle={modal?.user?.email}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="btn-ghost">
              Tutup
            </button>
            <button type="submit" form="form-detail-pengguna" className="btn-primary">
              Simpan Perubahan
            </button>
          </div>
        }
      >
        {modal?.user && (
          <form id="form-detail-pengguna" onSubmit={simpanDetail} className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-line bg-slate-50/70 px-4 py-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-sm font-semibold text-amber-700">
                {initials(modal.user.nama_lengkap)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink">
                  {modal.user.nama_lengkap}
                </p>
                <p className="truncate text-xs text-muted-light">{modal.user.no_kontak || "—"}</p>
              </div>
            </div>

            <div>
              <label htmlFor="detail-role" className="label">
                Role
              </label>
              <select
                id="detail-role"
                className="input"
                value={edit.role}
                onChange={(e) => setEdit({ ...edit, role: e.target.value })}
              >
                <option value="penulis">Penulis</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            <div>
              <label htmlFor="detail-status" className="label">
                Status Akun
              </label>
              <select
                id="detail-status"
                className="input"
                value={edit.status}
                onChange={(e) => setEdit({ ...edit, status: e.target.value })}
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>

            <p className="field-hint">
              Dibuat: {modal.user.created_at ? formatShortDate(modal.user.created_at) : "—"}
            </p>
          </form>
        )}
      </Modal>
    </div>
  );
};

export default KelolaPengguna;
