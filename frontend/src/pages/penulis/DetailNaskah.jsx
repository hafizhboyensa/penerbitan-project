import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { PaketBadge, StatusBadge } from "../../components/ui/Badge";
import {
  IconChevronLeft,
  IconDownload,
  IconEye,
  IconWallet,
  IconFileText,
} from "../../components/icons";
import api, { downloadBlob, getErrorMessage } from "../../lib/api";
import { formatDateTime, formatRupiah, formatShortDate } from "../../lib/format";
import { hitungTahap, labelPembayaran, statusPipeline } from "../../lib/penulis";

const DetailNaskah = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [naskah, setNaskah] = useState(null);
  const [statusList, setStatusList] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");

  const [preview, setPreview] = useState(null); // { type: 'naskah' | 'bukti', title, filename }
  const [previewUrl, setPreviewUrl] = useState("");
  const [memuatPreview, setMemuatPreview] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resNaskah, resStatus] = await Promise.all([
        api.get(`/penulis/naskah/${id}`),
        api.get("/status-naskah"),
      ]);
      setNaskah(resNaskah.data.naskah);
      setStatusList(resStatus.data.status ?? []);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat detail naskah."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  useEffect(() => {
    let currentUrl = "";
    async function fetchPreview() {
      if (!preview || !id) {
        setPreviewUrl("");
        return;
      }
      if (preview.type === "naskah") {
        setPreviewUrl("");
        setMemuatPreview(false);
        return;
      }

      setMemuatPreview(true);
      try {
        const endpoint = `/penulis/naskah/${id}/bukti/view`;
        const res = await api.get(endpoint, {
          responseType: "blob",
        });
        const blob = new Blob([res.data], {
          type: res.headers["content-type"] || "application/octet-stream",
        });
        currentUrl = URL.createObjectURL(blob);
        setPreviewUrl(currentUrl);
      } catch (err) {
        setPreviewUrl("");
      } finally {
        setMemuatPreview(false);
      }
    }
    fetchPreview();
    return () => {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [preview, id]);

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Naskah" subtitle="Memuat data naskah…" />
      </div>
    );
  }

  if (error && !naskah) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Naskah" subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/penulis/status")}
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

  const pipeline = statusPipeline(statusList);
  const tahap = hitungTahap(naskah.status, pipeline);

  const InfoDetail = ({ label, value }) => (
    <div className="rounded-lg border border-line bg-slate-50/60 px-3.5 py-3">
      <p className="text-xs text-muted-light">{label}</p>
      <p className="mt-0.5 break-words text-sm font-medium text-ink">
        {value || "—"}
      </p>
    </div>
  );

  const ProgresHorizontal = ({ pipeline }) => (
    <div className="w-full overflow-x-auto py-4">
      <div className="flex min-w-[600px] items-center justify-between">
        {pipeline.map((item, i) => {
          const lewat = i < tahap;
          const aktif = i === tahap - 1;

          return (
            <div key={item.id_status} className="flex flex-1 items-center last:flex-none">
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white ${
                    lewat
                      ? "bg-emerald-500 text-white"
                      : aktif
                      ? "bg-navy-700 text-white shadow-md ring-navy-100"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {lewat ? "✓" : i + 1}
                </span>
                <span
                  className={`mt-2 max-w-[100px] text-center text-xs ${
                    aktif ? "font-bold text-ink" : lewat ? "text-ink" : "text-muted-light"
                  }`}
                >
                  {item.nama_status}
                </span>
              </div>
              {i < pipeline.length - 1 && (
                <div
                  className={`h-1 flex-1 mx-2 transition-colors ${
                    i < tahap - 1 ? "bg-emerald-500" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Detail Naskah"
        subtitle={
          naskah
            ? `${naskah.kode_pesanan ?? ""}${
                naskah.tanggal_pesan
                  ? ` · ${formatShortDate(naskah.tanggal_pesan)}`
                  : ""
              }`
            : undefined
        }
        action={
          <button
            type="button"
            onClick={() => navigate("/penulis/status")}
            className="btn-ghost"
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      {naskah && (
        <>
          <Card>
            <div className="space-y-5 px-5 py-5">
              <div className="flex flex-wrap items-center gap-2">
                {naskah.layanan?.nama && <PaketBadge paket={naskah.layanan.nama} />}
                {naskah.status?.nama && <StatusBadge status={naskah.status.nama} />}
                {naskah.pembayaran?.status && (
                  <StatusBadge status={labelPembayaran(naskah.pembayaran.status)} />
                )}
              </div>

              {(naskah.status?.nama === "Perlu Revisi" || naskah.catatan_revisi) && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
                  {naskah.catatan_revisi ||
                    "Admin meminta perbaikan berkas. Silakan hubungi admin atau kirim ulang naskah yang sudah diperbaiki."}
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <InfoDetail label="Institusi Asal" value={naskah.institusi_asal} />
                <InfoDetail label="Jumlah Penulis" value={`${naskah.jumlah_penulis} penulis`} />
                {naskah.layanan?.satuan === "bab" && (
                  <InfoDetail label="Jumlah Bab" value={`${naskah.jumlah_bab} bab`} />
                )}
                <InfoDetail
                  label="Total Pembayaran"
                  value={formatRupiah(naskah.pembayaran?.jumlah ?? 0)}
                />
                <InfoDetail
                  label="Status Pembayaran"
                  value={labelPembayaran(naskah.pembayaran?.status)}
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                {naskah.berkas_url && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreview({
                        type: "naskah",
                        title: `Pratinjau Naskah - ${naskah.kode_pesanan}`,
                        filename: `${naskah.kode_pesanan}-berkas`,
                      })
                    }
                    className="btn-outline btn-sm"
                  >
                    <IconEye className="h-4 w-4" />
                    Lihat Naskah
                  </button>
                )}
                {naskah.pembayaran?.bukti_url && (
                  <button
                    type="button"
                    onClick={() =>
                      setPreview({
                        type: "bukti",
                        title: `Pratinjau Bukti Pembayaran - ${naskah.kode_pesanan}`,
                        filename: `${naskah.kode_pesanan}-bukti`,
                      })
                    }
                    className="btn-outline btn-sm"
                  >
                    <IconWallet className="h-4 w-4" />
                    Lihat Bukti Bayar
                  </button>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Progres Penerbitan</h2>
              <p className="card-subtitle">Tahapan naskah dari pengajuan hingga terbit</p>
            </div>
            <div className="px-5 py-4">
              <ProgresHorizontal pipeline={pipeline} />
            </div>
          </Card>

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Riwayat Status</h2>
              <p className="card-subtitle">Jejak perubahan status naskah</p>
            </div>
            <div className="px-5 py-5">
              {naskah.riwayat?.length ? (
                <ol className="space-y-4 border-l border-line pl-5">
                  {naskah.riwayat.map((item) => (
                    <li key={item.id_riwayat} className="relative">
                      <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-navy-600 ring-4 ring-white" />
                      <p className="text-sm font-semibold text-ink">
                        {item.status || "Status diperbarui"}
                      </p>
                      <p className="text-xs text-muted-light">
                        {formatDateTime(item.waktu)}
                      </p>
                      {item.catatan && (
                        <p className="mt-1 rounded-lg border border-line bg-slate-50/60 px-3 py-2 text-xs text-muted">
                          {item.catatan}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-light">Belum ada riwayat status.</p>
              )}
            </div>
          </Card>
        </>
      )}

      {/* Modal Pratinjau File */}
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.title}
        size="lg"
        footer={
          <div className="flex justify-between items-center w-full">
            <button
              type="button"
              onClick={() =>
                downloadBlob(
                  preview?.type === "bukti"
                    ? `/penulis/naskah/${id}/bukti`
                    : `/penulis/naskah/${id}/berkas`,
                  preview?.filename
                )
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
        {preview && (
          <div className="space-y-4">
            <div className="flex h-[480px] w-full items-center justify-center overflow-hidden rounded-lg border border-line bg-slate-100">
              {preview.type === "naskah" ? (
                <div className="flex flex-col items-center justify-center p-6 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-700 shadow-sm">
                    <IconFileText className="h-8 w-8" />
                  </span>
                  <p className="mt-4 text-base font-bold text-ink">Berkas Dokumen Naskah</p>
                  <p className="mt-1 text-xs text-muted-light max-w-sm">
                    Format dokumen (Word/Docx) tidak dapat ditampilkan langsung di dalam browser. Silakan klik tombol Download Berkas di bawah untuk membaca atau mengedit dokumen di perangkat Anda.
                  </p>
                </div>
              ) : memuatPreview ? (
                <div className="text-center text-sm text-muted-light">
                  Memuat pratinjau bukti bayar…
                </div>
              ) : previewUrl ? (
                <iframe
                  src={previewUrl}
                  title={preview.title}
                  className="h-full w-full bg-white"
                />
              ) : (
                <div className="flex flex-col items-center justify-center p-6 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-navy-50 text-navy-700 shadow-sm">
                    <IconFileText className="h-8 w-8" />
                  </span>
                  <p className="mt-4 text-base font-bold text-ink">Gagal Memuat Pratinjau</p>
                  <p className="mt-1 text-xs text-muted-light max-w-sm">
                    Gunakan tombol Download Berkas di bawah untuk mengunduh dokumen ke perangkat Anda.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DetailNaskah;
