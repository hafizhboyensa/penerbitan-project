import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { firstName, formatLongDate, greeting } from "../../lib/format";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import BarChart from "../../components/ui/BarChart";
import { IconBook, IconRefresh, IconUsers } from "../../components/icons";
import StatGrid from "./sections/StatGrid";
import AktivitasTerbaru from "./sections/AktivitasTerbaru";
import api, { getErrorMessage } from "../../lib/api";
import { aktivitasKeUI, distribusiKeUI, trenKeUI } from "../../lib/admin";

const KOSONG = {
  statistik: {
    total_penulis: 0,
    total_naskah: 0,
    pembayaran_menunggu: 0,
    total_terbit: 0,
  },
  distribusi: [],
  tren: [],
  aktivitas: [],
};

const DashboardSuperAdmin = () => {
  const { user } = useAuth();
  const [ringkasan, setRingkasan] = useState(KOSONG);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/ringkasan");
      setRingkasan({
        statistik: res.data.statistik ?? KOSONG.statistik,
        distribusi: distribusiKeUI(res.data.distribusi_status ?? []),
        tren: trenKeUI(res.data.tren_bulanan ?? []),
        aktivitas: aktivitasKeUI(res.data.aktivitas_terbaru ?? []),
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat ringkasan dashboard."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const { statistik, distribusi, tren, aktivitas } = ringkasan;

  const stats = useMemo(
    () => [
      {
        label: "Total Penulis",
        value: statistik.total_penulis,
        hint: "Akun penulis terdaftar",
        icon: "users",
        tone: "blue",
      },
      {
        label: "Total Naskah",
        value: statistik.total_naskah,
        hint: "Seluruh naskah aktif",
        icon: "book",
        tone: "slate",
      },
      {
        label: "Pembayaran Menunggu",
        value: statistik.pembayaran_menunggu,
        hint: "Perlu dikonfirmasi",
        icon: "wallet",
        tone: "amber",
      },
      {
        label: "Naskah Terbit",
        value: statistik.total_terbit,
        hint: "Sudah berstatus Terbit",
        icon: "check",
        tone: "green",
      },
    ],
    [statistik]
  );

  const totalNaskah = useMemo(
    () => distribusi.reduce((jumlah, item) => jumlah + item.value, 0),
    [distribusi]
  );

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard Super Admin"
        subtitle={`${greeting()}, ${firstName(user?.nama_lengkap)}. ${formatLongDate()}.`}
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={muat}
              disabled={memuat}
              className="btn-outline"
            >
              <IconRefresh className="h-4 w-4" />
              Muat Ulang
            </button>
            <Link to="/panel/pengguna" className="btn-outline">
              <IconUsers className="h-4 w-4" />
              Kelola Pengguna
            </Link>
            <Link to="/panel/naskah" className="btn-primary">
              <IconBook className="h-4 w-4" />
              Kelola Naskah
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <StatGrid items={stats} columns={4} />

      <div className="grid gap-6 xl:grid-cols-2">
        <BarChart
          data={tren}
          max={Math.max(4, ...tren.map((t) => t.nilai))}
          title="Tren Naskah Masuk per Bulan"
          subtitle="6 bulan terakhir"
        />

        <Card>
          <CardHeader title="Komposisi Naskah per Status" subtitle="Seluruh naskah saat ini" />
          <div className="flex flex-col items-center gap-6 px-6 py-5 sm:flex-row">
            {memuat ? (
              <p className="w-full py-10 text-center text-sm text-muted-light">
                Memuat diagram…
              </p>
            ) : distribusi.length === 0 ? (
              <p className="w-full py-10 text-center text-sm text-muted-light">
                Belum ada naskah.
              </p>
            ) : (
              <>
                <DonutChart
                  data={distribusi}
                  total={totalNaskah}
                  centerLabel="Total naskah"
                />
                <DonutLegend data={distribusi} />
              </>
            )}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <AktivitasTerbaru data={aktivitas} />
        <Card>
          <CardHeader
            title="Perlu Perhatian"
            subtitle="Ringkasan pekerjaan yang menunggu tindakan"
          />
          <ul className="divide-y divide-line">
            <li className="flex items-start justify-between gap-4 px-6 py-4">
              <div>
                <p className="text-sm font-semibold text-ink">Pembayaran menunggu</p>
                <p className="mt-0.5 text-xs text-muted-light">
                  Bukti transfer yang belum diverifikasi
                </p>
              </div>
              <Link
                to="/panel/pembayaran"
                className="btn-outline btn-sm shrink-0"
              >
                {statistik.pembayaran_menunggu} pesanan
              </Link>
            </li>
            <li className="flex items-start justify-between gap-4 px-6 py-4">
              <div>
                <p className="text-sm font-semibold text-ink">Naskah belum terbit</p>
                <p className="mt-0.5 text-xs text-muted-light">
                  Masih berjalan pada alur penerbitan
                </p>
              </div>
              <Link to="/panel/naskah" className="btn-outline btn-sm shrink-0">
                {Math.max(statistik.total_naskah - statistik.total_terbit, 0)} naskah
              </Link>
            </li>
            <li className="flex items-start justify-between gap-4 px-6 py-4">
              <div>
                <p className="text-sm font-semibold text-ink">Akun pengguna</p>
                <p className="mt-0.5 text-xs text-muted-light">
                  Kelola peran dan status akun
                </p>
              </div>
              <Link to="/panel/pengguna" className="btn-outline btn-sm shrink-0">
                {statistik.total_penulis} penulis
              </Link>
            </li>
          </ul>
        </Card>
      </div>
    </div>
  );
};

export default DashboardSuperAdmin;
