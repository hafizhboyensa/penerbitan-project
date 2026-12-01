import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import { RoleBadge } from "../../components/ui/Badge";
import {
  IconChevronRight,
  IconLock,
  IconLogout,
  IconMapPin,
  IconUser,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import api, { getErrorMessage } from "../../lib/api";
import { formatShortDate, initials } from "../../lib/format";

const InfoRow = ({ label, value }) => (
  <div className="flex flex-col gap-1 border-b border-line py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
    <dt className="text-sm text-muted-light">{label}</dt>
    <dd className="break-words text-sm font-medium text-ink sm:text-right">{value || "—"}</dd>
  </div>
);

const Profil = () => {
  const { user, logout } = useAuth();

  const [statistik, setStatistik] = useState({
    total: 0,
    terbit: 0,
    proses: 0,
  });

  const [memuat, setMemuat] = useState(true);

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

  const handleLogout = () => {
    if (window.confirm("Keluar dari akun?")) {
      logout();
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Profil Saya" subtitle="Data pribadi dan riwayat naskah." />

      {/* Profile Card */}
      <Card>
        <CardHeader title="Informasi Akun" subtitle="Data pribadi Anda." />
        <div className="px-5 pb-5 sm:px-6 sm:pb-6">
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
              <p className="mt-1 break-words text-sm text-muted">{user?.email ?? "—"}</p>
              <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-light">
                <IconMapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {user?.institusi || "Institusi belum diisi"} · Penulis sejak {bergabung}
                </span>
              </p>
            </div>
          </div>

          <dl className="mt-5 border-t border-line pt-2">
            <InfoRow label="Nama Lengkap" value={user?.nama_lengkap} />
            <InfoRow label="Email" value={user?.email} />
            <InfoRow label="Nomor WhatsApp" value={user?.no_kontak} />
            <InfoRow label="Institusi" value={user?.institusi || "—"} />
          </dl>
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
          <div className="flex gap-3 px-5 pb-5 sm:px-6 sm:pb-6">
            <div className="min-w-[88px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-ink">{statistik.total}</p>
              <p className="mt-0.5 text-xs text-muted-light">Naskah</p>
            </div>
            <div className="min-w-[88px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-emerald-600">{statistik.terbit}</p>
              <p className="mt-0.5 text-xs text-muted-light">Terbit</p>
            </div>
            <div className="min-w-[88px] flex-1 rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-amber-600">{statistik.proses}</p>
              <p className="mt-0.5 text-xs text-muted-light">Diproses</p>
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
                <IconUser className="h-4 w-4" />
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
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
          >
            <IconLogout className="h-4 w-4" />
            Keluar dari Akun
          </button>
        </div>
      </Card>
    </div>
  );
};

export default Profil;
