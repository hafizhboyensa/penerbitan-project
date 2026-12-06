import { roleLabel } from "../../lib/format";

/**
 * Varian warna untuk badge status agar konsisten di seluruh aplikasi.
 * `dot` = warna titik, `text` = warna teks, `bg` = latar, `ring` = border dalam.
 */
const VARIANTS = {
  blue: { bg: "bg-blue-50", text: "text-blue-700", dot: "bg-blue-600", ring: "ring-1 ring-inset ring-blue-600/20" },
  violet: { bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-600", ring: "ring-1 ring-inset ring-violet-600/20" },
  orange: { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500", ring: "ring-1 ring-inset ring-orange-500/20" },
  teal: { bg: "bg-teal-50", text: "text-teal-700", dot: "bg-teal-600", ring: "ring-1 ring-inset ring-teal-600/20" },
  green: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-600", ring: "ring-1 ring-inset ring-emerald-600/20" },
  amber: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500", ring: "ring-1 ring-inset ring-amber-500/30" },
  red: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-600", ring: "ring-1 ring-inset ring-red-600/20" },
  slate: { bg: "bg-slate-100", text: "text-slate-700", dot: "bg-slate-400", ring: "ring-1 ring-inset ring-slate-500/20" },
};

/** Peta status naskah -> varian warna. */
export const STATUS_VARIANTS = {
  "Naskah Diterima": "blue",
  "Proses Editing": "violet",
  "Pengajuan ISBN": "orange",
  "Proses Cetak": "teal",
  Terbit: "green",
  "Perlu Revisi": "red",
  Menunggu: "amber",
  "Menunggu Konfirmasi": "amber",
  Terkonfirmasi: "green",
  Ditolak: "red",
  Aktif: "green",
  Nonaktif: "slate",
};

/** Peta paket -> varian warna chip. */
export const PAKET_VARIANTS = {
  "Paket Hemat": "orange",
  "Paket Standar": "blue",
  "Paket Komplit": "teal",
  "Paket Konversi Buku": "violet",
  "Buku Kolaborasi": "teal",
  "Paket Profesional": "slate",
};

const Badge = ({ children, variant = "slate", dot = true, className = "" }) => {
  const v = VARIANTS[variant] ?? VARIANTS.slate;
  return (
    <span className={`badge ${v.bg} ${v.text} ${v.ring} ${className}`}>
      {dot && <span className={`badge-dot ${v.dot}`} />}
      {children}
    </span>
  );
};

export const StatusBadge = ({ status, dot = true, variant }) => (
  <Badge variant={variant ?? STATUS_VARIANTS[status] ?? "slate"} dot={dot}>
    {status}
  </Badge>
);

export const PaketBadge = ({ paket, variant }) => (
  <Badge variant={variant ?? PAKET_VARIANTS[paket] ?? "slate"} dot={false}>
    {paket}
  </Badge>
);

/** Varian warna badge untuk tiap role pengguna. */
export const ROLE_VARIANTS = {
  super_admin: "amber",
  admin: "violet",
  penulis: "blue",
};

export const RoleBadge = ({ role }) => (
  <Badge variant={ROLE_VARIANTS[role] ?? "slate"}>{roleLabel(role)}</Badge>
);

export default Badge;
