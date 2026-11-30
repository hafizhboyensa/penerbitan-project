import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { IconBell, IconChevronDown, IconLogout, IconMenu, IconUser } from "../icons";
import { initials, roleLabel } from "../../lib/format";
import { getProfilePath } from "../../utils/roles";

const Topbar = ({ onOpenSidebar, left, user, onLogout }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-md sm:px-8">
      <button
        type="button"
        onClick={onOpenSidebar}
        aria-label="Buka menu"
        className="rounded-lg p-2 text-muted hover:bg-slate-100 lg:hidden"
      >
        <IconMenu className="h-5 w-5" />
      </button>

      <div className="min-w-0 flex-1">{left}</div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Notifikasi"
          className="relative flex h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-slate-100"
        >
          <IconBell className="h-5 w-5" />
          <span className="absolute right-2 top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold leading-none text-white">
            3
          </span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="flex min-h-[44px] items-center gap-2.5 rounded-lg p-1 pr-2 transition-colors hover:bg-slate-100"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-700">
              {initials(user?.nama_lengkap)}
            </span>
            <span className="hidden min-w-0 flex-col items-start text-left sm:flex">
              <span className="max-w-[160px] truncate text-sm font-semibold leading-5 text-ink">
                {user?.nama_lengkap ?? "Pengguna"}
              </span>
              <span className="text-xs leading-4 text-muted-light">{roleLabel(user?.role)}</span>
            </span>
            <IconChevronDown className="h-4 w-4 text-slate-400" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-panel"
            >
              <div className="border-b border-line px-4 py-3">
                <p className="truncate text-sm font-semibold text-ink">{user?.nama_lengkap}</p>
                <p className="truncate text-xs text-muted-light">{user?.email}</p>
              </div>
              <Link
                to={getProfilePath(user?.role)}
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-muted hover:bg-slate-50"
              >
                <IconUser className="h-4 w-4" />
                Profil Saya
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogout?.();
                }}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <IconLogout className="h-4 w-4" />
                Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
