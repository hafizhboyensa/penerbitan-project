import { Link } from "react-router-dom";
import Card, { CardHeader } from "../../../components/ui/Card";
import { RoleBadge } from "../../../components/ui/Badge";
import { IconChevronRight } from "../../../components/icons";

const AktivitasTerbaru = ({ data }) => (
  <Card>
    <CardHeader
      title="Aktivitas Terbaru"
      subtitle="Dicatat otomatis di Log Aktivitas"
      action={
        <Link to="/panel/log" className="btn-ghost btn-sm">
          Lihat semua
          <IconChevronRight className="h-4 w-4" />
        </Link>
      }
    />

    <ul className="divide-y divide-line">
      {data.map((item, index) => (
        <li key={`${item.nama}-${item.aksi}-${index}`} className="flex items-start gap-3 px-6 py-3.5">
          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-navy-600" />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium leading-5 text-navy-700">
              {item.nama} · {item.aksi}
            </p>
            {item.detail && (
              <p className="mt-0.5 truncate text-xs leading-4 text-muted-light">{item.detail}</p>
            )}
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1">
            <RoleBadge role={item.role} />
            <span className="text-xs leading-4 text-slate-400">{item.waktu}</span>
          </div>
        </li>
      ))}
    </ul>
  </Card>
);

export default AktivitasTerbaru;
