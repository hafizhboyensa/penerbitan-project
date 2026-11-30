import { Outlet } from "react-router-dom";
import PenulisNavbar from "./PenulisNavbar";

const KONTAK_WHATSAPP = [
  { label: "WhatsApp Admin 1", href: "https://wa.me/6283892363757" },
  { label: "WhatsApp Admin 2", href: "https://wa.me/6283892363731" },
];

/**
 * Kerangka area penulis: navbar atas (tanpa sidebar) + konten + footer ringkas.
 * Menu utama ada di PenulisNavbar.
 */
const PenulisLayout = () => (
  <div className="flex min-h-screen flex-col bg-surface">
    <PenulisNavbar />

    <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-8 sm:px-8">
      <Outlet />
    </main>

    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-6 text-sm leading-5 text-muted-light sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© 2026 CV. Literasi Langsung Terbit. Hak cipta dilindungi.</p>

        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>Butuh bantuan?</span>
          {KONTAK_WHATSAPP.map((kontak, index) => (
            <span key={kontak.href} className="flex items-center gap-2">
              {index > 0 && <span className="text-slate-300">·</span>}
              <a
                href={kontak.href}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-navy-700 hover:underline"
              >
                {kontak.label}
              </a>
            </span>
          ))}
        </p>
      </div>
    </footer>
  </div>
);

export default PenulisLayout;
