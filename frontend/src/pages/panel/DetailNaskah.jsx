import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Dropdown from "../../components/ui/Dropdown";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import { PaketBadge } from "../../components/ui/Badge";
import {
  IconChevronLeft,
  IconEdit,
  IconTrash,
  IconCheckCircle,
  IconUser,
  IconLock,
} from "../../components/icons";
import api, { downloadBlob, getErrorMessage } from "../../lib/api";
import { naskahKeUI, statusKeUI } from "../../lib/admin";
import { formatDateTime, formatRupiah, initials } from "../../lib/format";
import { useAuth } from "../../context/AuthContext";

const DetailNaskah = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [naskah, setNaskah] = useState(null);
  const [statusList, setStatusList] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [memuatRiwayat, setMemuatRiwayat] = useState(false);
  const [error, setError] = useState("");
  const [errorRiwayat, setErrorRiwayat] = useState("");
  const [pesan, setPesan] = useState("");

  const [editStatus, setEditStatus] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  const bolehHapus = user?.role === "super_admin";
  const milikSaya = Number(naskah?.admin?.id_pengguna) === Number(user?.id_pengguna);
  const superAdmin = user?.role === "super_admin";
  const terkunci = naskah?.admin && !milikSaya && !superAdmin;
  const belumLunas = naskah?.statusPembayaran !== "terkonfirmasi";
  const belumDiambil = !naskah?.admin;
  const statusDiKunci = terkunci || belumDiambil || belumLunas;

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resNaskah, resStatus] = await Promise.all([
        api.get("/admin/naskah"),
        api.get("/admin/status"),
      ]);
      const daftarNaskah = (resNaskah.data.naskah ?? []).map(naskahKeUI);
      const naskahItem = daftarNaskah.find((n) => String(n.id) === String(id));
      
      if (!naskahItem) {
        setError("Naskah tidak ditemukan");
        setMemuat(false);
        return;
      }

      setNaskah(naskahItem);
      setEditStatus(naskahItem.status);
      setStatusList((resStatus.data.status ?? []).map(statusKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat data naskah."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  const muatRiwayat = useCallback(async () => {
    setRiwayat([]);
    setErrorRiwayat("");
    setMemuatRiwayat(true);
    try {
      const res = await api.get(`/admin/naskah/${id}`);
      setRiwayat(res.data.naskah?.riwayat ?? []);
    } catch (err) {
      setErrorRiwayat(getErrorMessage(err, "Gagal memuat riwayat status."));
    } finally {
      setMemuatRiwayat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
    muatRiwayat();
  }, [muat, muatRiwayat]);

  const handleKlaim = async () => {
    if (menyimpan || belumLunas) return;
    setMenyimpan(true);
    setError("");
    setPesan("");
    try {
      const res = await api.patch(`/admin/naskah/${id}/klaim`);
      setPesan(res.data.message);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengklaim naskah."));
    } finally {
      setMenyimpan(false);
    }
  };

  const handleLepas = async () => {
    if (menyimpan) return;
    setMenyimpan(true);
    setError("");
    setPesan("");
    try {
      const res = await api.patch(`/admin/naskah/${id}/lepas`);
      setPesan(res.data.message);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal melepas klaim naskah."));
    } finally {
      setMenyimpan(false);
    }
  };

  const mintaSimpanStatus = () => {
    if (!naskah || menyimpan || statusDiKunci) return;

    const target = statusList.find((s) => s.nama === editStatus);
    if (!target) return setError("Status tidak valid.");

    if (target.nama === naskah.status) {
      setPesan("Status tidak berubah.");
      return;
    }

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpanStatus = async () => {
    if (!naskah || menyimpan || statusDiKunci) return;

    const target = statusList.find((s) => s.nama === editStatus);
    if (!target) return setError("Status tidak valid.");

    setMenyimpan(true);
    setError("");
    try {
      await api.patch(`/admin/naskah/${id}/status`, {
        id_status: target.id_status,
      });
      setPesan(`Status ${naskah.kode} diubah menjadi "${target.nama}".`);
      await muat();
      await muatRiwayat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengubah status naskah."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const konfirmasiBayar = async () => {
    if (!naskah || menyimpan || terkunci) return;

    const idPembayaran = naskah.detail?.pembayaran?.id_pembayaran;
    if (!idPembayaran) return setError("Naskah ini belum memiliki data pembayaran.");

    setMenyimpan(true);
    setError("");
    try {
      await api.patch(`/admin/pembayaran/${idPembayaran}/konfirmasi`);
      setPesan(`Pembayaran ${naskah.kode} berhasil dikonfirmasi.`);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengonfirmasi pembayaran."));
    } finally {
      setMenyimpan(false);
    }
  };

  const hapusNaskah = async () => {
    if (!naskah || menyimpan) return;

    setMenyimpan(true);
    setError("");
    try {
      await api.delete(`/admin/naskah/${id}`);
      setPesan(`Naskah ${naskah.kode} berhasil dihapus.`);
      setTimeout(() => navigate("/panel/naskah"), 1500);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menghapus naskah."));
      setMenyimpan(false);
    }
  };

  const alurStatus = statusList.filter((s) => s.terhubung);
  const daftarStatus = statusList.map((s) => s.nama);

  const tahapSekarang = naskah
    ? naskah.status.toLowerCase() === "perlu revisi"
      ? 1
      : alurStatus.findIndex((s) => s.id_status === naskah.idStatus) + 1
    : 0;

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title="Detail Naskah" subtitle="Memuat data naskah..." />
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
              onClick={() => navigate("/panel/naskah")}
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

  const tahap = tahapSekarang;
  const nilaiBankPengirim = [
    naskah?.detail?.pembayaran?.bank_asal,
    naskah?.detail?.pembayaran?.nama_pengirim,
  ]
    .filter(Boolean)
    .join(" - ");

  const RingkasanBaris = ({ label, value }) => (
    <div className="flex flex-col gap-0.5 border-b border-line py-3 last:border-0 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <p className="text-sm text-muted-light">{label}</p>
      <p className="break-words text-sm font-medium text-ink sm:max-w-[60%] sm:text-right">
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
                    aktif
                      ? "bg-navy-700 text-white shadow-md ring-navy-100"
                      : lewat
                      ? "bg-navy-700 text-white"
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
                    i < tahap - 1 ? "bg-navy-700" : "bg-slate-200"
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
        subtitle={naskah ? `${naskah.kode} · ${naskah.tanggal}` : ""}
        action={
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate("/panel/naskah")}
              className="btn-ghost"
            >
              <IconChevronLeft className="h-4 w-4" />
              Kembali
            </button>
            <button
              type="button"
              onClick={() => navigate(`/panel/naskah/${id}/edit`)}
              disabled={terkunci}
              className="btn-outline"
            >
              <IconEdit className="h-4 w-4" />
              Edit Naskah
            </button>
          </div>
        }
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {naskah && (
        <>
          {/* Banner Penanggung Jawab */}
          <Card>
            <div className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {naskah.admin ? (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-700">
                    {initials(naskah.admin.nama)}
                  </span>
                ) : (
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                    <IconUser className="h-4 w-4" />
                  </span>
                )}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-light">
                    Penanggung Jawab Tugas
                  </p>
                  <p className="mt-0.5 text-base font-semibold text-ink">
                    {naskah.admin
                      ? milikSaya
                        ? "Ditangani oleh Anda sendiri"
                        : `Ditangani oleh ${naskah.admin.nama}`
                      : "Belum diklaim oleh admin manapun"}
                  </p>
                  {naskah.admin?.diklaim_pada && (
                    <p className="text-xs text-muted-light">
                      Sejak {formatDateTime(naskah.admin.diklaim_pada)}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!naskah.admin && (
                  belumLunas ? (
                    <span className="text-sm inline-flex items-center gap-1 text-red-600 italic">
                      <IconLock className="h-3 w-3" />
                      Pembayaran belum diverifikasi
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleKlaim}
                      disabled={menyimpan}
                      className="btn-primary"
                      title="Ambil / Klaim Naskah"
                    >
                      Ambil / Klaim Naskah
                    </button>
                  )
                )}
                {naskah.admin && (milikSaya || superAdmin) && (
                  <button
                    type="button"
                    onClick={handleLepas}
                    disabled={menyimpan}
                    className="btn-outline text-red-600 border-red-200 hover:bg-red-50"
                  >
                    Lepas Klaim
                  </button>
                )}
              </div>
            </div>
          </Card>

          {terkunci && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              <span className="font-semibold">Naskah Terkunci: </span>
              Naskah ini sedang ditangani oleh <span className="font-semibold">{naskah.admin.nama}</span>. Anda tidak dapat mengubah status atau mengedit naskah ini kecuali mengambil alih klaim (oleh super admin) atau meminta admin bersangkutan melepas tugasnya.
            </div>
          )}

          <Card>
            <div className="space-y-5 px-5 py-5">
              <div className="flex flex-wrap items-center gap-2">
                {naskah.paket && naskah.paket !== "—" && (
                  <PaketBadge paket={naskah.paket} variant="blue" />
                )}
              </div>
              <p className="text-lg font-bold leading-snug text-ink">
                {naskah.judul || "—"}
              </p>

              <div>
                {(naskah.daftarPenulis ?? []).length > 1 ? (
                  naskah.daftarPenulis.map((p, i) => (
                    <RingkasanBaris
                      key={i}
                      label={`Penulis ${i + 1}`}
                      value={`${p.nama} - ${p.institusi}`}
                    />
                  ))
                ) : (
                  <>
                    <RingkasanBaris
                      label="Nama Penulis"
                      value={naskah.daftarPenulis?.[0]?.nama ?? naskah.penulis}
                    />
                    <RingkasanBaris
                      label="Institusi"
                      value={
                        naskah.daftarPenulis?.[0]?.institusi || naskah.institusi
                      }
                    />
                  </>
                )}
                <RingkasanBaris
                  label="Jumlah Bab"
                  value={`${naskah.jumlahBab} bab`}
                />
                <RingkasanBaris
                  label="Total Pembayaran"
                  value={formatRupiah(naskah.jumlahBayar ?? 0)}
                />
                <RingkasanBaris
                  label="Bank Asal dan Pengirim"
                  value={nilaiBankPengirim}
                />
                <RingkasanBaris
                  label="Tanggal Pesan"
                  value={
                    naskah.tanggalMentah
                      ? formatDateTime(naskah.tanggalMentah)
                      : undefined
                  }
                />
              </div>

              {naskah.catatanRevisi && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                  <span className="font-semibold">Catatan revisi: </span>
                  {naskah.catatanRevisi}
                </div>
              )}

              {naskah.catatanPenulis && (
                <div>
                  <p className="label">Catatan Penulis</p>
                  <p className="rounded-lg border border-line bg-white px-4 py-3 text-sm text-muted">
                    {naskah.catatanPenulis}
                  </p>
                </div>
              )}

              {naskah.berkasUrl && (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        naskah.berkasUrl,
                        `${naskah.kode}-berkas`
                      )
                    }
                    className="btn-outline btn-sm w-full col-span-2"
                  >
                    Unduh Berkas Naskah
                  </button>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Progres Penerbitan</h2>
              <p className="card-subtitle">Tahapan naskah dari pengajuan hingga terbit</p>
            </div>
            <div className="px-5 py-4">
              <ProgresHorizontal pipeline={alurStatus} />
              {naskah.status === "Perlu Revisi" && (
                <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
                  <p className="font-semibold">Naskah perlu direvisi.</p>
                  <p className="mt-1">
                    {naskah.catatanRevisi
                      ? `Catatan admin: ${naskah.catatanRevisi}`
                      : "Admin meminta perbaikan berkas. Silakan hubungi admin atau kirim ulang naskah yang sudah diperbaiki."}
                  </p>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Riwayat Status</h2>
              <p className="card-subtitle">Jejak perubahan status naskah</p>
            </div>

            <div className="px-5 py-5">
              {memuatRiwayat && <p className="text-sm text-muted-light">Memuat riwayat status…</p>}

              {errorRiwayat && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {errorRiwayat}
                </p>
              )}

              {!memuatRiwayat && !errorRiwayat && riwayat.length === 0 && (
                <p className="text-sm text-muted-light">Belum ada riwayat status.</p>
              )}

              {!memuatRiwayat && riwayat.length > 0 && (
                <ol className="relative space-y-4 border-l border-line pl-5">
                  {riwayat.map((item) => (
                    <li key={item.id_riwayat} className="relative">
                      <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-navy-600 ring-4 ring-white" />
                      <p className="text-sm font-semibold text-ink">
                        {item.status ?? "Status dihapus"}
                      </p>
                      <p className="text-xs text-muted-light">
                        {item.waktu ? formatDateTime(item.waktu) : "Waktu tidak tercatat"}
                        {item.admin ? ` · oleh ${item.admin}` : " · oleh Sistem"}
                      </p>
                      {item.catatan && (
                        <p className="mt-1 rounded-lg border border-line bg-slate-50/60 px-3 py-2 text-xs text-muted">
                          {item.catatan}
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Kelola Status</h2>
              <p className="card-subtitle">Ubah status naskah atau konfirmasi pembayaran</p>
            </div>

            <div className="space-y-5 px-5 py-5">
              <div>
                <Dropdown
                  id="override-status"
                  label="Override Status Naskah"
                  value={editStatus}
                  onChange={setEditStatus}
                  options={daftarStatus}
                  disabled={statusDiKunci}
                />
                <p className="field-hint">
                  Perubahan status disimpan ke server, dicatat di riwayat, dan penulis menerima notifikasi.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                {naskah.statusPembayaran === "menunggu" && (
                  <button
                    type="button"
                    onClick={konfirmasiBayar}
                    disabled={menyimpan || terkunci}
                    className="btn-outline"
                  >
                    <IconCheckCircle className="h-4 w-4" />
                    Konfirmasi Pembayaran
                  </button>
                )}
                <button
                  type="button"
                  onClick={mintaSimpanStatus}
                  disabled={menyimpan || statusDiKunci}
                  className="btn-primary"
                >
                  {menyimpan ? "Menyimpan…" : "Simpan Status"}
                </button>
              </div>
            </div>
          </Card>

          {bolehHapus && (
            <Card>
              <div className="border-b border-line px-5 py-4">
                <h2 className="card-title text-red-600">Zona Bahaya</h2>
                <p className="card-subtitle">Tindakan permanen yang tidak dapat dibatalkan</p>
              </div>

              <div className="space-y-3 px-5 py-5">
                {konfirmasiHapus && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    Naskah akan dihapus (soft delete) dan hilang dari daftar. Tekan tombol hapus sekali lagi untuk melanjutkan.
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => (konfirmasiHapus ? hapusNaskah() : setKonfirmasiHapus(true))}
                  disabled={menyimpan}
                  className={`btn ${konfirmasiHapus ? "btn-danger" : "btn-ghost text-red-600"}`}
                >
                  <IconTrash className="h-4 w-4" />
                  {konfirmasiHapus ? "Yakin hapus?" : "Hapus Naskah"}
                </button>
              </div>
            </Card>
          )}
        </>
      )}

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpanStatus}
        memuat={menyimpan}
      />
    </div>
  );
};

export default DetailNaskah;
