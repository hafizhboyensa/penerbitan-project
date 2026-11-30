import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card, { CardHeader } from "../../components/ui/Card";
import Tabs from "../../components/ui/Tabs";
import { PaketBadge, RoleBadge, StatusBadge } from "../../components/ui/Badge";
import {
  IconCheckCircle,
  IconChevronRight,
  IconEye,
  IconEyeOff,
  IconLock,
  IconMapPin,
} from "../../components/icons";
import { useAuth } from "../../context/AuthContext";
import { initials } from "../../lib/format";
import { naskahSaya, profilPenulis } from "./dashboardData";

const InfoRow = ({ label, value }) => (
  <div className="flex flex-col gap-1 border-b border-line py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between">
    <dt className="text-sm text-muted-light">{label}</dt>
    <dd className="break-words text-sm font-medium text-ink sm:text-right">{value || "—"}</dd>
  </div>
);

const SandiInput = ({ id, label, value, onChange, lihat, onToggle, autoComplete }) => (
  <div>
    <label htmlFor={id} className="label">
      {label}
    </label>
    <div className="relative">
      <input
        id={id}
        type={lihat ? "text" : "password"}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className="input pr-11"
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={lihat ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-400 hover:text-navy-700"
      >
        {lihat ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
      </button>
    </div>
  </div>
);

const Profil = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState("data");

  const [profil, setProfil] = useState({
    nama: user?.nama_lengkap ?? "",
    email: user?.email ?? "",
    kontak: user?.no_kontak ?? "",
    institusi: profilPenulis.institusi,
  });
  const [draft, setDraft] = useState(profil);
  const [edit, setEdit] = useState(false);
  const [pesanData, setPesanData] = useState("");

  const [sandi, setSandi] = useState({ lama: "", baru: "", konfirmasi: "" });
  const [lihatSandi, setLihatSandi] = useState(false);
  const [pesanSandi, setPesanSandi] = useState({ jenis: "", teks: "" });

  const totalNaskah = naskahSaya.length;
  const totalTerbit = naskahSaya.filter((n) => n.status === "Terbit").length;

  const mulaiEdit = () => {
    setDraft(profil);
    setPesanData("");
    setEdit(true);
  };

  const simpanData = (e) => {
    e.preventDefault();
    if (!draft.nama.trim() || !draft.email.trim()) {
      setPesanData("Nama lengkap dan email wajib diisi.");
      return;
    }
    setProfil(draft);
    setEdit(false);
    setPesanData("Perubahan data berhasil disimpan.");
  };

  const simpanSandi = (e) => {
    e.preventDefault();
    if (!sandi.lama || !sandi.baru || !sandi.konfirmasi) {
      setPesanSandi({ jenis: "error", teks: "Semua kolom kata sandi wajib diisi." });
      return;
    }
    if (sandi.baru.length < 8) {
      setPesanSandi({ jenis: "error", teks: "Kata sandi baru minimal 8 karakter." });
      return;
    }
    if (sandi.baru !== sandi.konfirmasi) {
      setPesanSandi({ jenis: "error", teks: "Konfirmasi kata sandi tidak cocok." });
      return;
    }
    setSandi({ lama: "", baru: "", konfirmasi: "" });
    setPesanSandi({ jenis: "sukses", teks: "Kata sandi berhasil diubah." });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil Saya"
        subtitle="Kelola data pribadi, kata sandi, dan lihat riwayat naskah."
      />

      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy-700 text-xl font-bold text-white">
            {initials(profil.nama)}
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold leading-7 text-ink">{profil.nama}</h2>
              <RoleBadge role={user?.role} />
            </div>
            <p className="mt-1 break-words text-sm text-muted">{profil.email}</p>
            <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-light">
              <IconMapPin className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                {profil.institusi} · Penulis sejak {profilPenulis.bergabung}
              </span>
            </p>
          </div>

          <div className="flex gap-3">
            <div className="min-w-[88px] rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-ink">{totalNaskah}</p>
              <p className="mt-0.5 text-xs text-muted-light">Naskah</p>
            </div>
            <div className="min-w-[88px] rounded-xl border border-line px-4 py-3 text-center">
              <p className="text-2xl font-bold leading-7 text-emerald-600">{totalTerbit}</p>
              <p className="mt-0.5 text-xs text-muted-light">Terbit</p>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="px-5 pt-2">
          <Tabs
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPesanData("");
              setPesanSandi({ jenis: "", teks: "" });
            }}
            items={[
              { value: "data", label: "Data Pribadi" },
              { value: "sandi", label: "Ubah Kata Sandi" },
              { value: "riwayat", label: "Riwayat Naskah" },
            ]}
          />
        </div>

        {tab === "data" && (
          <div>
            <CardHeader
              title="Informasi Akun"
              subtitle="Data yang tampil pada pesanan dan komunikasi admin."
              action={
                !edit && (
                  <button type="button" onClick={mulaiEdit} className="btn-outline btn-sm">
                    Ubah Data
                  </button>
                )
              }
            />

            {edit ? (
              <form onSubmit={simpanData} className="px-5 py-5 sm:px-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profil-nama" className="label">
                      Nama Lengkap
                    </label>
                    <input
                      id="profil-nama"
                      className="input"
                      value={draft.nama}
                      onChange={(e) => setDraft({ ...draft, nama: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="profil-email" className="label">
                      Email
                    </label>
                    <input
                      id="profil-email"
                      type="email"
                      className="input"
                      value={draft.email}
                      onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="profil-kontak" className="label">
                      Nomor WhatsApp
                    </label>
                    <input
                      id="profil-kontak"
                      className="input"
                      value={draft.kontak}
                      onChange={(e) => setDraft({ ...draft, kontak: e.target.value })}
                    />
                  </div>
                  <div>
                    <label htmlFor="profil-institusi" className="label">
                      Institusi
                    </label>
                    <input
                      id="profil-institusi"
                      className="input"
                      value={draft.institusi}
                      onChange={(e) => setDraft({ ...draft, institusi: e.target.value })}
                    />
                  </div>
                </div>

                {pesanData && (
                  <p className="mt-3 text-sm font-medium text-red-600">{pesanData}</p>
                )}

                <div className="mt-5 flex flex-wrap gap-2">
                  <button type="submit" className="btn-primary">
                    Simpan Perubahan
                  </button>
                  <button type="button" onClick={() => setEdit(false)} className="btn-ghost">
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <>
                {pesanData && (
                  <div className="mx-5 mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 sm:mx-6">
                    <IconCheckCircle className="h-4 w-4 shrink-0" />
                    {pesanData}
                  </div>
                )}
                <dl className="px-5 py-2 sm:px-6">
                  <InfoRow label="Nama Lengkap" value={profil.nama} />
                  <InfoRow label="Email" value={profil.email} />
                  <InfoRow label="Nomor WhatsApp" value={profil.kontak} />
                  <InfoRow label="Institusi" value={profil.institusi} />
                  <InfoRow label="Bergabung" value={profilPenulis.bergabung} />
                </dl>
              </>
            )}
          </div>
        )}

        {tab === "sandi" && (
          <div>
            <CardHeader
              title="Ubah Kata Sandi"
              subtitle="Gunakan minimal 8 karakter agar akun tetap aman."
            />
            <form onSubmit={simpanSandi} className="max-w-xl space-y-4 px-5 py-5 sm:px-6">
              <SandiInput
                id="sandi-lama"
                label="Kata Sandi Lama"
                value={sandi.lama}
                onChange={(e) => setSandi({ ...sandi, lama: e.target.value })}
                lihat={lihatSandi}
                onToggle={() => setLihatSandi((v) => !v)}
                autoComplete="current-password"
              />
              <SandiInput
                id="sandi-baru"
                label="Kata Sandi Baru"
                value={sandi.baru}
                onChange={(e) => setSandi({ ...sandi, baru: e.target.value })}
                lihat={lihatSandi}
                onToggle={() => setLihatSandi((v) => !v)}
                autoComplete="new-password"
              />
              <SandiInput
                id="sandi-konfirmasi"
                label="Konfirmasi Kata Sandi Baru"
                value={sandi.konfirmasi}
                onChange={(e) => setSandi({ ...sandi, konfirmasi: e.target.value })}
                lihat={lihatSandi}
                onToggle={() => setLihatSandi((v) => !v)}
                autoComplete="new-password"
              />

              {pesanSandi.teks && (
                <p
                  className={`rounded-lg px-4 py-3 text-sm ${
                    pesanSandi.jenis === "sukses"
                      ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {pesanSandi.teks}
                </p>
              )}

              <button type="submit" className="btn-primary">
                <IconLock className="h-4 w-4" />
                Simpan Kata Sandi
              </button>
            </form>
          </div>
        )}

        {tab === "riwayat" && (
          <div>
            <CardHeader
              title="Riwayat Naskah"
              subtitle="Seluruh naskah yang pernah Anda ajukan."
              action={
                <Link to="/penulis/status" className="btn-ghost btn-sm">
                  Lihat status
                  <IconChevronRight className="h-4 w-4" />
                </Link>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-line bg-slate-50/70 text-xs font-semibold uppercase tracking-wide text-muted-light">
                    <th className="px-5 py-3">Naskah</th>
                    <th className="px-5 py-3">Paket</th>
                    <th className="px-5 py-3">Tanggal</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {naskahSaya.map((item) => (
                    <tr key={item.kode} className="hover:bg-slate-50/60">
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold leading-5 text-ink">{item.judul}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted-light">{item.kode}</p>
                      </td>
                      <td className="px-5 py-4">
                        <PaketBadge paket={item.paket} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-sm text-muted">
                        {item.tanggal}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default Profil;
