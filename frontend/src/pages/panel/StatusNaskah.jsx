import { useCallback, useEffect, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import {
  IconAlert,
  IconChevronDown,
  IconChevronUp,
  IconEdit,
  IconPlus,
  IconTrash,
} from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { statusKeUI } from "../../lib/admin";

const FORM_KOSONG = { nama: "", deskripsi: "", terhubung: true };

const StatusNaskahPanel = () => {
  const [data, setData] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");

  const [modal, setModal] = useState(null); // { mode: "tambah" } | { mode: "edit", item }
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");
  const [hapus, setHapus] = useState(null);
  const [memproses, setMemproses] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/status");
      setData((res.data.status ?? []).map(statusKeUI));
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat status naskah."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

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
      terhubung: item.terhubung,
    });
    setFormError("");
    setPesan("");
    setModal({ mode: "edit", item });
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (memproses) return;
    if (!form.nama.trim()) return setFormError("Nama status wajib diisi.");

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (memproses) return;

    setFormError("");
    setMemproses(true);
    try {
      const payload = {
        nama_status: form.nama.trim(),
        deskripsi: form.deskripsi.trim(),
        terhubung: form.terhubung,
      };

      if (modal.mode === "tambah") {
        await api.post("/admin/status", payload);
        setPesan("Status baru berhasil ditambahkan.");
      } else {
        await api.patch(`/admin/status/${modal.item.id_status}`, payload);
        setPesan("Perubahan status berhasil disimpan.");
      }
      setModal(null);
      await muat();
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menyimpan status."));
    } finally {
      setMemproses(false);
      setKonfirmasiSimpan(false);
    }
  };

  const geser = async (item, arah) => {
    if (memproses) return;
    setMemproses(true);
    setError("");
    try {
      const res = await api.patch(`/admin/status/${item.id_status}/urutan`, { arah });
      setData((res.data.status ?? []).map(statusKeUI));
      setPesan(`Urutan status “${item.nama}” diperbarui.`);
    } catch (err) {
      setError(getErrorMessage(err, "Gagal mengubah urutan status."));
    } finally {
      setMemproses(false);
    }
  };

  const hapusStatus = async () => {
    if (!hapus || memproses) return;
    setMemproses(true);
    setError("");
    try {
      await api.delete(`/admin/status/${hapus.id_status}`);
      setPesan(`Status “${hapus.nama}” berhasil dihapus.`);
      setHapus(null);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menghapus status."));
      setHapus(null);
    } finally {
      setMemproses(false);
    }
  };

  const terhubung = data.filter((s) => s.terhubung);
  const khusus = data.filter((s) => !s.terhubung);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Status Naskah"
        subtitle="Atur alur tahapan penerbitan yang tampil sebagai progres di halaman penulis."
        action={
          <button type="button" onClick={bukaTambah} className="btn-primary">
            <IconPlus className="h-4 w-4" />
            Tambah Status
          </button>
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

      <div className="rounded-xl border border-sky-200 bg-sky-50/70 px-5 py-4 text-sm leading-6 text-sky-900">
        Status bertanda <span className="font-semibold">alur penerbitan</span> ikut dihitung
        sebagai progres tahapan. Status khusus (seperti Perlu Revisi) tidak masuk alur, tetapi
        tetap dapat dipilih admin saat mengubah status naskah.
      </div>

      <Card>
        <CardHeader
          title="Alur Penerbitan"
          subtitle={`${terhubung.length} tahapan terhubung`}
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="w-16 px-5 py-3">Urutan</th>
                <th className="px-5 py-3">Nama Status</th>
                <th className="px-5 py-3">Deskripsi</th>
                <th className="px-5 py-3">Dipakai</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {memuat && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Memuat status naskah…
                  </td>
                </tr>
              )}
              {!memuat && terhubung.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-sm text-muted-light">
                    Belum ada tahapan alur penerbitan.
                  </td>
                </tr>
              )}
              {!memuat &&
                terhubung.map((s, index) => (
                  <tr key={s.id_status} className="hover:bg-slate-50/60">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1">
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-navy-700 text-xs font-semibold text-white">
                          {index + 1}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm font-semibold text-ink">
                      {s.nama}
                    </td>
                    <td className="max-w-[360px] px-5 py-4 text-sm leading-6 text-muted">
                      {s.deskripsi || "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {s.dipakai} naskah
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => geser(s, "naik")}
                          disabled={memproses || index === 0}
                          title="Naikkan urutan"
                          aria-label={`Naikkan ${s.nama}`}
                          className="btn-ghost btn-sm disabled:text-slate-300"
                        >
                          <IconChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => geser(s, "turun")}
                          disabled={memproses || index === terhubung.length - 1}
                          title="Turunkan urutan"
                          aria-label={`Turunkan ${s.nama}`}
                          className="btn-ghost btn-sm disabled:text-slate-300"
                        >
                          <IconChevronDown className="h-4 w-4" />
                        </button>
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
                          onClick={() => setHapus(s)}
                          disabled={s.dipakai > 0}
                          title={
                            s.dipakai > 0
                              ? "Status yang masih dipakai naskah tidak dapat dihapus."
                              : "Hapus status"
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

      <Card>
        <CardHeader
          title="Status Khusus"
          subtitle="Tidak masuk hitungan progres, dipakai untuk kondisi di luar alur"
        />

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-line bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-muted-light">
                <th className="px-5 py-3">Nama Status</th>
                <th className="px-5 py-3">Deskripsi</th>
                <th className="px-5 py-3">Dipakai</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!memuat && khusus.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-10 text-center text-sm text-muted-light">
                    Tidak ada status khusus.
                  </td>
                </tr>
              )}
              {!memuat &&
                khusus.map((s) => (
                  <tr key={s.id_status} className="hover:bg-slate-50/60">
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                        <IconAlert className="h-4 w-4 text-amber-500" />
                        {s.nama}
                      </span>
                    </td>
                    <td className="max-w-[360px] px-5 py-4 text-sm leading-6 text-muted">
                      {s.deskripsi || "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                      {s.dipakai} naskah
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
                          onClick={() => setHapus(s)}
                          disabled={s.dipakai > 0}
                          title={
                            s.dipakai > 0
                              ? "Status yang masih dipakai naskah tidak dapat dihapus."
                              : "Hapus status"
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
        onClose={() => !konfirmasiSimpan && !memproses && setModal(null)}
        title={modal?.mode === "edit" ? "Edit Status" : "Tambah Status"}
        subtitle="Perubahan langsung tersimpan ke server."
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="btn-ghost">
              Batal
            </button>
            <button
              type="submit"
              form="form-status"
              className="btn-primary"
              disabled={memproses}
            >
              {memproses ? "Menyimpan…" : "Simpan Status"}
            </button>
          </div>
        }
      >
        <form id="form-status" onSubmit={mintaSimpan} className="space-y-4">
          <div>
            <label htmlFor="status-nama" className="label">
              Nama Status
            </label>
            <input
              id="status-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Proses Editing"
            />
          </div>
          <div>
            <label htmlFor="status-deskripsi" className="label">
              Deskripsi
            </label>
            <textarea
              id="status-deskripsi"
              rows={3}
              className="input min-h-[90px] resize-y py-3"
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Penjelasan singkat status ini."
            />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.terhubung}
              onChange={(e) => setForm({ ...form, terhubung: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
            />
            Termasuk alur penerbitan (dihitung sebagai tahap progres)
          </label>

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
        title="Hapus Status"
        subtitle={hapus?.nama}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHapus(null)} className="btn-ghost">
              Batal
            </button>
            <button
              type="button"
              onClick={hapusStatus}
              disabled={memproses}
              className="btn-danger"
            >
              {memproses ? "Menghapus…" : "Hapus Status"}
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Status ini belum dipakai naskah mana pun. Setelah dihapus, status tidak lagi muncul
          pada pilihan override di halaman Kelola Naskah.
        </p>
      </Modal>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !memproses && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={memproses}
      />
    </div>
  );
};

export default StatusNaskahPanel;
