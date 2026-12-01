import { useLogo, usePengaturan } from "../../lib/logo";

const KONTAK_WHATSAPP = [
  {
    label: "WhatsApp Admin 1",
    number: "0838-9236-3757",
    href: "https://wa.me/6283892363757",
  },
  {
    label: "WhatsApp Admin 2",
    number: "0838-9236-3731",
    href: "https://wa.me/6283892363731",
  },
];

const TAUTAN_SOSIAL = [
  {
    label: "Shopee",
    handle: "literasilangsungterbit",
    href: "https://shopee.co.id/literasilangsungterbit",
    bg: "bg-[#FFEDD4]",
    color: "#CA3500",
    ikon: "shopee",
  },
  {
    label: "YouTube",
    handle: "@langsungterbit",
    href: "https://www.youtube.com/@langsungterbit",
    bg: "bg-[#FFE2E2]",
    color: "#C10007",
    ikon: "youtube",
  },
];

const IkonLokasi = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-4 h-4 mt-0.5 shrink-0"
  >
    <path
      d="M13.3333 6.66667C13.3333 9.99534 9.64067 13.462 8.40067 14.5327C8.28515 14.6195 8.14453 14.6665 8 14.6665C7.85547 14.6665 7.71485 14.6195 7.59933 14.5327C6.35933 13.462 2.66667 9.99534 2.66667 6.66667C2.66667 5.25218 3.22857 3.89563 4.22876 2.89543C5.22896 1.89524 6.58551 1.33334 8 1.33334C9.41449 1.33334 10.771 1.89524 11.7712 2.89543C12.7714 3.89563 13.3333 5.25218 13.3333 6.66667Z"
      stroke="#284870"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle
      cx="8"
      cy="6.66667"
      r="2"
      stroke="#284870"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IkonEmail = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-4 h-4 shrink-0"
  >
    <rect
      x="1.33333"
      y="2.66667"
      width="13.3333"
      height="10.6667"
      rx="1.33333"
      stroke="#284870"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14.6667 4.66667L8.67267 8.48467C8.46927 8.60281 8.23823 8.66504 8.003 8.66504C7.76778 8.66504 7.53674 8.60281 7.33334 8.48467L1.33334 4.66667"
      stroke="#284870"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IkonWhatsApp = () => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="w-4 h-4 shrink-0"
  >
    <path
      d="M1.99467 10.8946C2.0927 11.1419 2.11452 11.4128 2.05734 11.6726L1.34734 13.866C1.32446 13.9772 1.33037 14.0924 1.36452 14.2007C1.39867 14.309 1.45991 14.4068 1.54245 14.4848C1.62498 14.5628 1.72608 14.6184 1.83614 14.6464C1.9462 14.6744 2.06158 14.6738 2.17134 14.6446L4.44667 13.9793C4.69181 13.9307 4.94569 13.9519 5.17934 14.0406C6.60293 14.7054 8.21558 14.8461 9.73277 14.4378C11.25 14.0295 12.5742 13.0984 13.4718 11.8089C14.3694 10.5193 14.7828 8.95423 14.6389 7.38966C14.495 5.82509 13.8031 4.3616 12.6854 3.25742C11.5676 2.15324 10.0958 1.47932 8.52959 1.35456C6.96338 1.2298 5.40343 1.66221 4.12496 2.57552C2.8465 3.48882 1.93169 4.82432 1.54193 6.34638C1.15217 7.86845 1.31252 9.47926 1.99467 10.8946Z"
      stroke="#00A63E"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IkonSosial = ({ jenis, color }) =>
  jenis === "shopee" ? (
    <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4">
      <path
        d="M4 1.33333L2 4V13.3333C2 13.687 2.14048 14.0261 2.39052 14.2761C2.64057 14.5262 2.97971 14.6667 3.33333 14.6667H12.6667C13.0203 14.6667 13.3594 14.5262 13.6095 14.2761C13.8595 14.0261 14 13.687 14 13.3333V4L12 1.33333H4Z"
        stroke={color}
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 4H14"
        stroke={color}
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.6667 6.66667C10.6667 7.37391 10.3857 8.05219 9.88562 8.55229C9.38552 9.05238 8.70724 9.33333 8 9.33333C7.29276 9.33333 6.61448 9.05238 6.11438 8.55229C5.61428 8.05219 5.33333 7.37391 5.33333 6.66667"
        stroke={color}
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4">
      <circle cx="8" cy="8" r="6.66667" stroke={color} strokeWidth="1.33333" />
      <path
        d="M6.66667 5.33334L10.6667 8L6.66667 10.6667V5.33334Z"
        stroke={color}
        strokeWidth="1.33333"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Footer lengkap untuk landing page.
 * `id="kontak"` dipakai sebagai target anchor menu navbar.
 */
const PublicFooter = ({ className = "" }) => {
  const logo = useLogo();
  const pengaturan = usePengaturan();

  const alamat =
    pengaturan?.alamat ||
    "Jl. Apel Jaya no. 68, Kel. Kuranji, Kec. Kuranji, Padang, Sumatera Barat 25157";
  const email = pengaturan?.email || "literasilangsungterbit@gmail.com";
  const wa = KONTAK_WHATSAPP.map((item, index) => {
    const nomor = pengaturan?.[index === 0 ? "wa1" : "wa2"];
    if (!nomor) return item;
    const digit = String(nomor).replace(/\D/g, "").replace(/^0/, "62");
    return {
      ...item,
      number: nomor,
      href: `https://wa.me/${digit}`,
    };
  });

  return (
  <footer
    id="kontak"
    className={`w-full scroll-mt-20 border-t border-slate-200 bg-[#F8FAFC] ${className}`}
  >
    <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 px-6 py-14 md:grid-cols-3">
      {/* Brand Column */}
      <div>
        <div className="flex items-center gap-2.5">
          <img
            src={logo}
            className="h-10 w-[59px] object-contain"
            alt="Logo Langsung Terbit"
          />
          <div className="flex flex-col items-start">
            <span className="text-[15px] font-extrabold leading-[15px] tracking-[0.06em] text-[#0F172B]">
              Langsung Terbit
            </span>
            <span className="mt-1 text-[10px] font-semibold leading-[10px] tracking-[0.14em] text-[#62748E]">
              CV · Penerbit Buku
            </span>
          </div>
        </div>
        <p className="mt-4 max-w-[320px] text-sm leading-[22.75px] text-[#45556C]">
          Penerbit buku untuk akademisi, pendidik, mahasiswa, dan masyarakat umum
          — dari naskah hingga buku ber-ISBN.
        </p>
        <div className="mt-4 space-y-2.5">
          <div className="flex items-start gap-3">
            <IkonLokasi />
            <p className="text-sm leading-5 text-[#45556C]">{alamat}</p>
          </div>
          <div className="flex items-center gap-3">
            <IkonEmail />
            <a
              href={`mailto:${email}`}
              className="text-sm leading-5 text-[#45556C] hover:text-[#1E3A5F]"
            >
              {email}
            </a>
          </div>
        </div>
      </div>

      {/* Hubungi Admin Column */}
      <div>
        <p className="text-sm font-semibold leading-5 text-[#0F172B]">Hubungi Admin</p>
        <div className="mt-4 flex max-w-[320px] flex-col gap-2">
          {wa.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-[48px] items-center gap-2.5 rounded-lg border border-emerald-200 bg-[#F0FDF4] px-3 py-1.5 transition-colors hover:bg-emerald-100/60"
            >
              <IkonWhatsApp />
              <div className="flex flex-col">
                <span className="text-sm font-semibold leading-[17.5px] text-[#016630]">
                  {item.label}
                </span>
                <span className="text-xs leading-4 text-[#008236]">{item.number}</span>
              </div>
            </a>
          ))}
        </div>
        <p className="mt-3 max-w-[280px] text-sm leading-5 text-[#45556C]">
          Senin–Jumat, 08.00–16.00 WIB · Sabtu, 08.00–12.00 WIB
        </p>
      </div>

      {/* Social & Store Column */}
      <div>
        <p className="text-sm font-semibold leading-5 text-[#0F172B]">
          Ikuti &amp; belanja buku kami
        </p>
        <div className="mt-4 flex flex-col gap-2">
          {TAUTAN_SOSIAL.map((sosial) => (
            <a
              key={sosial.label}
              href={sosial.href}
              target="_blank"
              rel="noreferrer"
              className="-mx-1 flex min-h-[44px] items-center gap-3 rounded-lg px-1 transition-colors hover:bg-slate-100"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${sosial.bg}`}
              >
                <IkonSosial jenis={sosial.ikon} color={sosial.color} />
              </div>
              <div>
                <p className="text-xs leading-4 text-[#62748E]">{sosial.label}</p>
                <p className="text-sm font-semibold leading-5 text-[#314158]">
                  {sosial.handle}
                </p>
              </div>
            </a>
          ))}

          <a
            href="https://www.youtube.com/@langsungterbit"
            target="_blank"
            rel="noreferrer"
            className="-mx-1 flex min-h-[44px] items-center gap-2 rounded-lg px-1 text-[#1E3A5F] hover:underline"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4 shrink-0"
            >
              <path
                d="M3.33333 3.33324C3.33326 3.09864 3.39509 2.86816 3.51258 2.6651C3.63008 2.46204 3.79907 2.29357 4.0025 2.1767C4.20592 2.05984 4.43658 1.99872 4.67119 1.99952C4.90579 2.00032 5.13603 2.063 5.33866 2.18124L13.3367 6.84657C13.5385 6.96369 13.7061 7.13174 13.8226 7.33391C13.9392 7.53608 14.0006 7.7653 14.0008 7.99867C14.001 8.23203 13.94 8.46135 13.8238 8.66373C13.7076 8.8661 13.5403 9.03444 13.3387 9.15191L5.33866 13.8186C5.13603 13.9368 4.90579 13.9995 4.67119 14.0003C4.43658 14.0011 4.20592 13.94 4.0025 13.8231C3.79907 13.7062 3.63008 13.5378 3.51258 13.3347C3.39509 13.1317 3.33326 12.9012 3.33333 12.6666V3.33324Z"
                stroke="#1E3A5F"
                strokeWidth="1.33333"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="text-sm font-semibold leading-5">
              Tonton Video Ulasan Buku
            </span>
          </a>
        </div>
      </div>
    </div>

    <div className="border-t border-slate-200 px-6 py-5 text-center">
      <p className="text-sm leading-5 text-[#62748E]">
        © 2026 CV. Literasi Langsung Terbit. Hak cipta dilindungi.
      </p>
    </div>
  </footer>
  );
};

/**
 * Footer ringkas untuk halaman autentikasi (login & register).
 */
export const PublicAuthFooter = ({ className = "" }) => (
  <footer className={`py-6 px-6 text-center ${className}`}>
    <p className="text-sm leading-5 text-[#C3D2E4]">
      © 2026 CV. Literasi Langsung Terbit
    </p>
  </footer>
);

export default PublicFooter;
