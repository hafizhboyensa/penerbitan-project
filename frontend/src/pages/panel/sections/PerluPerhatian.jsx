import Card, { CardHeader } from "../../../components/ui/Card";
import { IconAlert } from "../../../components/icons";

const WARNA = {
  red: { bg: "bg-red-50 text-red-600", teks: "text-red-600" },
  amber: { bg: "bg-amber-50 text-amber-600", teks: "text-amber-600" },
};

const PerluPerhatian = ({ data }) => (
  <Card>
    <CardHeader
      title="Perlu Perhatian"
      subtitle="Naskah/pembayaran yang lama tidak diproses"
    />

    <ul className="divide-y divide-line">
      {data.map((item) => {
        const warna = WARNA[item.tone] ?? WARNA.amber;

        return (
          <li key={item.kode} className="flex items-start gap-3 px-6 py-3.5">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${warna.bg}`}
            >
              <IconAlert className="h-4 w-4" />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-5 text-ink">{item.judul}</p>
              <p className="truncate text-xs leading-4 text-muted-light">
                {item.kode} · {item.naskah}
              </p>
            </div>

            <span className={`shrink-0 text-xs font-bold leading-4 ${warna.teks}`}>
              {item.umur}
            </span>
          </li>
        );
      })}
    </ul>
  </Card>
);

export default PerluPerhatian;
