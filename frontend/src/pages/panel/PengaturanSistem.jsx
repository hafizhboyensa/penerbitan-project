import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import {
  IconBuilding,
  IconEdit,
  IconEye,
  IconShield,
  IconUpload,
  IconWallet,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { rapikan, SEKSI_META } from "./FormPengaturan";

const SEKSI = [
  { kunciSeksi: "profil", ikon: IconBuilding },
  { kunciSeksi: "rekening", ikon: IconWallet },
  { kunciSeksi: "unggahan", ikon: IconUpload },
  { kunciSeksi: "keamanan", ikon: IconShield },
];

const PengaturanSistem = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [pesan] = useState(() => location.state?.pesan ?? "");
  const [data, setData] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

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
      const res = await api.get("/admin/pengaturan");
      setData(rapikan(res.data.pengaturan ?? {}));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat pengaturan sistem."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const nilai = (v) => (memuat ? "Memuat…" : v || "—");

  const ringkas = (kunciSeksi) => {
    if (!data) return null;
    if (kunciSeksi === "profil") {
      return `Nama CV: ${nilai(data.namaCV)} · Email Resmi: ${nilai(data.email)}`;
    }
    if (kunciSeksi === "rekening") {
      return `Bank: ${nilai(data.bank)} · Nomor Rekening: ${nilai(data.rekening)} · Atas Nama: ${nilai(data.atasNama)}`;
    }
    if (kunciSeksi === "unggahan") {
      return `Maks. naskah: ${data.maxNaskah} MB · Maks. bukti: ${data.maxBukti} MB · Format naskah: ${(data.formatNaskah ?? []).join(", ") || "—"} · Format bukti: ${(data.formatBukti ?? []).join(", ") || "—"}`;
    }
    if (kunciSeksi === "keamanan") {
      return `Masa berlaku token reset password: ${data.tokenReset} menit`;
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Sistem"
        subtitle="Konfigurasi profil penerbit, rekening pembayaran, unggahan berkas, dan keamanan akun."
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
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Bagian Pengaturan</h2>
          <p className="card-subtitle">
            {memuat ? "Memuat pengaturan…" : "4 bagian pengaturan"}
          </p>
        </div>

        <ul className="divide-y divide-line">
          {SEKSI.map(({ kunciSeksi, ikon: Ikon }) => {
            const meta = SEKSI_META[kunciSeksi];
            return (
              <li
                key={kunciSeksi}
                className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <Ikon className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">{meta.judul}</span>
                  </p>
                  <p className="mt-1 text-xs leading-5 text-muted-light">{meta.subtitle}</p>
                  <p className="mt-2 text-xs leading-5 text-muted-light">
                    {memuat ? "Memuat…" : ringkas(kunciSeksi) ?? "—"}
                  </p>

                </div>

                <div className="flex shrink-0 gap-1.5">
                  <Link
                    to={`/panel/pengaturan/${kunciSeksi}`}
                    className="btn-outline btn-sm"
                    aria-label={`Detail ${meta.judul}`}
                  >
                    <IconEye className="h-4 w-4" />
                    Detail
                  </Link>
                  <Link
                    to={`/panel/pengaturan/${kunciSeksi}/edit`}
                    className="btn-outline btn-sm"
                    aria-label={`Edit ${meta.judul}`}
                  >
                    <IconEdit className="h-4 w-4" />
                    Edit
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>
    </div>
  );
};

export default PengaturanSistem;
