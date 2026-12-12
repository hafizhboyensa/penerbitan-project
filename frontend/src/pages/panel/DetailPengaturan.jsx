import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { IconChevronLeft, IconEdit, IconUpload } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { rapikan, SEKSI_META } from "./FormPengaturan";

const tampil = (v) => (v === "" || v == null ? "—" : v);

const DetailPengaturan = ({ seksi }) => {
  const navigate = useNavigate();
  const meta = SEKSI_META[seksi];

  const [data, setData] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [logoUrl, setLogoUrl] = useState(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pengaturan");
      setData(rapikan(res.data.pengaturan ?? {}));
      const logo = res.data.pengaturan?.logo_file;
      setLogoUrl(logo ? `/api/pengaturan/logo?v=${Date.now()}` : null);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat pengaturan sistem."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Detail ${meta.judul}`} subtitle="Memuat pengaturan..." />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="space-y-6">
        <PageHeader title={`Detail ${meta.judul}`} subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/pengaturan")}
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

  let baris = [];
  if (seksi === "profil") {
    baris = [
      { label: "Nama CV", nilai: tampil(data.namaCV) },
      {
        label: "Logo Perusahaan",
        nilai: (
          <span className="flex items-center gap-3">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-white">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo perusahaan"
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <IconUpload className="h-6 w-6 text-slate-400" />
              )}
            </span>
            <span>{tampil(data.logo)}</span>
          </span>
        ),
      },
      { label: "Email Resmi", nilai: tampil(data.email) },
      { label: "WhatsApp 1", nilai: tampil(data.wa1) },
      { label: "WhatsApp 2", nilai: tampil(data.wa2) },
      {
        label: "Alamat",
        nilai: data.alamat ? <span className="whitespace-pre-line">{data.alamat}</span> : "—",
      },
    ];
  } else if (seksi === "rekening") {
    baris = [
      { label: "Bank", nilai: tampil(data.bank) },
      { label: "Nomor Rekening", nilai: <span className="font-mono">{tampil(data.rekening)}</span> },
      { label: "Atas Nama", nilai: tampil(data.atasNama) },
    ];
  } else if (seksi === "unggahan") {
    baris = [
      { label: "Maks. Ukuran Naskah", nilai: `${data.maxNaskah} MB` },
      { label: "Maks. Ukuran Bukti Transfer", nilai: `${data.maxBukti} MB` },
      {
        label: "Format Naskah",
        nilai: (data.formatNaskah ?? []).length ? data.formatNaskah.join(", ") : "—",
      },
      {
        label: "Format Bukti Transfer",
        nilai: (data.formatBukti ?? []).length ? data.formatBukti.join(", ") : "—",
      },
    ];
  } else if (seksi === "keamanan") {
    baris = [
      {
        label: "Masa Berlaku Token Reset Password",
        nilai: `${data.tokenReset} menit`,
      },
    ];
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Detail ${meta.judul}`}
        subtitle={meta.subtitle}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/pengaturan")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <Link to={`/panel/pengaturan/${seksi}/edit`} className="btn-primary">
              <IconEdit className="h-4 w-4" />
              Edit
            </Link>
          </div>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data {meta.judul}</h2>
          <p className="card-subtitle">Seluruh data {meta.judul.toLowerCase()}.</p>
        </div>

        <div className="divide-y divide-line">
          {baris.map((b) => (
            <div
              key={b.label}
              className="grid gap-1 px-5 py-4 sm:grid-cols-[220px_1fr] sm:gap-4"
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

export default DetailPengaturan;
