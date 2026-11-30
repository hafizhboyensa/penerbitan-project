import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { firstName, formatLongDate, greeting } from "../../lib/format";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import BarChart from "../../components/ui/BarChart";
import { IconInbox } from "../../components/icons";
import StatGrid from "./sections/StatGrid";
import NaskahTable from "./sections/NaskahTable";
import {
  adminStats,
  distribusiPaket,
  distribusiStatus,
  naskahPerBulan,
  naskahTerbaru,
} from "./dashboardData";

const DashboardAdmin = () => {
  const { user } = useAuth();

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard Admin"
        subtitle={`${greeting()}, ${firstName(user?.nama_lengkap)}. ${formatLongDate()}.`}
        action={
          <Link to="/panel/naskah-masuk" className="btn-primary">
            <IconInbox className="h-4 w-4" />
            Buka Naskah Masuk
          </Link>
        }
      />

      <StatGrid items={adminStats} />

      <BarChart data={naskahPerBulan} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Distribusi Status" subtitle="Seluruh naskah saat ini" />
          <div className="flex flex-col items-center gap-6 px-6 py-5 sm:flex-row">
            <DonutChart data={distribusiStatus} total={11} centerLabel="Total naskah" />
            <DonutLegend data={distribusiStatus} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Distribusi Pesanan per Paket" subtitle="Seluruh pesanan saat ini" />
          <div className="flex flex-col items-center gap-6 px-6 py-5 sm:flex-row">
            <DonutChart data={distribusiPaket} total={11} centerLabel="Total pesanan" />
            <DonutLegend data={distribusiPaket} />
          </div>
        </Card>
      </div>

      <NaskahTable data={naskahTerbaru} />
    </div>
  );
};

export default DashboardAdmin;
