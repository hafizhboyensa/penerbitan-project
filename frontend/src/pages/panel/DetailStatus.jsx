import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { IconChevronLeft, IconEdit } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { statusKeUI } from "../../lib/admin";

const DetailStatus = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [statusItem, setStatusItem] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/status");
      const daftar = (res.data.status ?? []).map(statusKeUI);
      const item = daftar.find((s) => String(s.id_status) === String(id));

      if (!item) {
        setError("Status tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setStatusItem(item);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat status naskah."));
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
        <PageHeader title="Detail Status" subtitle="Memuat status naskah..." />
      </div>
    );
  }

  if (error && !statusItem) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Status" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/status-naskah")}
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
    { label: "Nama Status", nilai: statusItem.nama },
    {
      label: "Deskripsi",
      nilai: statusItem.deskripsi ? (
        <span className="whitespace-pre-line">{statusItem.deskripsi}</span>
      ) : (
        <span className="text-muted-light">—</span>
      ),
    },
    {
      label: "Kelompok",
      nilai: statusItem.terhubung ? "Alur Penerbitan" : "Status Khusus",
    },
    { label: "Dipakai", nilai: `${statusItem.dipakai} naskah` },
    { label: "Urutan", nilai: statusItem.urutan > 0 ? statusItem.urutan : "—" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Status"
        subtitle={statusItem.nama}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/status-naskah")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <Link
              to={`/panel/status-naskah/${statusItem.id_status}/edit`}
              className="btn-primary"
            >
              <IconEdit className="h-4 w-4" />
              Edit
            </Link>
          </div>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Status</h2>
          <p className="card-subtitle">Seluruh data status naskah ini.</p>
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

export default DetailStatus;
