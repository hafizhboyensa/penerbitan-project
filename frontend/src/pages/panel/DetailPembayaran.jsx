import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import { StatusBadge } from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import {
  IconChevronLeft,
  IconCheckCircle,
  IconX,
  IconDownload,
  IconEye,
  IconFile,
  IconFileText,
} from "../../components/icons";
import api, { downloadBlob, getErrorMessage } from "../../lib/api";
import { pembayaranKeUI } from "../../lib/admin";
import { formatDateTime, formatRupiah } from "../../lib/format";

const DetailPembayaran = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [pesanSukses, setPesanSukses] = useState("");
  const [riwayat, setRiwayat] = useState([]);
  const [preview, setPreview] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [memuatPreview, setMemuatPreview] = useState(false);

  const [modalVerifikasi, setModalVerifikasi] = useState(false);
  const [modalTolak, setModalTolak] = useState(false);
  const [tolakMode, setTolakMode] = useState(false);
  const [alasanTolak, setAlasanTolak] = useState("");
  const [formError, setFormError] = useState("");
  const [memproses, setMemproses] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/pembayaran");
      const daftar = (res.data.pembayaran ?? []).map(pembayaranKeUI);
      const item = daftar.find((p) => String(p.idPembayaran) === String(id));

      if (!item) {
        setError("Data pembayaran tidak ditemukan.");
      } else {
        setDetail(item);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat detail pembayaran."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    if (detail?.idPembayaran) {
      api
        .get(`/admin/pembayaran/${detail.idPembayaran}/riwayat`)
        .then((res) => setRiwayat(res.data.riwayat ?? []))
        .catch(() => setRiwayat([]));
    } else {
      setRiwayat([]);
    }
  }, [detail]);

  useEffect(() => {
    let currentUrl = "";
    async function ambil() {
      if (!preview?.url) {
        setPreviewUrl("");
        return;
      }
      setMemuatPreview(true);
      try {
        const url = preview.url.replace(/^\/api/, "");
        const res = await api.get(url, { responseType: "blob" });
        const blob = new Blob([res.data], {
          type: res.headers["content-type"] || "image/jpeg",
        });
        currentUrl = URL.createObjectURL(blob);
        setPreviewUrl(currentUrl);
      } catch {
        setPreviewUrl("");
      } finally {
        setMemuatPreview(false);
      }
    }
    ambil();
    return () => {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [preview]);

  const handleVerifikasi = async () => {
    if (memproses || !detail) return;
    setMemproses(true);
    setFormError("");
    setError("");
    try {
      await api.patch(`/admin/pembayaran/${detail.idPembayaran}/konfirmasi`, {});
      setPesanSukses(`Pembayaran pesanan ${detail.kode} berhasil dikonfirmasi.`);
      setModalVerifikasi(false);
      await muat();
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal mengonfirmasi pembayaran."));
    } finally {
      setMemproses(false);
    }
  };

  const mintaTolak = (e) => {
    e.preventDefault();
    if (memproses || !detail) return;

    if (!alasanTolak.trim()) {
      setFormError("Alasan penolakan wajib diisi.");
      return;
    }

    setFormError("");
    setModalTolak(true);
  };

  const handleTolak = async () => {
    if (memproses || !detail) return;

    setMemproses(true);
    setFormError("");
    setError("");
    try {
      await api.patch(`/admin/pembayaran/${detail.idPembayaran}/tolak`, {
        catatan: alasanTolak.trim(),
      });
      setPesanSukses(`Pembayaran pesanan ${detail.kode} telah ditolak.`);
      setModalTolak(false);
      setTolakMode(false);
      setAlasanTolak("");
      await muat();
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menolak pembayaran."));
      setModalTolak(false);
    } finally {
      setMemproses(false);
    }
  };

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Bukti Pembayaran" subtitle="Memuat data..." />
      </div>
    );
  }

  if (error && !detail) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Bukti Pembayaran" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/pembayaran")}
              className="btn-outline mt-4"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
          </div>
        </Card>
      </div>
    );
  }

  const isMenunggu = detail.statusMentah === "menunggu";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Bukti Pembayaran"
        subtitle={`Informasi rincian & verifikasi transfer pembayaran pesanan ${detail.kode}`}
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/pembayaran")}
            className="btn-ghost"
            disabled={memproses}
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      {pesanSukses && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesanSukses}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <Card>
        <div className="border-b border-line px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="card-title">Detail Pembayaran</h2>
            <p className="card-subtitle">Rincian pesanan dan data pengirim transfer</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={detail.status} />
            <button
              type="button"
              onClick={() => navigate(`/panel/naskah/${detail.id}`)}
              className="btn-outline btn-sm"
            >
              <IconFileText className="h-4 w-4" />
              Lihat Detail Naskah
            </button>
          </div>
        </div>

        <div className="px-5 py-5 space-y-6">
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Kode Pesanan</dt>
              <dd className="mt-1 font-mono text-sm font-semibold text-ink">{detail.kode}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Layanan</dt>
              <dd className="mt-1 text-sm text-ink">{detail.paket}</dd>
            </div>

            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Judul Naskah</dt>
              <dd className="mt-1 text-sm font-semibold text-ink leading-5">{detail.judul}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Penulis</dt>
              <dd className="mt-1 text-sm text-ink">{detail.penulis}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Nominal Pembayaran</dt>
              <dd className="mt-1 text-base font-bold text-navy-700">{detail.jumlahTeks}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Bank Pengirim</dt>
              <dd className="mt-1 text-sm text-ink">{detail.bank}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Nama Pengirim</dt>
              <dd className="mt-1 text-sm text-ink">{detail.pengirim}</dd>
            </div>

            <div>
              <dt className="text-xs font-medium text-muted-light uppercase tracking-wider">Waktu Unggah Bukti</dt>
              <dd className="mt-1 text-sm text-ink">{detail.waktu}</dd>
            </div>
          </dl>

          {detail.alasan && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
              <h3 className="text-xs font-semibold text-red-800 uppercase tracking-wider">Catatan / Alasan Penolakan</h3>
              <p className="mt-1 text-sm text-red-700">{detail.alasan}</p>
            </div>
          )}

          <div className="border-t border-line pt-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">Bukti Pembayaran</h3>
              {detail.buktiUrl && (
                <button
                  type="button"
                  onClick={() => downloadBlob(detail.buktiUrl, `Bukti-${detail.kode}.jpg`)}
                  className="btn-outline btn-sm"
                  title="Unduh Berkas Bukti"
                >
                  <IconDownload className="h-4 w-4" />
                  Unduh
                </button>
              )}
            </div>

            {detail.buktiUrl ? (
              <div className="overflow-hidden rounded-lg border border-line bg-slate-50">
                <img
                  src={detail.buktiUrl}
                  alt={`Bukti pembayaran ${detail.kode}`}
                  className="mx-auto max-h-[480px] object-contain"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.style.display = "none";
                    e.target.nextSibling.style.display = "flex";
                  }}
                />
                <div className="hidden flex-col items-center justify-center py-12 px-4 text-center">
                  <IconFile className="h-12 w-12 text-slate-400 mb-2" />
                  <p className="text-sm font-medium text-ink">Berkas Bukti Pembayaran</p>
                  <p className="text-xs text-muted-light mt-1">Klik unduh untuk membuka atau menyimpan berkas.</p>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-sm text-muted-light">
                Tidak ada berkas bukti pembayaran.
              </div>
            )}
          </div>

          {isMenunggu && !tolakMode && (
            <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => {
                  setTolakMode(true);
                  setFormError("");
                  setAlasanTolak("");
                }}
                className="btn-ghost text-red-600"
                disabled={memproses}
              >
                <IconX className="h-4 w-4" />
                Tolak Pembayaran
              </button>
              <button
                type="button"
                onClick={() => setModalVerifikasi(true)}
                className="btn-primary"
                disabled={memproses}
              >
                <IconCheckCircle className="h-4 w-4" />
                Verifikasi
              </button>
            </div>
          )}
        </div>
      </Card>

      {tolakMode && (
        <Card>
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title text-red-600">Penolakan Pembayaran</h2>
            <p className="card-subtitle">
              Berikan alasan penolakan agar penulis mengetahui penyebab bukti transfer tidak dapat diverifikasi.
            </p>
          </div>
          <form onSubmit={mintaTolak} className="space-y-4 px-5 py-5">
            <div>
              <label htmlFor="alasan-tolak" className="label">
                Alasan Penolakan
              </label>
              <textarea
                id="alasan-tolak"
                rows={3}
                className="input min-h-[90px] resize-y py-3"
                placeholder="Contoh: Bukti transfer buram / nominal tidak sesuai…"
                value={alasanTolak}
                onChange={(e) => {
                  setAlasanTolak(e.target.value);
                  setFormError("");
                }}
              />
            </div>

            {formError && (
              <p className="text-sm text-red-600">{formError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setTolakMode(false);
                  setAlasanTolak("");
                  setFormError("");
                }}
                className="btn-outline"
                disabled={memproses}
              >
                Batal
              </button>
              <button
                type="submit"
                className="btn-primary bg-red-600 hover:bg-red-700"
                disabled={memproses}
              >
                {memproses ? "Memproses…" : "Kirim Penolakan"}
              </button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Riwayat Pembayaran</h2>
          <p className="card-subtitle">Jejak perubahan pembayaran</p>
        </div>
        <div className="px-5 py-5">
          {riwayat.length ? (
            <ol className="space-y-4 border-l border-line pl-5">
              {riwayat.map((r) => (
                <li
                  key={r.id}
                  className="relative border-b border-line pb-4 last:border-b-0 last:pb-0"
                >
                  <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-navy-600 ring-4 ring-white" />
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold capitalize ${
                          r.status === "terkonfirmasi"
                            ? "text-blue-700"
                            : r.status === "ditolak"
                              ? "text-red-600"
                              : "text-slate-600"
                        }`}
                      >
                        {r.status || "Status diperbarui"}
                      </p>
                      <p className="text-xs text-muted-light">
                        {formatDateTime(r.waktu)}
                      </p>
                      <p className="mt-1 text-sm text-muted break-words">
                        {formatRupiah(r.jumlah)}
                        {r.bank && r.bank !== "—" ? ` · ${r.bank}` : ""}
                        {r.pengirim && r.pengirim !== "—"
                          ? ` · ${r.pengirim}`
                          : ""}
                      </p>
                    </div>
                    {r.buktiUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreview({
                            url: r.buktiUrl,
                            title: `Bukti Pembayaran ${r.kode}`,
                            filename: `Riwayat-Bukti-${r.kode}.jpg`,
                          })
                        }
                        className="btn-outline btn-sm shrink-0"
                      >
                        <IconEye className="h-4 w-4" />
                        Lihat Bukti
                      </button>
                    )}
                  </div>
                  {r.catatan && (
                    <p className="mt-1 rounded-lg border border-line bg-slate-50/60 px-3 py-2 text-xs text-muted">
                      <span className="font-semibold">Catatan admin:</span>{" "}
                      {r.catatan}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-light">
              Belum ada riwayat pembayaran.
            </p>
          )}
        </div>
      </Card>

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title || "Bukti Pembayaran"}
        size="lg"
        footer={
          <div className="flex items-center justify-between w-full">
            <button
              type="button"
              onClick={() =>
                downloadBlob(preview?.url, preview?.filename || "bukti-pembayaran")
              }
              className="btn-primary"
            >
              <IconDownload className="h-4 w-4" />
              Download Berkas
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="btn-outline"
            >
              Tutup
            </button>
          </div>
        }
      >
        <div className="flex h-[480px] w-full items-center justify-center overflow-hidden rounded-lg border border-line bg-slate-100">
          {memuatPreview ? (
            <div className="text-center text-sm text-muted-light">
              Memuat pratinjau bukti bayar…
            </div>
          ) : previewUrl ? (
            <img
              src={previewUrl}
              alt={preview?.title || "Bukti pembayaran"}
              className="h-full w-full object-contain bg-white"
            />
          ) : (
            <div className="flex flex-col items-center justify-center p-6 text-center">
              <IconFile className="h-12 w-12 text-slate-400 mb-2" />
              <p className="mt-4 text-base font-bold text-ink">
                Gagal Memuat Pratinjau
              </p>
              <p className="mt-1 text-xs text-muted-light max-w-sm">
                Pastikan file bukti masih tersedia atau gunakan tombol download.
              </p>
            </div>
          )}
        </div>
      </Modal>

      <ModalKonfirmasiSimpan
        open={modalVerifikasi}
        onBatal={() => !memproses && setModalVerifikasi(false)}
        onConfirm={handleVerifikasi}
        memuat={memproses}
        judul="Konfirmasi Pembayaran"
        isi="Apakah Anda yakin ingin mengonfirmasi pembayaran ini? Status pembayaran akan diperbarui menjadi Terkonfirmasi."
        labelTombol="Konfirmasi"
      />

      <ModalKonfirmasiSimpan
        open={modalTolak}
        onBatal={() => !memproses && setModalTolak(false)}
        onConfirm={handleTolak}
        memuat={memproses}
        judul="Konfirmasi Penolakan"
        isi="Apakah Anda yakin ingin menolak pembayaran ini? Penulis akan melihat alasan penolakan dan dapat mengunggah bukti terbaru."
        labelTombol="Tolak Pembayaran"
      />
    </div>
  );
};

export default DetailPembayaran;
