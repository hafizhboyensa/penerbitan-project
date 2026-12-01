import { formatRelativeTime } from "./format";

const LABEL_PEMBAYARAN = {
  menunggu: "Menunggu",
  terkonfirmasi: "Terkonfirmasi",
  ditolak: "Ditolak",
};

export const labelPembayaran = (status) =>
  LABEL_PEMBAYARAN[String(status ?? "").toLowerCase()] ?? "—";

export const statusPipeline = (daftar = []) =>
  daftar
    .filter((item) => item.terhubung)
    .sort((a, b) => (a.urutan ?? 999) - (b.urutan ?? 999));

export const hitungTahap = (status, pipeline = []) => {
  if (!status || pipeline.length === 0) return 0;

  const langsung = pipeline.findIndex(
    (item) => item.id_status === status.id_status
  );
  if (langsung !== -1) return langsung + 1;

  if (String(status.nama ?? "").toLowerCase() === "perlu revisi") return 1;

  const urutan = Number(status.urutan ?? 999);
  const lewat = pipeline.filter((item) => Number(item.urutan ?? 999) < urutan);
  return Math.max(1, Math.min(lewat.length, pipeline.length));
};

export const notifikasiKeUI = (item) => ({
  id: item.id_notifikasi,
  idNaskah: item.id_naskah,
  jenis: item.jenis || "umum",
  judul: item.judul || "Notifikasi",
  isi: item.pesan || "",
  waktu: formatRelativeTime(item.tanggal_kirim),
  belumDibaca: !item.sudah_dibaca,
  kodePesanan: item.kode_pesanan ?? null,
});
