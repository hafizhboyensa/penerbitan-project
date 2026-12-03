import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card, { CardHeader } from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { RoleBadge } from "../../components/ui/Badge";
import {
  IconChevronRight,
  IconLock,
  IconLogout,
  IconBuilding,
  IconEdit,
  IconPhone,
  IconMail,
  IconAlert,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";
import { formatShortDate, initials } from "../../lib/format";

const Profil = () => {
  const { user, logout } = useAuth();

  const [statistik, setStatistik] = useState({
    total: 0,
    terbit: 0,
    proses: 0,
    ditolak: 0,
  });

  const [memuat, setMemuat] = useState(true);
  const [bukaModalKeluar, setBukaModalKeluar] = useState(false);

  const bergabung = user?.created_at ? formatShortDate(user.created_at) : "—";

  const muatStatistik = useCallback(async () => {
    setMemuat(true);
    try {
      const res = await api.get("/penulis/profil");
      const stats = res.data.statistik ?? {};
      setStatistik({
        total: stats.total ?? 0,
        terbit: stats.terbit ?? 0,
        proses: stats.proses ?? 0,
        ditolak: stats.ditolak ?? 0,
      });
    } catch (err) {
      console.error(getErrorMessage(err, "Gagal memuat statistik."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muatStatistik();
  }, [muatStatistik]);

  return (
    <div className="space-y-6">
      {/* Profile Card */}
      <Card>
        <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-700 text-xl font-bold text-white">
                {initials(user?.nama_lengkap ?? "")}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold leading-7 text-ink">
                    {user?.nama_lengkap ?? "—"}
                  </h2>
                  <RoleBadge role={user?.role} />
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
                  {user?.email && (
                    <span className="flex items-center gap-1.5">
                      <IconMail className="h-4 w-4 shrink-0 text-muted-light" />
                      {user.email}
                    </span>
                  )}
                  {(user?.no_hp || user?.no_kontak) && (
                    <span className="flex items-center gap-1.5">
                      <IconPhone className="h-4 w-4 shrink-0 text-muted-light" />
                      {user.no_hp || user.no_kontak}
                    </span>
                  )}
                </div>

                <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-light">
                  <IconBuilding className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    {user?.institusi || "Institusi belum diisi"} · Penulis sejak {bergabung}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
              <Link to="/penulis/profil/ubah" className="btn-outline btn-sm">
                <IconEdit className="h-4 w-4" />
                Edit Profil
              </Link>
              <Link to="/penulis/profil/sandi" className="btn-outline btn-sm">
                <IconLock className="h-4 w-4" />
                Ubah Kata Sandi
              </Link>
            </div>
          </div>
        </div>
      </Card>

      {/* Recap Naskah Card */}
      <Card>
        <CardHeader
          title="Rekap Naskah"
          subtitle="Ringkasan naskah yang telah Anda ajukan."
          action={
            <Link to="/penulis/status" className="btn-ghost btn-sm">
              Lihat status
              <IconChevronRight className="h-4 w-4" />
            </Link>
          }
        />
        {memuat ? (
          <p className="px-5 pb-5 text-sm text-muted-light sm:px-6 sm:pb-6">Memuat statistik…</p>
        ) : (
          <div className="flex flex-wrap gap-3 px-5 pb-5 sm:px-6 sm:pb-6">
            <div className="min-w-[80px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-ink">{statistik.total}</p>
              <p className="mt-0.5 text-xs text-muted-light">Naskah</p>
            </div>
            <div className="min-w-[80px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-emerald-600">{statistik.terbit}</p>
              <p className="mt-0.5 text-xs text-muted-light">Terbit</p>
            </div>
            <div className="min-w-[80px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-amber-600">{statistik.proses}</p>
              <p className="mt-0.5 text-xs text-muted-light">Diproses</p>
            </div>
            <div className="min-w-[80px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-red-600">{statistik.ditolak}</p>
              <p className="mt-0.5 text-xs text-muted-light">Ditolak</p>
            </div>
          </div>
        )}
      </Card>

      {/* Menu Links */}
      <Card>
        <CardHeader title="Pengaturan" subtitle="Kelola profil dan keamanan akun." />
        <div className="divide-y divide-line px-5 pb-2 sm:px-6">
          <Link
            to="/penulis/profil/ubah"
            className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-navy-700"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <IconEdit className="h-4 w-4" />
              </span>
              <span>Ubah Profil</span>
            </div>
            <IconChevronRight className="h-5 w-5 text-muted-light" />
          </Link>
          <Link
            to="/penulis/profil/sandi"
            className="flex items-center justify-between py-3 text-sm font-medium text-ink hover:text-navy-700"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                <IconLock className="h-4 w-4" />
              </span>
              <span>Ubah Kata Sandi</span>
            </div>
            <IconChevronRight className="h-5 w-5 text-muted-light" />
          </Link>
        </div>
      </Card>

      {/* Logout Button */}
      <Card className="border-red-200 bg-red-50/30">
        <div className="px-5 py-5 sm:px-6">
          <button
            type="button"
            onClick={() => setBukaModalKeluar(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <IconLogout className="h-4 w-4" />
            Keluar dari Akun
          </button>
        </div>
      </Card>

      {/* Modal Konfirmasi Logout */}
      <Modal
        open={bukaModalKeluar}
        onClose={() => setBukaModalKeluar(false)}
        title="Konfirmasi Keluar"
        size="sm"
        footer={
          <div className="flex w-full items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setBukaModalKeluar(false)}
              className="btn-outline"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                setBukaModalKeluar(false);
                logout();
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              <IconLogout className="h-4 w-4" />
              Ya, Keluar
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-4 py-2">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <IconAlert className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              Apakah Anda yakin ingin keluar dari akun ini?
            </p>
            <p className="text-xs text-muted-light">
              Anda perlu masuk kembali dengan email dan kata sandi untuk mengakses halaman penulis.
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Profil;
