import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import { IconChevronLeft, IconEdit } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { templateKeUI } from "../../lib/admin";
import { gantiContoh } from "./pratinjauTemplate";

const jenisLabel = (jenis) =>
  jenis === "email" ? "Email + notifikasi sistem" : "Hanya notifikasi sistem";

const DetailTemplate = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [template, setTemplate] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/template");
      const daftar = (res.data.template ?? []).map(templateKeUI);
      const item = daftar.find((t) => String(t.id) === String(id));

      if (!item) {
        setError("Template tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setTemplate(item);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat template."));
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
        <PageHeader title="Detail Template" subtitle="Memuat template..." />
      </div>
    );
  }

  if (error && !template) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Template" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/notifikasi")}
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
      label: "Nama",
      nilai: <span className="font-semibold">{template.nama}</span>,
    },
    { label: "Deskripsi", nilai: template.deskripsi || "—" },
    {
      label: "Jenis",
      nilai: (
        <Badge variant={template.jenis === "email" ? "blue" : "slate"} dot={false}>
          {jenisLabel(template.jenis)}
        </Badge>
      ),
    },
    { label: "Subjek", nilai: template.subjek || "—" },
    {
      label: "Isi Pesan",
      nilai: template.isi ? (
        <p className="whitespace-pre-line">{template.isi}</p>
      ) : (
        "—"
      ),
    },
    { label: "Diperbarui", nilai: template.diperbarui || "—" },
    { label: "Dibuat", nilai: template.dibuat || "—" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Template"
        subtitle={template.nama}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/notifikasi")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <Link to={`/panel/notifikasi/${template.id}/edit`} className="btn-primary">
              <IconEdit className="h-4 w-4" />
              Edit
            </Link>
          </div>
        }
      />
      
      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Pratinjau Notifikasi</h2>
          <p className="card-subtitle">{jenisLabel(template.jenis)}</p>
        </div>

        <div className="px-5 py-5">
          <div className="overflow-hidden rounded-xl border border-line">
            <div className="border-b border-line bg-slate-50 px-5 py-4">
              <p className="text-xs uppercase tracking-wide text-muted-light">Subjek</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {template.subjek ? gantiContoh(template.subjek) : "—"}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="whitespace-pre-line text-sm leading-7 text-muted">
                {template.isi ? gantiContoh(template.isi) : "—"}
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-light">
            Pratinjau memakai contoh data penulis dan naskah. Variabel asli akan diisi sistem
            saat email dikirim.
          </p>
        </div>
      </Card>

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Template</h2>
          <p className="card-subtitle">Seluruh data template ini.</p>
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

export default DetailTemplate;
