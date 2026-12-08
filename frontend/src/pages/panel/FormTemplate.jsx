import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Dropdown from "../../components/ui/Dropdown";
import { IconCheckCircle, IconChevronLeft, IconEye, IconMail } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { templateKeUI } from "../../lib/admin";
import { variabelNotifikasi } from "./dashboardData";
import { gantiContoh } from "./pratinjauTemplate";

const jenisLabel = (jenis) =>
  jenis === "email" ? "Email + notifikasi sistem" : "Hanya notifikasi sistem";

const FORM_KOSONG = { nama: "", deskripsi: "", subjek: "", isi: "", jenis: "email" };

const FormTemplate = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const modeEdit = Boolean(id);

  const [template, setTemplate] = useState(null);
  const [memuat, setMemuat] = useState(modeEdit);
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [pratinjau, setPratinjau] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState(FORM_KOSONG);
  const [formError, setFormError] = useState("");
  const isiRef = useRef(null);

  const muat = useCallback(async () => {
    if (!modeEdit) return;
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/template");
      const daftar = (res.data.template ?? []).map(templateKeUI);
      const item = daftar.find((t) => String(t.id) === String(id));

      if (!item) {
        setError("Template tidak ditemukan.");
        setMemuat(false);
        return;
      }

      setTemplate(item);
      setForm({
        nama: item.nama,
        deskripsi: item.deskripsi ?? "",
        subjek: item.subjek,
        isi: item.isi,
        jenis: item.jenis,
      });
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat template."));
    } finally {
      setMemuat(false);
    }
  }, [id, modeEdit]);

  useEffect(() => {
    muat();
  }, [muat]);

  const kotor = Boolean(
    modeEdit &&
      template &&
      (form.nama !== template.nama ||
        form.deskripsi !== (template.deskripsi ?? "") ||
        form.subjek !== template.subjek ||
        form.isi !== template.isi ||
        form.jenis !== template.jenis)
  );

  // Mode edit: kembali ke halaman sebelumnya (detail bila masuk dari
  // detail, daftar bila masuk dari daftar). Entri langsung/refresh
  // tidak punya riwayat di aplikasi, fallback ke detail template ini.
  const klikBatal = () => {
    if (menyimpan) return;
    if (!modeEdit) {
      navigate("/panel/notifikasi");
      return;
    }
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate(`/panel/notifikasi/${id}`);
    }
  };

  const mintaSimpan = (e) => {
    e.preventDefault();
    if (menyimpan) return;
    if (modeEdit && !kotor) return;

    if (!form.nama.trim()) return setFormError("Nama template wajib diisi.");
    if (form.nama.trim().length > 150)
      return setFormError("Nama template maksimal 150 karakter.");
    if (!form.subjek.trim()) return setFormError("Subjek template wajib diisi.");
    if (form.subjek.trim().length > 255)
      return setFormError("Subjek maksimal 255 karakter.");
    if (!form.isi.trim()) return setFormError("Isi template wajib diisi.");

    setFormError("");
    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (menyimpan) return;

    const payload = {
      nama: form.nama.trim(),
      deskripsi: form.deskripsi.trim(),
      subjek: form.subjek.trim(),
      isi: form.isi,
      jenis: form.jenis,
    };

    setFormError("");
    setMenyimpan(true);
    try {
      if (modeEdit) {
        await api.patch(`/admin/template/${encodeURIComponent(id)}`, payload);
        navigate("/panel/notifikasi", {
          state: { pesan: "Perubahan template berhasil disimpan." },
        });
      } else {
        await api.post("/admin/template", payload);
        navigate("/panel/notifikasi", {
          state: { pesan: "Template baru berhasil ditambahkan." },
        });
      }
    } catch (err) {
      setFormError(getErrorMessage(err, "Gagal menyimpan template."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const sisipkan = (variabel) => {
    const el = isiRef.current;
    const mulai = el?.selectionStart ?? form.isi.length;
    const akhir = el?.selectionEnd ?? mulai;
    const baru = form.isi.slice(0, mulai) + variabel + form.isi.slice(akhir);
    setForm({ ...form, isi: baru });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(mulai + variabel.length, mulai + variabel.length);
    });
  };

  const judul = modeEdit ? "Edit Template" : "Tambah Template";

  if (memuat) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Memuat template..." />
      </div>
    );
  }

  if (error && !template) {
    return (
      <div className="space-y-6">
        <PageHeader title={judul} subtitle="Terjadi kesalahan" />
        <Card>
          <div className="px-5 py-12 text-center">
            <p className="text-sm text-red-600">{error}</p>
            <button
              type="button"
              onClick={() => navigate("/panel/notifikasi")}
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
        subtitle={
          modeEdit
            ? "Ubah nama, deskripsi, subjek, isi, dan jenis pengiriman template."
            : "Lengkapi data template notifikasi baru. Variabel akan diganti otomatis oleh sistem."
        }
        action={
          <button
            type="button"
            onClick={() => navigate("/panel/notifikasi")}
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
          <h2 className="card-title">{modeEdit ? `Editor: ${template.nama}` : "Data Template"}</h2>
          <p className="card-subtitle">
            {modeEdit
              ? template.deskripsi || "—"
              : "Template baru tersimpan sebagai data master notifikasi."}
          </p>
        </div>

        <form onSubmit={mintaSimpan} className="space-y-4 px-5 py-5">
          <div>
            <label htmlFor="template-nama" className="label">
              Nama Template
            </label>
            <input
              id="template-nama"
              className="input"
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Contoh: Notifikasi Status Naskah"
            />
          </div>

          <div>
            <label htmlFor="template-deskripsi" className="label">
              Deskripsi
            </label>
            <textarea
              id="template-deskripsi"
              rows={3}
              className="input min-h-[90px] resize-y py-3"
              value={form.deskripsi}
              onChange={(e) => setForm({ ...form, deskripsi: e.target.value })}
              placeholder="Jelaskan kapan template ini digunakan."
            />
          </div>

          <Dropdown
            id="template-jenis"
            label="Jenis Pengiriman"
            value={form.jenis}
            onChange={(v) => setForm({ ...form, jenis: v })}
            options={[
              { value: "email", label: "Email + notifikasi sistem" },
              { value: "sistem", label: "Hanya notifikasi sistem" },
            ]}
          />

          <div>
            <label htmlFor="template-subjek" className="label">
              Subjek Email
            </label>
            <input
              id="template-subjek"
              className="input"
              value={form.subjek}
              onChange={(e) => setForm({ ...form, subjek: e.target.value })}
              placeholder="Subjek email…"
            />
          </div>

          <div>
            <label htmlFor="template-isi" className="label">
              Isi Pesan
            </label>
            <textarea
              id="template-isi"
              ref={isiRef}
              rows={8}
              className="input min-h-[180px] resize-y py-3 leading-6"
              value={form.isi}
              onChange={(e) => setForm({ ...form, isi: e.target.value })}
              placeholder="Tulis isi email…"
            />
            <p className="field-hint">
              Klik variabel di bawah untuk menyisipkan ke posisi kursor.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {variabelNotifikasi.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => sisipkan(v)}
                className="rounded-full border border-line bg-slate-50 px-2.5 py-1 font-mono text-xs text-navy-700 transition-colors hover:border-amber-300 hover:bg-amber-50"
              >
                {v}
              </button>
            ))}
          </div>

          {form.jenis === "email" && (
            <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 text-xs leading-5 text-blue-800">
              <IconMail className="mt-0.5 h-4 w-4 shrink-0" />
              Template ini juga mengirim email ke alamat penulis. Pastikan subjek dan isi
              sudah final sebelum disimpan.
            </div>
          )}

          {formError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {formError}
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-light">
              {modeEdit
                ? kotor
                  ? "Ada perubahan yang belum disimpan."
                  : "Tidak ada perubahan."
                : "Isi form lalu simpan untuk menambahkan template."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={klikBatal}
                disabled={menyimpan}
                className="btn-outline"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => setPratinjau(true)}
                className="btn-outline"
                disabled={menyimpan}
              >
                <IconEye className="h-4 w-4" />
                Pratinjau
              </button>
              <button
                type="submit"
                disabled={menyimpan || (modeEdit && !kotor)}
                className="btn-primary"
              >
                <IconCheckCircle className="h-4 w-4" />
                {menyimpan ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </div>
        </form>
      </Card>

      <Modal
        open={pratinjau}
        onClose={() => setPratinjau(false)}
        title="Pratinjau Email"
        subtitle={jenisLabel(form.jenis)}
        footer={
          <div className="flex justify-end">
            <button type="button" onClick={() => setPratinjau(false)} className="btn-primary">
              Tutup
            </button>
          </div>
        }
      >
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="border-b border-line bg-slate-50 px-5 py-4">
            <p className="text-xs uppercase tracking-wide text-muted-light">Subjek</p>
            <p className="mt-1 text-sm font-semibold text-ink">
              {gantiContoh(form.subjek)}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="whitespace-pre-line text-sm leading-7 text-muted">
              {gantiContoh(form.isi)}
            </p>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-light">
          Pratinjau memakai contoh data penulis dan naskah. Variabel asli akan diisi sistem
          saat email dikirim.
        </p>
      </Modal>

      <ModalKonfirmasiSimpan
        open={konfirmasiSimpan}
        onBatal={() => !menyimpan && setKonfirmasiSimpan(false)}
        onConfirm={jalankanSimpan}
        memuat={menyimpan}
      />
    </div>
  );
};

export default FormTemplate;
