import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../context/AuthContext";

/**
 * Kerangka halaman dashboard: sidebar tetap + topbar + area konten.
 * `config` menentukan menu & elemen khas tiap role.
 */
const DashboardLayout = ({ config }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        items={config.items}
        groups={config.groups}
        sectionLabel={config.sectionLabel}
        helpCard={config.helpCard}
        onLogout={handleLogout}
      />

      <div className="lg:pl-64">
        <Topbar
          onOpenSidebar={() => setSidebarOpen(true)}
          left={config.topbarLeft}
          user={user}
          onLogout={handleLogout}
        />
        <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
