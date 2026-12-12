import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { getHomePath } from "./utils/roles";

import ProtectedRoute from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
import LoadingScreen from "./components/LoadingScreen";
import DashboardLayout from "./components/layout/DashboardLayout";
import PenulisLayout from "./components/layout/PenulisLayout";
import SearchBox from "./components/layout/SearchBox";
import {
  IconChart,
  IconClipboard,
  IconDashboard,
  IconFileText,
  IconHistory,
  IconBell,
  IconShield,
  IconShop,
  IconUsers,
  IconWallet,
} from "./components/icons";

import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";
import VerifikasiPage from "./pages/public/VerifikasiPage";
import LupaPassword from "./pages/public/LupaPassword";
import NotFound from "./components/NotFound";

import DashboardAdmin from "./pages/panel/DashboardAdmin";
import DashboardSuperAdmin from "./pages/panel/DashboardSuperAdmin";
import KelolaPengguna from "./pages/panel/KelolaPengguna";
import DetailPengguna from "./pages/panel/DetailPengguna";
import FormPengguna from "./pages/panel/FormPengguna";
import FormTambahPengguna from "./pages/panel/FormTambahPengguna";
import KelolaNaskah from "./pages/panel/KelolaNaskah";
import DetailNaskah from "./pages/panel/DetailNaskah";
import EditNaskah from "./pages/panel/EditNaskah";
import KelolaPembayaran from "./pages/panel/KelolaPembayaran";
import DetailPembayaran from "./pages/panel/DetailPembayaran";
import LayananPenerbitan from "./pages/panel/LayananPenerbitan";
import FormLayanan from "./pages/panel/FormLayanan";
import DetailLayanan from "./pages/panel/DetailLayanan";
import StatusNaskahPanel from "./pages/panel/StatusNaskah";
import FormStatus from "./pages/panel/FormStatus";
import DetailStatus from "./pages/panel/DetailStatus";
import RekapLaporan from "./pages/panel/RekapLaporan";
import NotifikasiEmail from "./pages/panel/NotifikasiEmail";
import FormTemplate from "./pages/panel/FormTemplate";
import DetailTemplate from "./pages/panel/DetailTemplate";
import LogAktivitas from "./pages/panel/LogAktivitas";
import PengaturanSistem from "./pages/panel/PengaturanSistem";
import FormPengaturan from "./pages/panel/FormPengaturan";
import DetailPengaturan from "./pages/panel/DetailPengaturan";
import PesanNaskah from "./pages/penulis/PesanNaskah";
import StatusNaskah from "./pages/penulis/StatusNaskah";
import Notifikasi from "./pages/penulis/Notifikasi";
import Profil from "./pages/penulis/Profil";
import UbahProfil from "./pages/penulis/UbahProfil";
import UbahKataSandi from "./pages/penulis/UbahKataSandi";
import DetailNaskahPenulis from "./pages/penulis/DetailNaskah";
import KirimBuktiPembayaran from "./pages/penulis/KirimBuktiPembayaran";
import LengkapiProfilGoogle from "./pages/penulis/LengkapiProfilGoogle";

/* ------------------------------------------------------------------ */
/* Menu panel: satu definisi, disaring sesuai role pengguna            */
/* ------------------------------------------------------------------ */

const panelMenu = [
  {
    label: "Utama",
    items: [
      {
        to: "/panel",
        label: "Dashboard",
        icon: IconDashboard,
        end: true,
        roles: ["admin", "super_admin"],
      },
    ],
  },
  {
    label: "Operasional",
    items: [
      { to: "/panel/naskah", label: "Kelola Naskah", icon: IconFileText, roles: ["admin", "super_admin"] },
      {
        to: "/panel/pembayaran",
        label: "Kelola Pembayaran",
        icon: IconWallet,
        roles: ["admin", "super_admin"],
      },
    ],
  },
  {
    label: "Master Data",
    items: [
      { to: "/panel/layanan", label: "Layanan Penerbitan", icon: IconShop, roles: ["super_admin"] },
      {
        to: "/panel/status-naskah",
        label: "Status Naskah",
        icon: IconClipboard,
        roles: ["super_admin"],
      },
    ],
  },
  {
    label: "Laporan",
    items: [
      {
        to: "/panel/laporan",
        label: "Rekap & Laporan",
        icon: IconChart,
        roles: ["admin", "super_admin"],
      },
    ],
  },
  {
    label: "Sistem",
    items: [
      {
        to: "/panel/pengguna",
        label: "Kelola Pengguna",
        icon: IconUsers,
        roles: ["super_admin"],
      },
      {
        to: "/panel/notifikasi",
        label: "Notifikasi & Email",
        icon: IconBell,
        roles: ["super_admin"],
      },
      {
        to: "/panel/pengaturan",
        label: "Pengaturan Sistem",
        icon: IconShield,
        roles: ["super_admin"],
      },
      { to: "/panel/log", label: "Log Aktivitas", icon: IconHistory, roles: ["super_admin"] },
    ],
  },
];

/** Buang item yang tidak boleh dilihat role, lalu buang grup yang kosong. */
const buildPanelConfig = (role) => ({
  groups: panelMenu
    .map((grup) => ({
      label: grup.label,
      items: grup.items
        .filter((item) => item.roles.includes(role))
        .map(({ roles, ...item }) => item),
    }))
    .filter((grup) => grup.items.length > 0),
  topbarLeft: <SearchBox />,
});

/* ------------------------------------------------------------------ */

