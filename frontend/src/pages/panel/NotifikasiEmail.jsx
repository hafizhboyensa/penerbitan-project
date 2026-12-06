import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Modal from "../../components/ui/Modal";
import ModalKonfirmasiSimpan from "../../components/ui/ModalKonfirmasiSimpan";
import Badge from "../../components/ui/Badge";
import { IconEye, IconMail, IconCheckCircle } from "../../components/icons";
import api, { getErrorMessage } from "../../lib/api";
import { templateKeUI } from "../../lib/admin";
import { variabelNotifikasi } from "./dashboardData";

const CONTOH = {
  "{nama_penulis}": "Dr. Rina Kartika Sari, M.Pd.",
  "{judul_naskah}": "Asesmen Autentik dalam Kurikulum Merdeka",
  "{kode_pesanan}": "LLT-2026-0010",
  "{status_baru}": "Proses Editing",
  "{catatan}": "Berkas sudah lengkap, naskah masuk penyuntingan.",
  "{nama_cv}": "CV. Literasi Langsung Terbit",
};

const gantiContoh = (teks = "") =>
  Object.entries(CONTOH).reduce((hasil, [kunci, nilai]) => hasil.split(kunci).join(nilai), teks);

const jenisLabel = (jenis) =>
  jenis === "email" ? "Email + notifikasi sistem" : "Hanya notifikasi sistem";

