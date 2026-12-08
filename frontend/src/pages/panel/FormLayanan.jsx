import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Dropdown from "../../components/ui/Dropdown";
import { IconChevronLeft } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { layananKeUI } from "../../lib/admin";

const FORM_KOSONG = {
  nama: "",
  deskripsi: "",
  ketentuan: "",
  benefit: "",
  biaya: "",
  satuan: "paket",
  maksPenulis: "",
  bestseller: false,
  status: "Aktif",
};

const FormLayanan = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const modeEdit = Boolean(id);

  const [layanan, setLayanan] = useState(null);
  const [memuat, setMemuat] = useState(modeEdit);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");

  const muat = useCallback(async () => {
    if (!modeEdit) return;
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/layanan");
      const daftar = (res.data.layanan ?? []).map(layananKeUI);
      const item = daftar.find((s) => String(s.id) === String(id));

      if (!item) {
        setError("Layanan tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setLayanan(item);
      setForm({
        nama: item.nama,
        deskripsi: item.deskripsi,
        ketentuan: item.ketentuan ?? "",
        benefit: item.benefit ?? "",
        biaya: String(item.biaya),
        satuan: item.satuan,
        maksPenulis: item.maksPenulis === null ? "" : String(item.maksPenulis),
        bestseller: item.bestseller,
        status: item.status,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat layanan."));
    } finally {
      setMemuat(false);
    }
  }, [id, modeEdit]);

  useEffect(() => {
    muat();
  }, [muat]);

  const payload = () => ({
    nama_layanan: form.nama.trim(),
    deskripsi: form.deskripsi.trim(),
    ketentuan: form.ketentuan,
    benefit: form.benefit,
    biaya: Number(form.biaya),
    satuan: form.satuan,
    maks_penulis: form.maksPenulis === "" ? null : Number(form.maksPenulis),
    bestseller: form.bestseller,
    aktif: form.status === "Aktif",
  });

  // Input teks angka: hanya digit yang boleh masuk state.
  const ubahAngka = (kunci) => (e) => {
    const nilai = e.target.value.replace(/[^0-9]/g, "");
    setForm((f) => ({ ...f, [kunci]: nilai }));
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;

    if (!form.nama.trim()) return setFormError("Nama layanan wajib diisi.");
    if (!form.biaya || Number(form.biaya) <= 0)
      return setFormError("Biaya layanan harus lebih dari 0.");
    if (
      form.maksPenulis !== "" &&
      (Number(form.maksPenulis) < 1 || Number(form.maksPenulis) > 100)
    )
      return setFormError("Maksimal penulis harus antara 1 dan 100.");

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    setFormError("");
    setMenyimpan(true);
    try {
      if (modeEdit) {
        await api.patch(`/admin/layanan/${id}`, payload());
        navigate("/panel/layanan", {
          state: { pesan: "Perubahan layanan berhasil disimpan." },
        });
      } else {
        await api.post("/admin/layanan", payload());
        navigate("/panel/layanan", {
          state: { pesan: "Layanan baru berhasil ditambahkan." },
        });
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menyimpan layanan."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const judul = modeEdit ? "Edit Layanan" : "Tambah Layanan";

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Memuat layanan..." />
      </div>
    );
  }

  if (error && !layanan) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/layanan")}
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

  return (
    <div className="space-y-6">
      <PageHeader
        title={judul}
        subtitle="Perubahan langsung tersimpan ke server."
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/layanan")}
            className="btn-ghost"
            disabled={menyimpan}
          >
            <IconChevronLeft className="h-4 w-4" />
            Kembali
          </button>
        }
      />

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Data Layanan</h2>
          <p className="card-subtitle">Lengkapi data layanan penerbitan.</p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="layanan-nama" className="label">
              Nama Layanan
            </label>
            <input
              id="layanan-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Paket Hemat"
            />
          </div>
          <div>
            <label htmlFor="layanan-deskripsi" className="label">
              Deskripsi
            </label>
            <textarea
              id="layanan-deskripsi"
              rows={4}
              className="input min-h-[110px] resize-y py-3"
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Jelaskan cakupan layanan."
            />
          </div>
          <div>
            <label htmlFor="layanan-ketentuan" className="label">
              Ketentuan
            </label>
            <textarea
              id="layanan-ketentuan"
              rows={4}
              className="input min-h-[110px] resize-y py-3"
              value={form.ketentuan}
              onChange={(e) => setForm({ ...form, ketentuan: e.target.value })}
              placeholder="Satu poin per baris. Tekan Enter untuk menambah poin baru."
            />
            <p className="field-hint">
              Setiap baris baru tampil sebagai satu poin pada seksi Ketentuan di kartu paket.
            </p>
          </div>
          <div>
            <label htmlFor="layanan-benefit" className="label">
              Benefit
            </label>
            <textarea
              id="layanan-benefit"
              rows={4}
              className="input min-h-[110px] resize-y py-3"
              value={form.benefit}
              onChange={(e) => setForm({ ...form, benefit: e.target.value })}
              placeholder={"Contoh:\n✓ ISBN sudah termasuk\n- Belum termasuk video ulasan"}
            />
            <p className="field-hint">
              Satu poin per baris. Awali dengan ✓ untuk benefit yang termasuk, - untuk yang tidak
              termasuk. Tanpa awalan tampil sebagai poin biasa.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="layanan-biaya" className="label">
                Biaya (Rp)
              </label>
              <input
                id="layanan-biaya"
                type="text"
                inputMode="numeric"
                className="input"
                value={form.biaya}
                onChange={ubahAngka("biaya")}
              />
            </div>
            <Dropdown
              id="layanan-satuan"
              label="Satuan"
              value={form.satuan}
              onChange={(v) => setForm({ ...form, satuan: v })}
              options={[
                { value: "paket", label: "Per paket" },
                { value: "bab", label: "Per bab" },
              ]}
            />
          </div>

          <div>
            <label htmlFor="layanan-maks" className="label">
              Maksimal Penulis
            </label>
            <input
              id="layanan-maks"
              type="text"
              inputMode="numeric"
              className="input"
              value={form.maksPenulis}
              onChange={ubahAngka("maksPenulis")}
              placeholder="Kosongkan bila 1 penulis per bab"
            />
          </div>

          <Dropdown
            id="layanan-status"
            label="Status"
            value={form.status}
            onChange={(v) => setForm({ ...form, status: v })}
            options={[
              { value: "Aktif", label: "Aktif" },
              { value: "Nonaktif", label: "Nonaktif" },
            ]}
          />

          <label className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.bestseller}
              onChange={(e) => setForm({ ...form, bestseller: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
            />
            Bestseller (tampil badge HOT SALE pada kartu paket)
          </label>

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => navigate("/panel/layanan")}
              className="btn-outline"
              disabled={menyimpan}
            >
              Batal
            </button>
            <button type="submit" className="btn-primary" disabled={menyimpan}>
              {menyimpan ? "Menyimpan…" : "Simpan Layanan"}
            </button>
          </div>
        </form>
      </Card>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
      />
    </div>
  );
};

export default FormLayanan;
