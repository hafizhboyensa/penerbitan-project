import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { firstName, formatLongDate, greeting } from "../../lib/format";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import BarChart from "../../components/ui/BarChart";
import { IconInbox, IconRefresh } from "../../components/icons";
import StatGrid from "./sections/StatGrid";
import NaskahTable from "./sections/NaskahTable";
import api, { getErrorMessage } from "../../lib/api";
import { distribusiKeUI, naskahKeUI, trenKeUI } from "../../lib/admin";

const WARNA_PAKET = ["#F59E0B", "#0284C7", "#059669", "#C026D3", "#0891B2", "#1E3A5F"];

const DashboardAdmin = () => {
  const { user } = useAuth();
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [statistik, setStatistik] = useState({
    total_penulis: 0,
    total_naskah: 0,
    pembayaran_menunggu: 0,
    total_terbit: 0,
  });
  const [distribusi, setDistribusi] = useState([]);
  const [tren, setTren] = useState([]);
  const [naskah, setNaskah] = useState([]);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resRingkasan, resNaskah] = await Promise.all([
        api.get("/admin/ringkasan"),
        api.get("/admin/naskah"),
      ]);
      setStatistik(resRingkasan.data.statistik ?? statistik);
      setDistribusi(distribusiKeUI(resRingkasan.data.distribusi_status ?? []));
      setTren(trenKeUI(resRingkasan.data.tren_bulanan ?? []));
      setNaskah((resNaskah.data.naskah ?? []).map(naskahKeUI).slice(0, 5));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat ringkasan dashboard."));
    } finally {
      setMemuat(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const stats = useMemo(
    () => [
      {
        label: "Total Naskah",
        value: statistik.total_naskah,
        hint: "Seluruh naskah aktif",
        icon: "inbox",
        tone: "blue",
      },
      {
        label: "Pembayaran Menunggu",
        value: statistik.pembayaran_menunggu,
        hint: "Perlu dikonfirmasi",
        icon: "wallet",
        tone: "amber",
      },
      {
        label: "Dalam Proses",
        value: Math.max(
          statistik.total_naskah - statistik.total_terbit - statistik.pembayaran_menunggu,
          0
        ),
        hint: "Sudah diverifikasi, belum terbit",
        icon: "clock",
        tone: "violet",
      },
      {
        label: "Naskah Terbit",
        value: statistik.total_terbit,
        hint: "Sudah berstatus Terbit",
        icon: "book",
        tone: "green",
      },
      {
        label: "Total Penulis",
        value: statistik.total_penulis,
        hint: "Akun penulis terdaftar",
        icon: "users",
        tone: "slate",
      },
    ],
    [statistik]
  );

  const distribusiPaket = useMemo(() => {
    const peta = new Map();
    naskah.forEach((n) => {
      if (!n.paket || n.paket === "—") return;
      peta.set(n.paket, (peta.get(n.paket) ?? 0) + 1);
    });
    return Array.from(peta.entries()).map(([label, value], index) => ({
      label,
      value,
      color: WARNA_PAKET[index % WARNA_PAKET.length],
    }));
  }, [naskah]);

  const totalNaskah = distribusi.reduce((jumlah, item) => jumlah + item.value, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard Admin"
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
            <Link to="/panel/naskah" className="btn-primary">
              <IconInbox className="h-4 w-4" />
              Buka Naskah Masuk
            </Link>
          </div>
        }
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <StatGrid items={stats} />

      <BarChart data={tren} max={Math.max(4, ...tren.map((t) => t.nilai))} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Distribusi Status" subtitle="Seluruh naskah saat ini" />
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

        <Card>
          <CardHeader
            title="Distribusi Pesanan per Paket"
            subtitle="Berdasarkan 5 pesanan terbaru"
          />
          <div className="flex flex-col items-center gap-6 px-6 py-5 sm:flex-row">
            {memuat ? (
              <p className="w-full py-10 text-center text-sm text-muted-light">
                Memuat diagram…
              </p>
            ) : distribusiPaket.length === 0 ? (
              <p className="w-full py-10 text-center text-sm text-muted-light">
                Belum ada pesanan.
              </p>
            ) : (
              <>
                <DonutChart
                  data={distribusiPaket}
                  centerLabel="Total pesanan"
                />
                <DonutLegend data={distribusiPaket} />
              </>
            )}
          </div>
        </Card>
      </div>

      {memuat ? (
        <Card>
          <CardHeader title="Naskah Terbaru" subtitle="5 pemesanan terakhir" />
          <p className="px-6 py-10 text-center text-sm text-muted-light">
            Memuat data naskah…
          </p>
        </Card>
      ) : naskah.length === 0 ? (
        <Card>
          <CardHeader title="Naskah Terbaru" subtitle="5 pemesanan terakhir" />
          <p className="px-6 py-10 text-center text-sm text-muted-light">
            Belum ada naskah masuk.
          </p>
        </Card>
      ) : (
        <NaskahTable data={naskah} />
      )}
    </div>
  );
};

export default DashboardAdmin;
