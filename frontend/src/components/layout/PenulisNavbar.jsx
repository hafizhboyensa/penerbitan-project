import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import api from "../../lib/api";
import { initials, roleLabel } from "../../lib/format";
import { notifikasiKeUI } from "../../lib/penulis";
import { useLogo } from "../../lib/logo";
import Modal from "../ui/Modal";
import {
  IconAlert,
  IconBell,
  IconBook,
  IconCheckCircle,
  IconChevronDown,
  IconFileText,
  IconLogout,
  IconMenu,
  IconPrinter,
  IconUser,
  IconWallet,
  IconX,
} from "../icons";

/** Menu area penulis. Profil Saya ada di dropdown avatar. */
const MENU = [
  { to: "/penulis/status", label: "Status Naskah Saya" },
  { to: "/penulis/pesan", label: "Pesan Naskah" },
];

const JENIS_NOTIFIKASI = {
  diterima: { icon: IconCheckCircle, cls: "bg-blue-50 text-blue-600" },
  revisi: { icon: IconAlert, cls: "bg-red-50 text-red-600" },
  pembayaran: { icon: IconWallet, cls: "bg-emerald-50 text-emerald-600" },
  cetak: { icon: IconPrinter, cls: "bg-violet-50 text-violet-600" },
  editing: { icon: IconFileText, cls: "bg-orange-50 text-orange-600" },
  terbit: { icon: IconBook, cls: "bg-emerald-50 text-emerald-600" },
};

const isMenuActive = (item, pathname) => {
  if (item.to === "/penulis/status") {
    return (
      pathname === "/penulis" ||
      pathname === "/penulis/status" ||
      pathname.startsWith("/penulis/status/")
    );
  }
  return pathname === item.to || pathname.startsWith(`${item.to}/`);
};

const linkClass = (active) =>
  `inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium leading-5 transition-colors ${
    active
      ? "bg-navy-700 font-semibold text-white shadow-sm"
      : "text-muted hover:bg-slate-100/70 hover:text-navy-700"
  }`;

/**
 * Navbar atas area penulis, mengikuti gaya PublicNavbar di landing page.
 * Tanpa sidebar: menu utama ada di sini, profil & keluar di dropdown avatar.
 */
