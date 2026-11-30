import { useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import { StatusBadge } from "../../components/ui/Badge";
import {
  IconCheckCircle,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from "../../components/icons";
import { layananPenerbitan as dataAwal } from "./dashboardData";

const rupiah = (angka) => `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;
const FORM_KOSONG = { nama: "", deskripsi: "", biaya: "", status: "Aktif" };

const LayananPenerbitan = () => {
  const [data, setData] = useState(dataAwal);
  const [q, setQ] = useState("");
  const [pesan, setPesan] = useState("");

  const [modal, setModal] = useState(null); // { mode: "tambah" } | { mode: "edit", item }
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");
  const [hapus, setHapus] = useState(null);

  const hasil = useMemo(() => {
    const kata = q.trim().toLowerCase();
    if (!kata) return data;
    return data.filter(
      (s) =>
        s.nama.toLowerCase().includes(kata) || s.deskripsi.toLowerCase().includes(kata)
    );
  }, [data, q]);

  const bukaTambah = () => {
    setForm(FORM_KOSONG);
    setFormError("");
    setPesan("");
    setModal({ mode: "tambah" });
  };

  const bukaEdit = (item) => {
    setForm({
      nama: item.nama,
      deskripsi: item.deskripsi,
      biaya: String(item.biaya),
      status: item.status,
    });
    setFormError("");
    setPesan("");
    setModal({ mode: "edit", item });
  };

  const simpan = (e) => {
    e.preventDefault();
    if (!form.nama.trim()) return setFormError("Nama layanan wajib diisi.");
    if (!form.biaya || Number(form.biaya) <= 0)
      return setFormError("Biaya layanan harus lebih dari 0.");

    if (modal.mode === "tambah") {
      setData((prev) => [
        ...prev,
        {
          id: Math.max(...prev.map((s) => s.id), 0) + 1,
          nama: form.nama.trim(),
          deskripsi: form.deskripsi.trim(),
          biaya: Number(form.biaya),
          dipakai: 0,
          status: form.status,
        },
      ]);
      setPesan("Layanan baru ditambahkan (sesi ini).");
    } else {
      setData((prev) =>
        prev.map((s) =>
          s.id === modal.item.id
            ? {
                ...s,
                nama: form.nama.trim(),
                deskripsi: form.deskripsi.trim(),
                biaya: Number(form.biaya),
                status: form.status,
              }
            : s
        )
      );
      setPesan("Perubahan layanan disimpan (sesi ini).");
    }

    setModal(null);
  };

  const ubahStatus = (item) => {
    const status = item.status === "Aktif" ? "Nonaktif" : "Aktif";
    setData((prev) => prev.map((s) => (s.id === item.id ? { ...s, status } : s)));
    setPesan(`Layanan “${item.nama}” diubah menjadi ${status} (sesi ini).`);
  };

  const hapusLayanan = () => {
    setData((prev) => prev.filter((s) => s.id !== hapus.id));
    setPesan(`Layanan “${hapus.nama}” dihapus (sesi ini).`);
    setHapus(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Layanan Penerbitan"
        subtitle="Master data jenis layanan beserta biayanya."
        action={
          <button type="button" onClick={bukaTambah} className="btn-primary">
            <IconPlus className="h-4 w-4" />
            Tambah Layanan
          </button>
        }
      />

      {pesan && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {pesan}
        </div>
      )}

      <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4 text-sm leading-6 text-amber-900">
        Layanan yang sudah dipakai naskah hanya dapat dinonaktifkan, tidak dapat dihapus.
        Perubahan biaya tidak mengubah tagihan pesanan yang sudah dibuat.
      </div>

      <Card>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari nama atau deskripsi layanan…"
              aria-label="Cari layanan"
              className="input pl-9"
            />
          </div>
          <p className="text-sm text-muted-light">{hasil.length} layanan</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Nama Layanan</th>
                <th className="px-5 py-3">Deskripsi</th>
                <th className="px-5 py-3">Biaya</th>
                <th className="px-5 py-3">Dipakai</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {hasil.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-sm text-muted-light">
                    Layanan tidak ditemukan.
                  </td>
                </tr>
              )}
              {hasil.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/60">
                  <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                    {s.nama}
                  </td>
                  <td className="max-w-[360px] px-5 py-4 text-sm leading-6 text-muted">
                    {s.deskripsi}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                    {rupiah(s.biaya)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                    {s.dipakai} naskah
                  </td>
                  <td className="whitespace-nowrap px-5 py-4">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="whitespace-nowrap px-5 py-4 text-right">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => bukaEdit(s)}
                        className="btn-ghost btn-sm"
                      >
                        <IconEdit className="h-4 w-4" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => ubahStatus(s)}
                        className="btn-ghost btn-sm"
                      >
                        {s.status === "Aktif" ? (
                          <>
                            <IconX className="h-4 w-4" />
                            Nonaktifkan
                          </>
                        ) : (
                          <>
                            <IconCheckCircle className="h-4 w-4" />
                            Aktifkan
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setHapus(s)}
                        disabled={s.dipakai > 0}
                        title={
                          s.dipakai > 0
                            ? "Layanan yang sudah dipakai tidak dapat dihapus."
                            : "Hapus layanan"
                        }
                        className="btn-ghost btn-sm text-red-600 disabled:text-slate-300"
                      >
                        <IconTrash className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === "edit" ? "Edit Layanan" : "Tambah Layanan"}
        subtitle="Perubahan hanya berlaku pada sesi ini."
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="btn-ghost">
              Batal
            </button>
            <button type="submit" form="form-layanan" className="btn-primary">
              Simpan Layanan
            </button>
          </div>
        }
      >
        <form id="form-layanan" onSubmit={simpan} className="space-y-4">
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
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="layanan-biaya" className="label">
                Biaya (Rp)
              </label>
              <input
                id="layanan-biaya"
                type="number"
                min="0"
                step="1000"
                className="input"
                value={form.biaya}
                onChange={(e) => setForm({ ...form, biaya: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="layanan-status" className="label">
                Status
              </label>
              <select
                id="layanan-status"
                className="input"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="Aktif">Aktif</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
          </div>
          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}
        </form>
      </Modal>

      <Modal
        open={Boolean(hapus)}
        onClose={() => setHapus(null)}
        title="Hapus Layanan"
        subtitle={hapus?.nama}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHapus(null)} className="btn-ghost">
              Batal
            </button>
            <button type="button" onClick={hapusLayanan} className="btn-danger">
              Hapus Layanan
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Layanan ini belum dipakai naskah mana pun. Setelah dihapus, layanan tidak lagi
          muncul pada pilihan paket penulis.
        </p>
      </Modal>
    </div>
  );
};

export default LayananPenerbitan;
