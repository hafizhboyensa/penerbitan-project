const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];
const BULAN_SINGKAT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

/** "Selamat pagi/siang/sore/malam" berdasarkan jam lokal. */
export const greeting = (date = new Date()) => {
  const jam = date.getHours();
  if (jam < 11) return "Selamat pagi";
  if (jam < 15) return "Selamat siang";
  if (jam < 18) return "Selamat sore";
  return "Selamat malam";
};

/** "Jumat, 27 November 2026" */
export const formatLongDate = (date = new Date()) => {
  const d = new Date(date);
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};

/** "27 Nov 2026" */
export const formatShortDate = (date = new Date()) => {
  const d = new Date(date);
  return `${d.getDate()} ${BULAN_SINGKAT[d.getMonth()]} ${d.getFullYear()}`;
};

/** "27 Nov 2026, 14.05" */
export const formatDateTime = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";
  const jam = String(d.getHours()).padStart(2, "0");
  const menit = String(d.getMinutes()).padStart(2, "0");
  return `${formatShortDate(d)}, ${jam}.${menit}`;
};

/** "9 jam lalu", lalu jatuh ke tanggal singkat setelah 7 hari. */
export const formatRelativeTime = (date) => {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return "—";

  const detik = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (detik < 60) return "Baru saja";
  if (detik < 3600) return `${Math.floor(detik / 60)} menit lalu`;
  if (detik < 86400) return `${Math.floor(detik / 3600)} jam lalu`;
  if (detik < 7 * 86400) return `${Math.floor(detik / 86400)} hari lalu`;
  return formatShortDate(d);
};

/** "Rp 500.000" */
export const formatRupiah = (angka) =>
  `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;

/** Ambil inisial maksimal 2 huruf dari nama, mengabaikan gelar. */
export const initials = (nama = "") => {
  const bersih = String(nama)
    .split(",")[0]
    .replace(/\b(Dr|Prof|Ir|Hj|H|Drs|S\.Pd|M\.Pd|S\.Kom|M\.T)\b\.?/gi, "")
    .trim();
  const kata = bersih.split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return (kata[0][0] + kata[1][0]).toUpperCase();
};

/** Nama depan saja untuk sapaan (tanpa gelar). */
export const firstName = (nama = "") => {
  const bersih = String(nama)
    .split(",")[0]
    .replace(/\b(Dr|Prof|Ir|Hj|H|Drs)\b\.?/gi, "")
    .trim();
  return bersih.split(/\s+/)[0] || "Penulis";
};

export const roleLabel = (role) =>
  ({
    super_admin: "Super Admin",
    admin: "Admin Operasional",
    penulis: "Penulis",
  }[role] ?? "Pengguna");

/** Ubah "27 Nov 2026" menjadi Date agar bisa diurutkan. */
export const parseShortDate = (teks) => {
  if (!teks) return new Date(0);
  const [tgl, bln, thn] = String(teks).split(" ");
  const idx = BULAN_SINGKAT.indexOf(bln);
  if (idx === -1) return new Date(0);
  return new Date(Number(thn), idx, Number(tgl));
};
