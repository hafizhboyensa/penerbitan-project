import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import { IconEdit, IconEye, IconMail, IconPlus } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { templateKeUI } from "../../lib/admin";

const NotifikasiEmail = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [templates, setTemplates] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [pesan] = useState(() => location.state?.pesan ?? "");

  // Pesan sukses dari halaman form: tampilkan sekali, lalu bersihkan state.
  useEffect(() => {
    if (location.state?.pesan) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/template");
      setTemplates((res.data.template ?? []).map(templateKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat template notifikasi."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifikasi & Email"
        subtitle="Kelola template email otomatis yang dikirim ke penulis. Variabel akan diganti otomatis oleh sistem."
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="card-title">Daftar Template</h2>
            <p className="card-subtitle">
              {memuat ? "Memuat template…" : `${templates.length} template`}
            </p>
          </div>
          {/* <Link to="/panel/notifikasi/tambah" className="btn-primary">
            <IconPlus className="h-4 w-4" />
            Tambah Template
          </Link> */}
        </div>

        {memuat ? (
          <p className="px-5 py-10 text-center text-sm text-muted-light">
            Memuat template…
          </p>
        ) : templates.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-light">
            Belum ada template notifikasi pada sistem.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {templates.map((t) => (
              <li
                key={t.id}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <IconMail className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">{t.nama}</span>
                  </p>
                  {t.deskripsi && (
                    <p className="mt-1 text-xs leading-5 text-muted-light">{t.deskripsi}</p>
                  )}
                  <p className="mt-2 flex flex-wrap items-center gap-2">
                    <Badge variant={t.jenis === "email" ? "slate" : "slate"} dot={false}>
                      {t.jenis === "email" ? "Email" : "Sistem"}
                    </Badge>
                    <span className="text-[11px] text-muted-light">
                      Diperbarui {t.diperbarui}
                    </span>
                  </p>
                </div>

                <div className="flex shrink-0 gap-1.5">
                  <Link
                    to={`/panel/notifikasi/${t.id}`}
                    className="btn-outline btn-sm"
                    aria-label={`Detail template ${t.nama}`}
                  >
                    <IconEye className="h-4 w-4" />
                    Detail
                  </Link>
                  <Link
                    to={`/panel/notifikasi/${t.id}/edit`}
                    className="btn-outline btn-sm"
                    aria-label={`Edit template ${t.nama}`}
                  >
                    <IconEdit className="h-4 w-4" />
                    Edit
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default NotifikasiEmail;
