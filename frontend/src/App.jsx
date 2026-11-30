import { BrowserRouter as Router, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { getHomePath } from "./utils/roles";

import ProtectedRoute from "./components/ProtectedRoute";
import DashboardLayout from "./components/layout/DashboardLayout";
import PenulisLayout from "./components/layout/PenulisLayout";
import SearchBox from "./components/layout/SearchBox";
import {
  IconChart,
  IconClipboard,
  IconDashboard,
  IconFileText,
  IconHistory,
  IconInbox,
  IconBell,
  IconShield,
  IconShop,
  IconUsers,
  IconWallet,
} from "./components/icons";

import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/public/LoginPage";
import RegisterPage from "./pages/public/RegisterPage";
import LupaPassword from "./pages/public/LupaPassword";
import NotFound from "./components/NotFound";

import DashboardAdmin from "./pages/panel/DashboardAdmin";
import DashboardSuperAdmin from "./pages/panel/DashboardSuperAdmin";
import KelolaPengguna from "./pages/panel/KelolaPengguna";
import KelolaNaskah from "./pages/panel/KelolaNaskah";
import KelolaPembayaran from "./pages/panel/KelolaPembayaran";
import LayananPenerbitan from "./pages/panel/LayananPenerbitan";
import StatusNaskahPanel from "./pages/panel/StatusNaskah";
import RekapLaporan from "./pages/panel/RekapLaporan";
import NotifikasiEmail from "./pages/panel/NotifikasiEmail";
import LogAktivitas from "./pages/panel/LogAktivitas";
import PengaturanSistem from "./pages/panel/PengaturanSistem";
import PesanNaskah from "./pages/penulis/PesanNaskah";
import StatusNaskah from "./pages/penulis/StatusNaskah";
import Notifikasi from "./pages/penulis/Notifikasi";
import Profil from "./pages/penulis/Profil";
import PlaceholderPage from "./pages/shared/PlaceholderPage";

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
    label: "Kelola",
    items: [
      {
        to: "/panel/pengguna",
        label: "Kelola Pengguna",
        icon: IconUsers,
        roles: ["admin", "super_admin"],
      },
      { to: "/panel/naskah", label: "Kelola Naskah", icon: IconFileText, roles: ["super_admin"] },
      {
        to: "/panel/pembayaran",
        label: "Kelola Pembayaran",
        icon: IconWallet,
        badge: 2,
        roles: ["super_admin"],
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
    label: "Fungsi Admin",
    items: [
      {
        to: "/panel/naskah-masuk",
        label: "Naskah Masuk",
        icon: IconInbox,
        badge: 4,
        roles: ["admin", "super_admin"],
      },
      {
        to: "/panel/riwayat",
        label: "Riwayat Naskah",
        icon: IconHistory,
        roles: ["admin", "super_admin"],
      },
    ],
  },
  {
    label: "Sistem",
    items: [
      {
        to: "/panel/notifikasi",
        label: "Notifikasi & Email",
        icon: IconBell,
        roles: ["super_admin"],
      },
      { to: "/panel/log", label: "Log Aktivitas", icon: IconHistory, roles: ["super_admin"] },
      {
        to: "/panel/pengaturan",
        label: "Pengaturan Sistem",
        icon: IconShield,
        roles: ["super_admin"],
      },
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

/** Halaman panel yang belum punya implementasi nyata. */
const panelPlaceholders = [
  {
    path: "naskah-masuk",
    title: "Naskah Masuk",
    description: "Daftar naskah yang baru masuk dan perlu diverifikasi akan tampil di sini.",
  },
  {
    path: "riwayat",
    title: "Riwayat Naskah",
    description: "Arsip seluruh naskah beserta riwayat statusnya akan tampil di sini.",
  },
];

/* ------------------------------------------------------------------ */

const App = () => {
  const { user } = useAuth();

  const panelConfig = buildPanelConfig(user?.role);

  /** Halaman khusus super admin: role lain dialihkan ke dashboard panel. */
  const hanyaSuperAdmin = (element) =>
    user?.role === "super_admin" ? element : <Navigate to="/panel" replace />;

  return (
    <Router>
      <Routes>
        {/* Publik */}
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/login"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <RegisterPage />}
        />
        <Route
          path="/lupa-password"
          element={user ? <Navigate to={getHomePath(user.role)} replace /> : <LupaPassword />}
        />
        <Route
          path="/reset-password"
          element={
            user ? (
              <Navigate to={getHomePath(user.role)} replace />
            ) : (
              <LupaPassword langkahAwal="sandi" />
            )
          }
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

          <Route path="pengguna" element={<KelolaPengguna />} />
          <Route path="naskah" element={hanyaSuperAdmin(<KelolaNaskah />)} />
          <Route path="pembayaran" element={hanyaSuperAdmin(<KelolaPembayaran />)} />
          <Route path="layanan" element={hanyaSuperAdmin(<LayananPenerbitan />)} />
          <Route path="status-naskah" element={hanyaSuperAdmin(<StatusNaskahPanel />)} />
          <Route path="laporan" element={<RekapLaporan />} />
          <Route path="notifikasi" element={hanyaSuperAdmin(<NotifikasiEmail />)} />
          <Route path="log" element={hanyaSuperAdmin(<LogAktivitas />)} />
          <Route path="pengaturan" element={hanyaSuperAdmin(<PengaturanSistem />)} />

          {panelPlaceholders.map((menu) => {
            const halaman = (
              <PlaceholderPage
                title={menu.title}
                description={menu.description}
                backTo="/panel"
              />
            );

            return (
              <Route
                key={menu.path}
                path={menu.path}
                element={menu.superOnly ? hanyaSuperAdmin(halaman) : halaman}
              />
            );
          })}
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
          <Route path="notifikasi" element={<Notifikasi />} />
          <Route path="profil" element={<Profil />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Router>
  );
};

export default App;
