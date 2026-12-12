import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import {
  IconChevronLeft,
  IconFile,
  IconUpload,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";

const ukuranBerkas = (file) =>
  file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "";

const KirimBuktiPembayaran = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [memuat, setMemuat] = useState(true);
  const [naskah, setNaskah] = useState(null);
  const [pengaturan, setPengaturan] = useState({});
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const [berkas, setBerkas] = useState(null);
  const [bankAsal, setBankAsal] = useState("");
  const [namaPengirim, setNamaPengirim] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const [resNaskah, resPengaturan] = await Promise.all([
        api.get(`/penulis/naskah/${id}`),
        api.get("/pengaturan").catch(() => ({ data: { pengaturan: {} } })),
      ]);
      setNaskah(resNaskah.data.naskah);
      setPengaturan(resPengaturan.data.pengaturan ?? {});
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat detail naskah."));
    } finally {
      setMemuat(false);
    }
  }, [id]);

  useEffect(() => {
    muat();
  }, [muat]);

  const pilihBerkas = (file) => {
    setBerkas(file);
    setFormError("");
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;

    const max = Number(pengaturan.maxBukti ?? 5);
    const bank = bankAsal.trim();
    const pengirim = namaPengirim.trim();
    if (!bank) return setFormError("Bank pengirim wajib diisi.");
    if (bank.length > 100)
      return setFormError("Bank pengirim maksimal 100 karakter.");
    if (!pengirim) return setFormError("Nama pengirim wajib diisi.");
    if (pengirim.length > 150)
      return setFormError("Nama pengirim maksimal 150 karakter.");
    if (!berkas) return setFormError("Bukti pembayaran wajib diunggah.");
    if (!berkas.type?.startsWith("image/"))
      return setFormError("Berkas harus berupa gambar JPG atau PNG.");
    if (!/\.(jpe?g|png)$/i.test(berkas.name))
      return setFormError("Berkas harus berformat JPG atau PNG.");
    if (berkas.size > max * 1024 * 1024)
      return setFormError(`Ukuran bukti pembayaran maksimal ${max} MB.`);

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan || !berkas) return;

    setMenyimpan(true);
    setFormError("");
    setError("");
    try {
      const formData = new FormData();
      formData.append("bukti_transfer", berkas);
      formData.append("bank_asal", bankAsal.trim());
      formData.append("nama_pengirim", namaPengirim.trim());
      await api.post(`/penulis/naskah/${id}/pembayaran/bukti`, formData);
      navigate(`/penulis/status/${id}`, {
        state: {
          pesan:
            "Bukti pembayaran terbaru berhasil dikirim. Status pembayaran kembali menunggu verifikasi admin.",
        },
      });
    } catch (err) {
      setKonfirmasiSimpan(false);
      setFormError(getErrorMessage(err, "Gagal mengirim bukti pembayaran."));
    } finally {
      setMenyimpan(false);
    }
  };

  const maksMb = pengaturan.maxBukti ?? 5;
  const pembayaranTerbaru =
    naskah?.riwayat_pembayaran?.[0] ?? naskah?.pembayaran;
  const alasan = pembayaranTerbaru?.catatan_admin || "";

  const tombolKembali = (
    <button
      type="button"
      aria-label="Kembali"
      title="Kembali"
      onClick={() => navigate(`/penulis/status/${id}`)}
      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-muted transition hover:text-navy-700 hover:shadow-sm"
    >
      <IconChevronLeft className="h-5 w-5" />
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kirim Bukti Pembayaran"
        subtitle={
          naskah
            ? `${naskah.kode_pesanan ?? ""} · ${naskah.judul ?? ""}`
            : "Unggah bukti transfer terbaru agar admin dapat memverifikasi pembayaran."
        }
        leading={tombolKembali}
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {memuat ? (
        <div className="space-y-6">
          <Card>
            <div className="px-5 py-12 text-center text-sm text-muted-light">
              Memuat data naskah…
            </div>
          </Card>
        </div>
      ) : (
        <>
          {alasan && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm leading-5 text-red-700">
              <p className="font-semibold">Pembayaran ditolak. Alasan admin:</p>
              <p className="mt-1">{alasan}</p>
            </div>
          )}

          <Card>
            <div className="border-b border-line px-5 py-4">
              <h2 className="card-title">Unggah Bukti Terbaru</h2>
              <p className="card-subtitle">
                Unggah bukti transfer terbaru. Status pembayaran akan kembali
                menjadi Menunggu.
              </p>
            </div>

            <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="kirim-bank-asal" className="label">
                    Bank Pengirim
                  </label>
                  <input
                    id="kirim-bank-asal"
                    className="input"
                    value={bankAsal}
                    onChange={(e) => {
                      setBankAsal(e.target.value);
                      setFormError("");
                    }}
                    placeholder="Contoh: BRI"
                    maxLength={100}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="kirim-nama-pengirim" className="label">
                    Nama Pengirim
                  </label>
                  <input
                    id="kirim-nama-pengirim"
                    className="input"
                    value={namaPengirim}
                    onChange={(e) => {
                      setNamaPengirim(e.target.value);
                      setFormError("");
                    }}
                    placeholder="Nama pada rekening pengirim"
                    maxLength={150}
                    required
                  />
                </div>
              </div>

              <div>
                <p className="label">Bukti Pembayaran</p>
                <label
                  htmlFor="kirim-bukti"
                  className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-slate-50/60 px-6 py-8 text-center transition-colors hover:border-amber-300 hover:bg-amber-50/40"
                >
                  <IconUpload className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-sm font-semibold text-ink">
                    {berkas ? berkas.name : "Unggah bukti transfer"}
                  </p>
                  <p className="mt-1 text-xs text-muted-light">
                    JPG atau PNG · maks. {maksMb} MB
                  </p>
                </label>
                <input
                  id="kirim-bukti"
                  type="file"
                  accept=".jpg,.jpeg,.png"
                  className="sr-only"
                  onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)}
                />

                {berkas && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
                    <IconFile className="h-5 w-5 shrink-0 text-emerald-600" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">
                        {berkas.name}
                      </p>
                      <p className="text-xs text-muted-light">
                        {ukuranBerkas(berkas)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => pilihBerkas(null)}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Hapus
                    </button>
                  </div>
                )}
              </div>

              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/penulis/status/${id}`)}
                  className="btn-outline"
                  disabled={menyimpan}
                >
                  Batal
                </button>
                <button type="submit" className="btn-primary" disabled={menyimpan}>
                  {menyimpan ? "Menyimpan…" : "Simpan Bukti Pembayaran"}
                </button>
              </div>
            </form>
          </Card>
        </>
      )}

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
        labelTombol="Simpan Bukti Pembayaran"
      />
    </div>
  );
};

export default KirimBuktiPembayaran;
