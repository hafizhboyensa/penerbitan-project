import { useMemo, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import Badge from "../../components/ui/Badge";
import {
  IconAlert,
  IconArrowDown,
  IconArrowUp,
  IconChevronRight,
  IconEdit,
  IconPlus,
  IconSort,
  IconTrash,
} from "../../components/icons";
import { statusTahapan as dataAwal } from "./dashboardData";

const FORM_KOSONG = { nama: "", deskripsi: "", terhubung: true };

const StatusNaskah = () => {
  const [data, setData] = useState(dataAwal);
  const [pesan, setPesan] = useState("");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");
  const [hapus, setHapus] = useState(null);

  const alur = useMemo(() => data.filter((t) => t.terhubung), [data]);

  const bukaTambah = () => {
    setForm(FORM_KOSONG);
    setFormError("");
    setPesan("");
    setModal({ mode: "tambah" });
  };

  const bukaEdit = (item) => {
    setForm({ nama: item.nama, deskripsi: item.deskripsi, terhubung: item.terhubung });
    setFormError("");
    setPesan("");
    setModal({ mode: "edit", item });
  };

  const simpan = (e) => {
    e.preventDefault();
    if (!form.nama.trim()) return setFormError("Nama tahapan wajib diisi.");

    if (modal.mode === "tambah") {
      setData((prev) => [
        ...prev,
        {
          id: Math.max(...prev.map((t) => t.id), 0) + 1,
          nama: form.nama.trim(),
          deskripsi: form.deskripsi.trim(),
          terhubung: form.terhubung,
        },
      ]);
      setPesan("Tahapan baru ditambahkan (sesi ini).");
    } else {
      setData((prev) =>
        prev.map((t) =>
          t.id === modal.item.id
            ? { ...t, nama: form.nama.trim(), deskripsi: form.deskripsi.trim(), terhubung: form.terhubung }
            : t
        )
      );
      setPesan("Perubahan tahapan disimpan (sesi ini).");
    }

    setModal(null);
  };

  const pindah = (index, arah) => {
    const target = index + arah;
    if (target < 0 || target >= data.length) return;
    setData((prev) => {
      const salinan = [...prev];
      [salinan[index], salinan[target]] = [salinan[target], salinan[index]];
      return salinan;
    });
    setPesan("Urutan tahapan diperbarui (sesi ini).");
  };

  const hapusTahapan = () => {
    setData((prev) => prev.filter((t) => t.id !== hapus.id));
    setPesan(`Tahapan “${hapus.nama}” dihapus (sesi ini).`);
    setHapus(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Status Naskah"
        subtitle="Master data tahapan penerbitan beserta urutannya. Gunakan tombol panah untuk mengubah urutan."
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

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Alur Aktif</h2>
          <p className="card-subtitle">Tahapan yang terhubung sesuai urutan.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 px-5 py-5">
          {alur.length === 0 && (
            <p className="text-sm text-muted-light">Belum ada tahapan yang terhubung.</p>
          )}
          {alur.map((t, i) => (
            <div key={t.id} className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-navy-700 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {t.nama}
              </span>
              {i < alur.length - 1 && <IconChevronRight className="h-4 w-4 text-slate-300" />}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="border-b border-line px-5 py-4">
          <h2 className="card-title">Daftar Tahapan</h2>
          <p className="card-subtitle">
            Gunakan ikon panah untuk mengubah urutan. Tahapan tambahan tidak muncul di
            alur utama penulis.
          </p>
        </div>

        <ul className="divide-y divide-line">
          {data.map((t, i) => (
            <li
              key={t.id}
              className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
            >
              <span className="hidden shrink-0 text-slate-300 sm:block" aria-hidden="true">
                <IconSort className="h-4 w-4" />
              </span>

              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-navy-700">
                {i + 1}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-ink">{t.nama}</p>
                  {t.terhubung ? (
                    <Badge variant="green">Terhubung alur naskah</Badge>
                  ) : (
                    <Badge variant="slate" dot={false}>
                      Tahapan tambahan
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-sm leading-6 text-muted">{t.deskripsi}</p>
              </div>

              <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => pindah(i, -1)}
                  disabled={i === 0}
                  aria-label={`Naikkan ${t.nama}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-200"
                >
                  <IconArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pindah(i, 1)}
                  disabled={i === data.length - 1}
                  aria-label={`Turunkan ${t.nama}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-200"
                >
                  <IconArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => bukaEdit(t)}
                  className="btn-ghost btn-sm"
                >
                  <IconEdit className="h-4 w-4" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setHapus(t)}
                  aria-label={`Hapus ${t.nama}`}
                  className="btn-ghost btn-sm text-red-600"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-5 py-4">
        <IconAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="text-sm font-semibold text-amber-900">Status cabang</p>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            <span className="font-semibold">Perlu Revisi</span> dapat diberikan admin di
            tahap mana pun bila berkas belum lengkap, lalu kembali ke tahap semula setelah
            penulis mengunggah revisi.
          </p>
        </div>
      </div>

      <Modal
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        title={modal?.mode === "edit" ? "Edit Tahapan" : "Tambah Status"}
        subtitle="Perubahan hanya berlaku pada sesi ini."
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModal(null)} className="btn-ghost">
              Batal
            </button>
            <button type="submit" form="form-status" className="btn-primary">
              Simpan Tahapan
            </button>
          </div>
        }
      >
        <form id="form-status" onSubmit={simpan} className="space-y-4">
          <div>
            <label htmlFor="status-nama" className="label">
              Nama Tahapan
            </label>
            <input
              id="status-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Verifikasi Kelengkapan"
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
              placeholder="Apa yang terjadi pada tahap ini?"
            />
          </div>
          <label className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={form.terhubung}
              onChange={(e) => setForm({ ...form, terhubung: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded border-line text-amber-500"
            />
            Terhubung ke alur utama naskah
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
        title="Hapus Tahapan"
        subtitle={hapus?.nama}
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHapus(null)} className="btn-ghost">
              Batal
            </button>
            <button type="button" onClick={hapusTahapan} className="btn-danger">
              Hapus Tahapan
            </button>
          </div>
        }
      >
        <p className="text-sm leading-6 text-muted">
          Tahapan akan dihapus dari daftar dan alur aktif. Naskah yang sedang berada pada
          tahap ini tidak terpengaruh pada data contoh.
        </p>
      </Modal>
    </div>
  );
};

export default StatusNaskah;