const NotifikasiEmail = () => {
  const [templates, setTemplates] = useState([]);
  const [aktifId, setAktifId] = useState(null);
  const [draft, setDraft] = useState({ subjek: "", isi: "", jenis: "email" });
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState("");
  const [pesan, setPesan] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [konfirmasiSimpan, setKonfirmasiSimpan] = useState(false);
  const [pratinjau, setPratinjau] = useState(false);
  const isiRef = useRef(null);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError("");
    try {
      const res = await api.get("/admin/template");
      const daftar = (res.data.template ?? []).map(templateKeUI);
      setTemplates(daftar);
      if (daftar.length > 0) {
        setAktifId((id) => (daftar.some((t) => t.id === id) ? id : daftar[0].id));
      }
    } catch (err) {
      setError(getErrorMessage(err, "Gagal memuat template notifikasi."));
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const aktif = useMemo(
    () => templates.find((t) => t.id === aktifId) ?? templates[0] ?? null,
    [templates, aktifId]
  );

  useEffect(() => {
    if (!aktif) return;
    setDraft({ subjek: aktif.subjek, isi: aktif.isi, jenis: aktif.jenis });
  }, [aktif]);

  const kotor = Boolean(
    aktif &&
      (draft.subjek !== aktif.subjek ||
        draft.isi !== aktif.isi ||
        draft.jenis !== aktif.jenis)
  );

  const pilih = (t) => {
    setAktifId(t.id);
    setDraft({ subjek: t.subjek, isi: t.isi, jenis: t.jenis });
    setPesan("");
    setError("");
  };

  const batal = () => {
    if (!aktif) return;
    setDraft({ subjek: aktif.subjek, isi: aktif.isi, jenis: aktif.jenis });
    setPesan("");
  };

  const mintaSimpan = () => {
    if (!aktif || menyimpan) return;

    if (!draft.subjek.trim()) return setError("Subjek template wajib diisi.");
    if (!draft.isi.trim()) return setError("Isi template wajib diisi.");

    setKonfirmasiSimpan(true);
  };

  const jalankanSimpan = async () => {
    if (!aktif || menyimpan) return;

    setMenyimpan(true);
    setError("");
    try {
      await api.patch(`/admin/template/${aktif.id}`, {
        subjek: draft.subjek.trim(),
        isi: draft.isi,
        jenis: draft.jenis,
      });
      setPesan(`Template “${aktif.nama}” berhasil disimpan.`);
      await muat();
    } catch (err) {
      setError(getErrorMessage(err, "Gagal menyimpan template."));
    } finally {
      setMenyimpan(false);
      setKonfirmasiSimpan(false);
    }
  };

  const sisipkan = (variabel) => {
    const el = isiRef.current;
    const mulai = el?.selectionStart ?? draft.isi.length;
    const akhir = el?.selectionEnd ?? mulai;
    const baru = draft.isi.slice(0, mulai) + variabel + draft.isi.slice(akhir);
    setDraft({ ...draft, isi: baru });
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(mulai + variabel.length, mulai + variabel.length);
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifikasi & Email"
        subtitle="Kelola template email otomatis yang dikirim ke penulis. Variabel akan diganti otomatis oleh sistem."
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

      {!memuat && templates.length === 0 && (
        <div className="rounded-xl border border-line bg-white px-5 py-10 text-center text-sm text-muted-light">
          Belum ada template notifikasi pada sistem.
        </div>
      )}

      {aktif && (
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card className="self-start">
          <div className="border-b border-line px-5 py-4">
            <h2 className="card-title">Daftar Template</h2>
            <p className="card-subtitle">
              {memuat ? "Memuat template…" : `${templates.length} template aktif`}
            </p>
          </div>

          <ul className="divide-y divide-line">
            {templates.map((t) => {
              const dipilih = t.id === aktif.id;
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => pilih(t)}
                    className={`flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors ${
                      dipilih ? "bg-amber-50/70" : "hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-ink">
                        <IconMail className="h-4 w-4 text-slate-400" />
                        {t.nama}
                      </span>
                      {dipilih && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                      )}
                    </div>
                    <span className="text-xs leading-5 text-muted-light">{t.deskripsi}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <Badge variant={t.jenis === "email" ? "blue" : "slate"} dot={false}>
                        {t.jenis === "email" ? "Email" : "Sistem"}
                      </Badge>
                      <span className="text-[11px] text-muted-light">
                        Diperbarui {t.diperbarui}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card>
          <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="card-title">Editor: {aktif.nama}</h2>
              <p className="card-subtitle">{aktif.deskripsi}</p>
            </div>
            <select
              value={draft.jenis}
              onChange={(e) => setDraft({ ...draft, jenis: e.target.value })}
              aria-label="Jenis pengiriman"
              className="input w-full sm:w-56"
            >
              <option value="email">Email + notifikasi sistem</option>
              <option value="sistem">Hanya notifikasi sistem</option>
            </select>
          </div>

          <div className="space-y-4 px-5 py-5">
            <div>
              <label htmlFor="template-subjek" className="label">
                Subjek Email
              </label>
              <input
                id="template-subjek"
                className="input"
                value={draft.subjek}
                onChange={(e) => setDraft({ ...draft, subjek: e.target.value })}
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
                value={draft.isi}
                onChange={(e) => setDraft({ ...draft, isi: e.target.value })}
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

            {draft.jenis === "email" && (
              <div className="flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3 text-xs leading-5 text-blue-800">
                <IconMail className="mt-0.5 h-4 w-4 shrink-0" />
                Template ini juga mengirim email ke alamat penulis. Pastikan subjek dan isi
                sudah final sebelum disimpan.
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-light">
              {kotor ? "Ada perubahan yang belum disimpan." : "Tidak ada perubahan."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={batal}
                disabled={!kotor}
                className="btn-ghost"
              >
                Batalkan Perubahan
              </button>
              <button
                type="button"
                onClick={() => setPratinjau(true)}
                className="btn-outline"
              >
                <IconEye className="h-4 w-4" />
                Pratinjau
              </button>
              <button
                type="button"
                onClick={mintaSimpan}
                disabled={menyimpan || !kotor}
                className="btn-primary"
              >
                <IconCheckCircle className="h-4 w-4" />
                {menyimpan ? "Menyimpan…" : "Simpan"}
              </button>
            </div>
          </div>
        </Card>
      </div>
      )}

      <Modal
        open={pratinjau}
        onClose={() => setPratinjau(false)}
        title="Pratinjau Email"
        subtitle={jenisLabel(draft.jenis)}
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
              {gantiContoh(draft.subjek)}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="whitespace-pre-line text-sm leading-7 text-muted">
              {gantiContoh(draft.isi)}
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

export default NotifikasiEmail;
