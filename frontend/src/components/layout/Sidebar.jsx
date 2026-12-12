import { useCallback, useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { IconLogout, IconX } from "../icons";
import api from "../../lib/api";
import { useLogo } from "../../lib/logo";

/**
 * Sidebar untuk panel admin & super admin.
 * `items`: [{ to, label, icon, end, badge }]
 * `helpCard`: konten bantuan opsional.
 */
const Sidebar = ({ open, onClose, items = [], groups, sectionLabel, helpCard, onLogout }) => {
  const logo = useLogo();
  const location = useLocation();
  const [statistik, setStatistik] = useState({
    pembayaran_menunggu: 0,
    naskah_baru: 0,
  });

  const ambilStatistik = useCallback(async () => {
    try {
      const res = await api.get("/admin/statistik");
      setStatistik({
        pembayaran_menunggu: Number(res.data?.pembayaran_menunggu ?? 0),
        naskah_baru: Number(res.data?.naskah_baru ?? 0),
      });
    } catch {
      // Badge pendukung; gangguan statistik tidak boleh menghalangi navigasi.
    }
  }, []);

  useEffect(() => {
    ambilStatistik();
    const timer = setInterval(ambilStatistik, 30000);
    const segarkan = () => ambilStatistik();
    window.addEventListener("panel-statistik-updated", segarkan);
    return () => {
      clearInterval(timer);
      window.removeEventListener("panel-statistik-updated", segarkan);
    };
  }, [ambilStatistik]);

  useEffect(() => {
    ambilStatistik();
  }, [location.pathname, ambilStatistik]);

  const kelompokDasar = groups ?? [{ label: sectionLabel, items }];
  const kelompok = kelompokDasar.map((grup) => ({
    ...grup,
    items: grup.items.map((item) => {
      if (item.to === "/panel/pembayaran") {
        return { ...item, badge: statistik.pembayaran_menunggu };
      }
      if (item.to === "/panel/naskah") {
        return { ...item, badge: statistik.naskah_baru };
      }
      return item;
    }),
  }));

  const panel = (
    <div className="flex h-full w-64 flex-col bg-navy-900">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-14 items-center justify-center rounded-lg bg-white shadow-sm">
            <img
              src={logo}
              className="h-[30px] w-11 object-contain"
              alt="Logo Langsung Terbit"
            />
          </div>
          <div>
            <p className="text-[15px] font-extrabold leading-[15px] tracking-[0.06em] text-white">
              Langsung Terbit
            </p>
            <p className="mt-1 text-[10px] font-semibold leading-[10px] tracking-[0.14em] text-navy-200">
              CV · Penerbit Buku
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup menu"
          className="ml-auto rounded-lg p-2 text-navy-200 hover:bg-white/10 hover:text-white lg:hidden"
        >
          <IconX className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto pb-4">
        {kelompok.map((grup) => (
          <div key={grup.label ?? "menu"}>
            {grup.label && <p className="sidebar-section">{grup.label}</p>}

            <div className="space-y-1 px-3">
              {grup.items.map((item) => {
                const Ikon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `sidebar-link ${isActive ? "sidebar-link-active" : ""}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {Ikon && <Ikon className="h-5 w-5 shrink-0" />}
                        <span className="flex-1">{item.label}</span>
                        {typeof item.badge === "number" && item.badge > 0 && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-bold leading-4 ${
                              isActive ? "bg-navy-900/10 text-ink" : "bg-white/15 text-white"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {helpCard}

      {/* Logout */}
      <div className="border-t border-white/10 p-3">
        <button type="button" onClick={onLogout} className="sidebar-link w-full">
          <IconLogout className="h-5 w-5 shrink-0" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">{panel}</aside>

      {/* Mobile drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-navy-950/60 transition-opacity ${
            open ? "opacity-100" : "opacity-0"
          }`}
          onClick={onClose}
        />
        <div
          className={`absolute inset-y-0 left-0 shadow-panel transition-transform duration-200 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          {panel}
        </div>
      </div>
    </>
  );
};

export default Sidebar;