const PenulisNavbar = () => {
  const { user, logout } = useAuth();
  const logo = useLogo();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [bukaModalKeluar, setBukaModalKeluar] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [unreadTotal, setUnreadTotal] = useState(0);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    let aktif = true;

    api
      .get("/penulis/notifikasi")
      .then((res) => {
        if (!aktif) return;
        setNotifs(
          (res.data.notifikasi ?? []).slice(0, 3).map(notifikasiKeUI)
        );
        setUnreadTotal(res.data.belum_dibaca ?? 0);
      })
      .catch(() => {
        // Badge notifikasi tidak mengganggu halaman utama saat gagal dimuat.
      });

    return () => {
      aktif = false;
    };
  }, [pathname, notifOpen]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [dropdownOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [notifOpen]);

  useEffect(() => {
    if (!dropdownOpen && !notifOpen && !menuOpen) return;
    const handler = (e) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setNotifOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [dropdownOpen, notifOpen, menuOpen]);

  const tutupSemua = () => {
    setMenuOpen(false);
    setDropdownOpen(false);
    setNotifOpen(false);
  };

  const toggleNotif = () => {
    setMenuOpen(false);
    setDropdownOpen(false);
    setNotifOpen((v) => !v);
  };

  const toggleProfil = () => {
    setMenuOpen(false);
    setNotifOpen(false);
    setDropdownOpen((v) => !v);
  };

  const tandaiSemuaDibaca = async () => {
    setNotifs((prev) =>
      prev.map((item) => ({ ...item, belumDibaca: false }))
    );
    setUnreadTotal(0);

    try {
      await api.patch("/penulis/notifikasi/dibaca-semua");
    } catch {
      // Biarkan status optimistis; halaman notifikasi akan memuat ulang data.
    }
  };

  const handleLogout = () => {
    tutupSemua();
    setBukaModalKeluar(true);
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/85 backdrop-blur-md">
        <div className="mx-auto grid h-16 w-full max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 sm:gap-4 sm:px-8">
          {/* Brand + hamburger mobile */}
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setDropdownOpen(false);
                setNotifOpen(false);
                setMenuOpen((v) => !v);
              }}
              aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
              aria-expanded={menuOpen}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-navy-700 lg:hidden"
            >
              {menuOpen ? (
                <IconX className="h-5 w-5" />
              ) : (
                <IconMenu className="h-5 w-5" />
              )}
            </button>

            <Link
              to="/penulis/status"
              onClick={tutupSemua}
              className="flex min-w-0 items-center gap-2 rounded-lg sm:gap-2.5"
            >
              <img
                src={logo}
                className="h-8 w-11 shrink-0 object-contain sm:h-10 sm:w-[59px]"
                alt="Logo Langsung Terbit"
              />
              <div className="flex min-w-0 flex-col items-start">
                <span className="max-w-full truncate text-[13px] font-extrabold leading-[15px] tracking-[0.06em] text-[#0F172B] sm:text-[15px]">
                  Langsung Terbit
                </span>
                <span className="mt-1 hidden text-[10px] font-semibold leading-[10px] tracking-[0.14em] text-[#62748E] sm:block">
                  CV · Literasi Langsung Terbit
                </span>
              </div>
            </Link>
          </div>

          {/* Menu desktop */}
          <nav className="hidden items-center justify-center gap-1 lg:flex">
            {MENU.map((item) => {
              const active = isMenuActive(item, pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={linkClass(active)}
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-end gap-1.5">
            {/* Notifikasi */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={toggleNotif}
                aria-label="Notifikasi"
                aria-haspopup="dialog"
                aria-expanded={notifOpen}
                className="relative flex h-11 w-11 items-center justify-center rounded-lg text-muted transition-colors hover:bg-slate-100 hover:text-navy-700"
              >
                <IconBell className="h-5 w-5" />
                {unreadTotal > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                    {unreadTotal}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Daftar notifikasi"
                  className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-white shadow-panel"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-ink">Notifikasi</p>
                      <p className="text-xs text-muted-light">
                        {unreadTotal > 0
                          ? `${unreadTotal} belum dibaca`
                          : "Semua sudah dibaca"}
                      </p>
                    </div>
                    <Link
                      to="/penulis/notifikasi"
                      onClick={() => setNotifOpen(false)}
                      className="shrink-0 text-xs font-semibold text-navy-700 hover:text-navy-800"
                    >
                      Lihat semua
                    </Link>
                  </div>

                  {notifs.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-muted-light">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                  <ul className="max-h-80 divide-y divide-line overflow-y-auto">
                    {notifs.map((item) => {
                      const jenis = JENIS_NOTIFIKASI[item.jenis] ?? {
                        icon: IconBell,
                        cls: "bg-slate-100 text-slate-500",
                      };
                      const JenisIcon = jenis.icon;
                      return (
                        <li key={item.id}>
                          <Link
                            to="/penulis/notifikasi"
                            onClick={() => setNotifOpen(false)}
                            className="flex gap-3 px-4 py-3 transition-colors hover:bg-slate-50"
                          >
                            <span
                              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${jenis.cls}`}
                            >
                              <JenisIcon className="h-4 w-4" />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-start gap-2">
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold leading-5 text-ink">
                                  {item.judul}
                                </span>
                                {item.belumDibaca && (
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                                )}
                              </span>
                              <span className="mt-0.5 line-clamp-2 text-xs leading-5 text-muted">
                                {item.isi}
                              </span>
                              <span className="mt-1 block text-[11px] font-medium text-muted-light">
                                {item.waktu}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                  )}

                  <div className="border-t border-line bg-slate-50/70 px-3 py-2.5">
                    <button
                      type="button"
                      onClick={tandaiSemuaDibaca}
                      disabled={unreadTotal === 0}
                      className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-navy-700 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:text-muted-light disabled:hover:bg-transparent"
                    >
                      <IconCheckCircle className="h-4 w-4" />
                      {unreadTotal === 0
                        ? "Semua sudah dibaca"
                        : "Tandai sudah dibaca"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Dropdown avatar */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={toggleProfil}
                aria-haspopup="menu"
                aria-expanded={dropdownOpen}
                className="flex min-h-[44px] items-center gap-2 rounded-lg p-1 transition-colors hover:bg-slate-100 sm:gap-2.5 sm:pr-2"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-navy-700 text-xs font-semibold text-white">
                  {initials(user?.nama_lengkap)}
                </span>
                <span className="hidden min-w-0 flex-col items-start text-left sm:flex">
                  <span className="max-w-[160px] truncate text-sm font-semibold leading-5 text-ink">
                    {user?.nama_lengkap ?? "Pengguna"}
                  </span>
                  <span className="text-xs leading-4 text-muted-light">
                    {roleLabel(user?.role)}
                  </span>
                </span>
                <IconChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" />
              </button>

              {dropdownOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-white shadow-panel"
                >
                  <div className="border-b border-line px-4 py-3">
                    <p className="truncate text-sm font-semibold text-ink">
                      {user?.nama_lengkap}
                    </p>
                    <p className="truncate text-xs text-muted-light">
                      {user?.email}
                    </p>
                  </div>
                  <Link
                    to="/penulis/profil"
                    onClick={tutupSemua}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-muted hover:bg-slate-50"
                  >
                    <IconUser className="h-4 w-4" />
                    Profil Saya
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    <IconLogout className="h-4 w-4" />
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel menu mobile */}
        {menuOpen && (
          <div className="border-t border-slate-200 bg-white lg:hidden">
            <nav className="mx-auto flex w-full max-w-[1280px] flex-col gap-1 px-4 py-3 sm:px-8">
              {MENU.map((item) => {
                const active = isMenuActive(item, pathname);
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={tutupSemua}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? "bg-navy-700 font-semibold text-white"
                        : "text-muted hover:bg-slate-100/70 hover:text-navy-700"
                    }`}
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="mt-2 flex flex-col gap-1 border-t border-line pt-3">
                <Link
                  to="/penulis/profil"
                  onClick={tutupSemua}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-slate-100/70 hover:text-navy-700"
                >
                  <IconUser className="h-4 w-4" />
                  Profil Saya
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                >
                  <IconLogout className="h-4 w-4" />
                  Keluar
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Modal Konfirmasi Logout */}
      <Modal
        open={bukaModalKeluar}
        onClose={() => setBukaModalKeluar(false)}
        title="Konfirmasi Keluar"
        size="sm"
        footer={
          <div className="flex w-full items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setBukaModalKeluar(false)}
              className="btn-outline"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={async () => {
                setBukaModalKeluar(false);
                await logout();
                navigate("/");
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              <IconLogout className="h-4 w-4" />
              Ya, Keluar
            </button>
          </div>
        }
      >
        <div className="flex items-start gap-4 py-2">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
            <IconAlert className="h-6 w-6" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink">
              Apakah Anda yakin ingin keluar dari akun ini?
            </p>
            <p className="text-xs text-muted-light">
              Anda perlu masuk kembali dengan email dan kata sandi untuk mengakses halaman penulis.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default PenulisNavbar;
