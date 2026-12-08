import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";

const SEKSI = [
  { judul: "Profil Perusahaan", to: "/panel/pengaturan/profil" },
  { judul: "Rekening Pembayaran", to: "/panel/pengaturan/rekening" },
  { judul: "Unggahan Berkas", to: "/panel/pengaturan/unggahan" },
  { judul: "Keamanan", to: "/panel/pengaturan/keamanan" },
];

const PengaturanSistem = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [pesan] = useState(() => location.state?.pesan ?? "");

  // Pesan sukses dari halaman form: tampilkan sekali, lalu bersihkan state.
  useEffect(() => {
    if (location.state?.pesan) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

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

      <div className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
        <ul className="divide-y divide-line">
          {SEKSI.map((s) => (
            <li key={s.to}>
              <Link
                to={s.to}
                className="block px-5 py-4 transition-colors hover:bg-slate-50"
              >
                <span className="text-sm font-semibold text-ink">{s.judul}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default PengaturanSistem;
