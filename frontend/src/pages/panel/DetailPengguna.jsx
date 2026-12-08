import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import { IconChevronLeft, IconEdit, IconMail, IconPhone } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { penggunaKeUI } from "../../lib/admin";
import { formatShortDate, roleLabel } from "../../lib/format";

const DetailPengguna = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [pengguna, setPengguna] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pengguna");
      const daftar = (res.data.pengguna ?? []).map(penggunaKeUI);
      const item = daftar.find((u) => String(u.id_pengguna) === String(id));

      if (!item) {
        setError("Pengguna tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setPengguna(item);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat pengguna."));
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
        <PageHeader title="Detail Pengguna" subtitle="Memuat pengguna..." />
      </div>
    );
  }

  if (error && !pengguna) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Pengguna" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/pengguna")}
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

  const digitKontak = pengguna.no_kontak
    ? String(pengguna.no_kontak).replace(/\D/g, "").replace(/^0/, "62")
    : "";

  const baris = [
    {
      label: "Nama",
      nilai: <span className="font-semibold">{pengguna.nama_lengkap}</span>,
    },
    {
      label: "Email",
      nilai: pengguna.email ? (
        <span className="inline-flex items-center gap-2">
          <span>{pengguna.email}</span>
          <a
            href={`mailto:${pengguna.email}`}
            aria-label={`Hubungi via email: ${pengguna.email}`}
            title="Hubungi via email"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-navy-700 hover:text-navy-700"
          >
            <IconMail className="h-4 w-4" />
          </a>
        </span>
      ) : (
        "—"
      ),
    },
    {
      label: "No. Kontak",
      nilai: pengguna.no_kontak ? (
        <span className="inline-flex items-center gap-2">
          <span>{pengguna.no_kontak}</span>
          <a
            href={`https://wa.me/${digitKontak}`}
            target="_blank"
            rel="noreferrer"
            aria-label={`Hubungi via WhatsApp: ${pengguna.no_kontak}`}
            title="Hubungi via WhatsApp"
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-muted transition-colors hover:border-navy-700 hover:text-navy-700"
          >
            <IconPhone className="h-4 w-4" />
          </a>
        </span>
      ) : (
        "—"
      ),
    },
    { label: "Institusi", nilai: pengguna.institusi || "—" },
    { label: "Role", nilai: roleLabel(pengguna.role) },
    {
      label: "Status",
      nilai: (
        <StatusBadge
          status={pengguna.status}
          variant={pengguna.status === "Aktif" ? "blue" : "red"}
        />
      ),
    },
    { label: "Jumlah Naskah", nilai: `${pengguna.jumlah_naskah ?? 0} naskah` },
    {
      label: "Dibuat",
      nilai: pengguna.created_at ? formatShortDate(pengguna.created_at) : "—",
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Pengguna"
        subtitle={pengguna.nama_lengkap}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/pengguna")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <Link to={`/panel/pengguna/${pengguna.id_pengguna}/edit`} className="btn-primary">
              <IconEdit className="h-4 w-4" />
              Edit
            </Link>
          </div>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Pengguna</h2>
          <p className="card-subtitle">Seluruh data pengguna ini.</p>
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

export default DetailPengguna;
