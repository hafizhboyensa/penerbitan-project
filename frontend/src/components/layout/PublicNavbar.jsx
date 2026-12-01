import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getHomePath } from "../../utils/roles";
import { useLogo } from "../../lib/logo";

const NAV_LINKS = [
  { href: "#tentang", label: "Tentang Kami" },
  { href: "#cara-kerja", label: "Cara Kerja" },
  { href: "#paket", label: "Paket" },
  { href: "#kontak", label: "Kontak" },
];

/**
 * Navbar halaman publik non-auth (landing page).
 * Latar putih semi-transparan, menempel di atas saat halaman di-scroll.
 */
const PublicNavbar = () => {
  const { user, logout } = useAuth();
  const logo = useLogo();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-[1280px] items-center justify-between gap-6 px-6">
        <a href="#top" className="flex shrink-0 items-center gap-2.5 rounded-lg">
          <img
            src={logo}
            className="h-10 w-[59px] object-contain"
            alt="Logo Langsung Terbit"
          />
          <div className="flex flex-col items-start">
            <span className="font-inter text-[15px] font-extrabold leading-[15px] tracking-[0.06em] text-[#0F172B]">
              Langsung Terbit
            </span>
            <span className="mt-1 font-inter text-[10px] font-semibold leading-[10px] tracking-[0.14em] text-[#62748E]">
              CV · Literasi Langsung Terbit
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium leading-5 text-[#45556C] transition-colors hover:bg-slate-100/70 hover:text-[#1E3A5F]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <>
              <Link
                to={getHomePath(user.role)}
                className="flex h-10 cursor-pointer items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold text-[#314158] transition-colors hover:bg-slate-100"
              >
                Dashboard
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex h-10 cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-[#1E3A5F] transition-colors hover:bg-slate-50"
              >
                Keluar
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex h-10 cursor-pointer items-center whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold text-[#314158] transition-colors hover:bg-slate-100"
              >
                Masuk
              </Link>
              <Link
                to="/register"
                className="flex h-10 cursor-pointer items-center whitespace-nowrap rounded-lg bg-[#1E3A5F] px-4 text-sm font-semibold text-white shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)] transition-colors hover:bg-[#172E4B]"
              >
                Daftar
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

/**
 * Navbar halaman autentikasi (login & register).
 * Latar biru semi-transparan dengan blur, tetap menempel saat halaman di-scroll.
 */
export const PublicAuthNavbar = () => {
  const logo = useLogo();

  return (
  <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#1E3A5F]/90 backdrop-blur-md">
    <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-6 py-5">
      <Link to="/" className="flex items-center gap-2.5 rounded-lg">
        <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-lg bg-white px-1.5 shadow-[0_1px_3px_0_rgba(0,0,0,0.1),0_1px_2px_-1px_rgba(0,0,0,0.1)]">
          <img
            src={logo}
            className="h-[30px] w-11 object-contain"
            alt="Logo Langsung Terbit"
          />
        </div>
        <div className="flex flex-col items-start">
          <span className="text-[15px] font-extrabold leading-[15px] tracking-[0.06em] text-white">
            Langsung Terbit
          </span>
          <span className="mt-1 text-[10px] font-semibold leading-[10px] tracking-[0.14em] text-[#C3D2E4]">
            CV · Literasi Langsung Terbit
          </span>
        </div>
      </Link>

      <Link
        to="/"
        className="flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-[#E1E9F2] transition-colors hover:text-white"
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4 shrink-0"
        >
          <path
            d="M10 12L6 8L10 4"
            stroke="currentColor"
            strokeWidth="1.33333"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12.6667 8H6"
            stroke="currentColor"
            strokeWidth="1.33333"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-sm font-medium leading-5">Beranda</span>
      </Link>
    </div>
  </header>
  );
};

export default PublicNavbar;
