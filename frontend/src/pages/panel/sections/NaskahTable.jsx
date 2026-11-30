import { Link } from "react-router-dom";
import Card, { CardHeader } from "../../../components/ui/Card";
import { PaketBadge, StatusBadge } from "../../../components/ui/Badge";
import { IconChevronRight, IconEye } from "../../../components/icons";

const COLUMNS = [
  "Kode",
  "Judul",
  "Penulis",
  "Paket",
  "Tanggal",
  "Status Naskah",
  "Pembayaran",
  "Aksi",
];

const NaskahTable = ({ data }) => (
  <Card>
    <CardHeader
      title="Naskah Terbaru"
      subtitle="5 pemesanan terakhir"
      action={
        <Link to="/panel/naskah-masuk" className="btn-ghost btn-sm">
          Lihat semua
          <IconChevronRight className="h-4 w-4" />
        </Link>
      }
    />

    <div className="overflow-x-auto">
      <table className="w-full min-w-[920px] text-left">
        <thead>
          <tr className="border-b border-line bg-slate-50/80">
            {COLUMNS.map((col) => (
              <th
                key={col}
                scope="col"
                className={`px-4 py-3 text-xs font-semibold uppercase tracking-[0.025em] text-muted-light ${
                  col === "Aksi" ? "text-right" : ""
                }`}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.kode} className="border-b border-line last:border-0 hover:bg-slate-50/60">
              <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-muted">
                {row.kode}
              </td>
              <td className="max-w-[260px] px-4 py-3.5">
                <p className="line-clamp-2 text-sm font-semibold leading-5 text-ink">
                  {row.judul}
                </p>
              </td>
              <td className="max-w-[180px] px-4 py-3.5">
                <p className="truncate text-sm leading-5 text-navy-500">{row.penulis}</p>
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <PaketBadge paket={row.paket} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-sm text-navy-500">
                {row.tanggal}
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <StatusBadge status={row.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5">
                <StatusBadge status={row.pembayaran} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 text-right">
                <button type="button" className="btn-outline btn-sm">
                  <IconEye className="h-4 w-4" />
                  Lihat Detail
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    <div className="flex flex-col gap-3 border-t border-line px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-light">
        Menampilkan 1–{data.length} dari {data.length} data
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300"
          aria-label="Halaman sebelumnya"
        >
          <IconChevronRight className="h-4 w-4 rotate-180" />
        </button>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-navy-700 text-sm font-medium text-white">
          1
        </span>
        <button
          type="button"
          disabled
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300"
          aria-label="Halaman berikutnya"
        >
          <IconChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  </Card>
);

export default NaskahTable;
