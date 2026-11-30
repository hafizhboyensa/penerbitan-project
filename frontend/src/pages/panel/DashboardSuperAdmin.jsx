import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { firstName, formatLongDate, greeting } from "../../lib/format";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import DonutChart, { DonutLegend } from "../../components/ui/DonutChart";
import BarChart from "../../components/ui/BarChart";
import { IconBook, IconUsers } from "../../components/icons";
import StatGrid from "./sections/StatGrid";
import AktivitasTerbaru from "./sections/AktivitasTerbaru";
import PerluPerhatian from "./sections/PerluPerhatian";
import {
  aktivitasTerbaru,
  distribusiStatus,
  naskahPerBulan,
  perluPerhatian,
  superAdminStats,
} from "./dashboardData";

const DashboardSuperAdmin = () => {
  const { user } = useAuth();
  const totalNaskah = distribusiStatus.reduce((jumlah, item) => jumlah + item.value, 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Dashboard Super Admin"
        subtitle={`${greeting()}, ${firstName(user?.nama_lengkap)}. ${formatLongDate()}.`}
        action={
          <div className="flex flex-wrap gap-2">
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

      <StatGrid items={superAdminStats} columns={4} />

      <div className="grid gap-6 xl:grid-cols-2">
        <BarChart
          data={naskahPerBulan}
          title="Tren Naskah Masuk per Bulan"
          subtitle="6 bulan terakhir"
        />

        <Card>
          <CardHeader title="Komposisi Naskah per Status" subtitle="Seluruh naskah saat ini" />
          <div className="flex flex-col items-center gap-6 px-6 py-5 sm:flex-row">
            <DonutChart data={distribusiStatus} total={totalNaskah} centerLabel="Total naskah" />
            <DonutLegend data={distribusiStatus} />
          </div>
        </Card>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <AktivitasTerbaru data={aktivitasTerbaru} />
        <PerluPerhatian data={perluPerhatian} />
      </div>
    </div>
  );
};

export default DashboardSuperAdmin;
