import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { IconChevronLeft, IconEdit } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { layananKeUI } from "../../lib/admin";
import { formatRupiah as rupiah } from "../../lib/format";
import { barisBenefit, IkonBenefit } from "../../components/PaketCard";

// Benefit tampil sama seperti kartu paket: ✓ centang biru/teks normal,
// - ikon minus/teks pudar, tanpa awalan titik navy.
const renderBenefit = (teks) => {
  const poin = barisBenefit(teks);
  if (poin.length === 0) return <span className="text-muted-light">—</span>;
  return (
    <ul className="space-y-1.5">
      {poin.map((item, i) => (
        <li
          key={i}
          className={`flex items-start gap-2.5 text-sm leading-5 ${
            item.termasuk === false
              ? "text-[#94A3B8]"
              : item.termasuk === true
                ? "text-[#1E293B]"
                : "text-[#314158]"
          }`}
        >
          <IkonBenefit termasuk={item.termasuk} />
          <span>{item.teks}</span>
        </li>
      ))}
    </ul>
  );
};

const renderDaftar = (teks) => {
  const baris = (teks ?? "")
    .split("\n")
    .map((b) => b.trim())
    .filter(Boolean);
  if (baris.length === 0) return <span className="text-muted-light">—</span>;
  return (
    <ul className="list-disc space-y-1 pl-5">
      {baris.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  );
};

const DetailLayanan = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [layanan, setLayanan] = useState(null);
  const [urutan, setUrutan] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/layanan");
      const daftar = (res.data.layanan ?? []).map(layananKeUI);
      const indeks = daftar.findIndex((s) => String(s.id) === String(id));

      if (indeks < 0) {
        setError("Layanan tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setLayanan(daftar[indeks]);
      setUrutan(indeks + 1);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat layanan."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Layanan" subtitle="Memuat layanan..." />
      </div>
    );
  }

  if (error && !layanan) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Layanan" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/layanan")}
              className="btn-outline mt-4"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const baris = [
    {
      label: "Nama Layanan",
      nilai: (
        <>
          {layanan.nama}
          {layanan.bestseller && (
            <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
              HOT SALE
            </span>
          )}
        </>
      ),
    },
    {
      label: "Deskripsi",
      nilai: layanan.deskripsi ? (
        <span className="whitespace-pre-line">{layanan.deskripsi}</span>
      ) : (
        <span className="text-muted-light">—</span>
      ),
    },
    { label: "Ketentuan", nilai: renderDaftar(layanan.ketentuan) },
    { label: "Benefit", nilai: renderBenefit(layanan.benefit) },
    {
      label: "Biaya",
      nilai: `${rupiah(layanan.biaya)} (${layanan.satuan === "bab" ? "per bab" : "per paket"})`,
    },
    {
      label: "Maksimal Penulis",
      nilai:
        layanan.maksPenulis === null || layanan.maksPenulis === undefined
          ? "—"
          : layanan.maksPenulis,
    },
    { label: "Status", nilai: <StatusBadge status={layanan.status} /> },
    { label: "Bestseller", nilai: layanan.bestseller ? "Ya" : "Tidak" },
    { label: "Dipakai", nilai: `${layanan.dipakai} naskah` },
    { label: "Urutan", nilai: urutan ?? "—" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Layanan"
        subtitle={layanan.nama}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/layanan")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <Link to={`/panel/layanan/${layanan.id}/edit`} className="btn-primary">
              <IconEdit className="h-4 w-4" />
              Edit
            </Link>
          </div>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Layanan</h2>
          <p className="card-subtitle">Seluruh data layanan penerbitan ini.</p>
        </div>

        <div className="divide-y divide-line">
          {baris.map((b) => (
            <div
              key={b.label}
              className="grid gap-1 px-5 py-4 sm:grid-cols-[180px_1fr] sm:gap-4"
            >
              <p className="text-sm font-medium text-muted">{b.label}</p>
              <div className="text-sm leading-6 text-ink">{b.nilai}</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};

export default DetailLayanan;
