import { formatDateTime, formatRupiah, formatShortDate } from "./format";
import { labelPembayaran } from "./penulis";

/** Warna donut berurutan untuk distribusi status. */
export const WARNA_STATUS = [
  "#2563EB",
  "#7C3AED",
  "#EA580C",
  "#0D9488",
  "#16A34A",
  "#DC2626",
  "#0891B2",
  "#CA8A04",
];

/** Naskah dari API admin -> bentuk yang dipakai tabel panel. */
export const naskahKeUI = (item) => ({
  id: item.id_naskah,
  kode: item.kode_pesanan ?? "—",
  judul: item.judul ?? "—",
  penulis: item.penulis?.nama ?? "—",
  daftarPenulis:
    Array.isArray(item.daftar_penulis) && item.daftar_penulis.length > 0
      ? item.daftar_penulis
      : [
          {
            nama: item.penulis?.nama ?? "—",
            institusi: item.institusi_asal || item.penulis?.institusi || "",
          },
        ],
  institusi: item.penulis?.institusi || item.institusi_asal || "—",
  email: item.penulis?.email ?? "",
  kontak: item.penulis?.no_kontak ?? "",
  paket: item.layanan?.nama ?? "—",
  tanggal: item.tanggal_pesan ? formatShortDate(item.tanggal_pesan) : "—",
  tanggalMentah: item.tanggal_pesan ?? null,
  status: item.status?.nama ?? "—",
  idStatus: item.status?.id_status ?? null,
  admin: item.admin ?? null,
  pembayaran: labelPembayaran(item.pembayaran?.status),
  statusPembayaran: item.pembayaran?.status ?? null,
  jumlahBayar: item.pembayaran?.jumlah ?? 0,
  jumlahPenulis: item.daftar_penulis?.length || item.jumlah_penulis || 1,
  jumlahBab: item.jumlah_bab ?? 1,
  catatanRevisi: item.catatan_revisi ?? "",
  catatanPenulis: item.catatan_penulis ?? "",
  berkasUrl: item.berkas_url,
  detail: item,
});

/** Pembayaran dari API admin -> bentuk yang dipakai tabel pembayaran. */
export const pembayaranKeUI = (item) => ({
  id: item.id_naskah,
  idPembayaran: item.pembayaran?.id_pembayaran ?? null,
  kode: item.kode_pesanan ?? "—",
  judul: item.judul ?? "—",
  penulis: item.penulis?.nama ?? "—",
  paket: item.layanan?.nama ?? "—",
  jumlah: item.pembayaran?.jumlah ?? 0,
  jumlahTeks: formatRupiah(item.pembayaran?.jumlah),
  waktu: item.pembayaran?.tanggal_unggah
    ? formatDateTime(item.pembayaran.tanggal_unggah)
    : "—",
  bank: item.pembayaran?.bank_asal || "—",
  pengirim: item.pembayaran?.nama_pengirim || "—",
  status: labelPembayaran(item.pembayaran?.status),
  statusMentah: item.pembayaran?.status ?? null,
  alasan: item.pembayaran?.catatan_admin ?? "",
  buktiUrl: item.pembayaran?.bukti_url ?? null,
});

export const layananKeUI = (item) => ({
  id: item.id_layanan,
  nama: item.nama_layanan ?? "—",
  deskripsi: item.deskripsi ?? "",
  biaya: item.biaya ?? 0,
  satuan: item.satuan ?? "paket",
  ketentuan: item.ketentuan ?? "",
  benefit: item.benefit ?? "",
  maksPenulis: item.maks_penulis,
  bestseller: Boolean(item.bestseller),
  dipakai: item.dipakai ?? 0,
  status: item.aktif ? "Aktif" : "Nonaktif",
  aktif: Boolean(item.aktif),
  urutan: item.urutan ?? 0,
});

export const statusKeUI = (item) => ({
  id: item.id_status,
  id_status: item.id_status,
  nama: item.nama_status ?? "—",
  nama_status: item.nama_status ?? "—",
  deskripsi: item.deskripsi ?? "",
  urutan: item.urutan ?? 0,
  terhubung: Boolean(item.terhubung),
  dipakai: item.dipakai ?? 0,
});

export const penggunaKeUI = (item) => ({
  ...item,
  status: item.aktif ? "Aktif" : "Nonaktif",
});

export const logKeUI = (item) => {
  const waktu = item.created_at ? new Date(item.created_at) : null;
  return {
    id: item.id_log,
    tanggal: waktu ? formatShortDate(waktu) : "—",
    jam: waktu
      ? `${String(waktu.getHours()).padStart(2, "0")}.${String(
          waktu.getMinutes()
        ).padStart(2, "0")} WIB`
      : "—",
    waktu: item.created_at,
    pengguna: item.pengguna || "Sistem",
    role: item.role || "penulis",
    aksi: item.aksi || "—",
    objek: item.objek || "—",
    detail: item.detail || "",
  };
};

export const templateKeUI = (item) => ({
  id: item.id_template,
  nama: item.nama ?? "—",
  deskripsi: item.deskripsi ?? "",
  subjek: item.subjek ?? "",
  isi: item.isi ?? "",
  jenis: item.jenis ?? "email",
  diperbarui: item.diperbarui ? formatShortDate(item.diperbarui) : "—",
  dibuat: item.created_at ? formatShortDate(item.created_at) : "—",
});

/** "2026-11" -> "Nov" untuk label grafik batang. */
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

export const trenKeUI = (daftar = []) =>
  daftar.map((item, index) => {
    const [, bulan] = String(item.bulan ?? "").split("-");
    return {
      bulan: BULAN_SINGKAT[Number(bulan) - 1] ?? item.bulan,
      nilai: Number(item.jumlah ?? 0),
      aktif: index === daftar.length - 1,
    };
  });

export const distribusiKeUI = (daftar = []) =>
  daftar
    .filter((item) => Number(item.jumlah ?? 0) > 0)
    .map((item, index) => ({
      label: item.nama,
      value: Number(item.jumlah ?? 0),
      color: WARNA_STATUS[index % WARNA_STATUS.length],
    }));

export const aktivitasKeUI = (daftar = []) =>
  daftar.map((item) => ({
    nama: item.pengguna,
    aksi: item.aksi,
    detail: item.detail,
    role: item.role,
    waktu: item.created_at
      ? formatDateTime(item.created_at).split(", ")[1] ?? formatShortDate(item.created_at)
      : "—",
  }));