const App = () => {
  const { user, loading } = useAuth();

  const panelConfig = buildPanelConfig(user?.role);

  /** Halaman khusus super admin: role lain dialihkan ke dashboard panel. */
  const hanyaSuperAdmin = (element) =>
    user?.role === "super_admin" ? element : <Navigate to="/panel" replace />;

  return (
    <Router>
      <ScrollToTop />
      <Routes>
        {/* Publik */}
        <Route
          path="/"
          element={
            loading ? (
              <LoadingScreen />
            ) : user ? (
              <Navigate to={getHomePath(user.role)} replace />
            ) : (
              <LandingPage />
            )
          }
        />
        <Route
          path="/login"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <RegisterPage />}
        />
        <Route
          path="/verifikasi"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <VerifikasiPage />}
        />
        <Route
          path="/lupa-password"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <LupaPassword />}
        />
        {/* Panel admin & super admin */}
        <Route
          path="/panel"
          element={
            <ProtectedRoute allowedRoles={["admin", "super_admin"]}>
              <DashboardLayout config={panelConfig} />
            </ProtectedRoute>
          }
        >
          <Route
            index
            element={user?.role === "super_admin" ? <DashboardSuperAdmin /> : <DashboardAdmin />}
          />

          <Route path="naskah" element={<KelolaNaskah />} />
          <Route path="naskah/:id" element={<DetailNaskah />} />
          <Route path="naskah/:id/edit" element={<EditNaskah />} />
          <Route path="pembayaran" element={<KelolaPembayaran />} />
          <Route path="pembayaran/:id" element={<DetailPembayaran />} />
          <Route path="layanan" element={<LayananPenerbitan />} />
          <Route path="layanan/tambah" element={<FormLayanan />} />
          <Route path="layanan/:id" element={<DetailLayanan />} />
          <Route path="layanan/:id/edit" element={<FormLayanan />} />
          <Route path="status-naskah" element={hanyaSuperAdmin(<StatusNaskahPanel />)} />
          <Route path="status-naskah/tambah" element={hanyaSuperAdmin(<FormStatus />)} />
          <Route path="status-naskah/:id" element={hanyaSuperAdmin(<DetailStatus />)} />
          <Route path="status-naskah/:id/edit" element={hanyaSuperAdmin(<FormStatus />)} />
          <Route path="laporan" element={<RekapLaporan />} />
          <Route path="pengguna" element={hanyaSuperAdmin(<KelolaPengguna />)} />
          <Route path="pengguna/:id" element={hanyaSuperAdmin(<DetailPengguna />)} />
          <Route path="pengguna/:id/edit" element={hanyaSuperAdmin(<FormPengguna />)} />
          <Route
            path="pengguna/tambah"
            element={hanyaSuperAdmin(<FormTambahPengguna />)}
          />
          <Route path="notifikasi" element={hanyaSuperAdmin(<NotifikasiEmail />)} />
          <Route path="notifikasi/tambah" element={hanyaSuperAdmin(<FormTemplate />)} />
          <Route path="notifikasi/:id" element={hanyaSuperAdmin(<DetailTemplate />)} />
          <Route path="notifikasi/:id/edit" element={hanyaSuperAdmin(<FormTemplate />)} />
          <Route path="log" element={hanyaSuperAdmin(<LogAktivitas />)} />
          <Route path="pengaturan" element={hanyaSuperAdmin(<PengaturanSistem />)} />
          <Route
            path="pengaturan/profil"
            element={hanyaSuperAdmin(<DetailPengaturan seksi="profil" />)}
          />
          <Route
            path="pengaturan/profil/edit"
            element={hanyaSuperAdmin(<FormPengaturan seksi="profil" />)}
          />
          <Route
            path="pengaturan/rekening"
            element={hanyaSuperAdmin(<DetailPengaturan seksi="rekening" />)}
          />
          <Route
            path="pengaturan/rekening/edit"
            element={hanyaSuperAdmin(<FormPengaturan seksi="rekening" />)}
          />
          <Route
            path="pengaturan/unggahan"
            element={hanyaSuperAdmin(<DetailPengaturan seksi="unggahan" />)}
          />
          <Route
            path="pengaturan/unggahan/edit"
            element={hanyaSuperAdmin(<FormPengaturan seksi="unggahan" />)}
          />
          <Route
            path="pengaturan/keamanan"
            element={hanyaSuperAdmin(<DetailPengaturan seksi="keamanan" />)}
          />
          <Route
            path="pengaturan/keamanan/edit"
            element={hanyaSuperAdmin(<FormPengaturan seksi="keamanan" />)}
          />
        </Route>

        {/* URL lama tetap diarahkan ke panel */}
        <Route path="/admin/*" element={<Navigate to="/panel" replace />} />
        <Route path="/super-admin/*" element={<Navigate to="/panel" replace />} />

        {/* Penulis */}
        <Route
          path="/penulis"
          element={
            <ProtectedRoute allowedRoles={["penulis"]}>
              <PenulisLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/penulis/status" replace />} />
          <Route path="pesan" element={<PesanNaskah />} />
          <Route path="status" element={<StatusNaskah />} />
          <Route path="status/:id" element={<DetailNaskahPenulis />} />
          <Route path="status/:id/kirim-bukti" element={<KirimBuktiPembayaran />} />
          <Route path="notifikasi" element={<Notifikasi />} />
          <Route path="profil">
            <Route index element={<Profil />} />
            <Route path="ubah" element={<UbahProfil />} />
            <Route path="sandi" element={<UbahKataSandi />} />
          </Route>
        </Route>

        <Route path="/lengkapi-profil-google" element={<LengkapiProfilGoogle />} />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};

export default App;
