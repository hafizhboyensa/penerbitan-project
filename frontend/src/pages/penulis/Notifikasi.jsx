import { useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Tabs from "../../components/ui/Tabs";
import {
  IconAlert,
  IconBook,
  IconCheckCircle,
  IconFileText,
  IconPrinter,
  IconWallet,
} from "../../components/icons";
import { notifikasiPenulis } from "./dashboardData";

const JENIS = {
  diterima: { icon: IconCheckCircle, kelas: "bg-blue-50 text-blue-600" },
  revisi: { icon: IconAlert, kelas: "bg-red-50 text-red-600" },
  pembayaran: { icon: IconWallet, kelas: "bg-emerald-50 text-emerald-600" },
  cetak: { icon: IconPrinter, kelas: "bg-violet-50 text-violet-600" },
  editing: { icon: IconFileText, kelas: "bg-orange-50 text-orange-600" },
  terbit: { icon: IconBook, kelas: "bg-emerald-50 text-emerald-600" },
};

const Notifikasi = () => {
  const [data, setData] = useState(notifikasiPenulis);
  const [tab, setTab] = useState("semua");

  const belumDibaca = data.filter((n) => n.belumDibaca).length;
  const tampil = tab === "belum" ? data.filter((n) => n.belumDibaca) : data;

  const tandaiSatu = (id) =>
    setData((prev) =>
      prev.map((n) => (n.id === id ? { ...n, belumDibaca: false } : n))
    );

  const tandaiSemua = () =>
    setData((prev) => prev.map((n) => ({ ...n, belumDibaca: false })));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifikasi"
        subtitle="Pembaruan status naskah, pembayaran, dan pesan dari admin."
        action={
          <button
            type="button"
            onClick={tandaiSemua}
            disabled={belumDibaca === 0}
            className="btn-outline"
          >
            Tandai semua dibaca
          </button>
        }
      />

      <Card>
        <div className="px-5 pt-2">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "semua", label: "Semua", count: data.length },
              { value: "belum", label: "Belum dibaca", count: belumDibaca },
            ]}
          />
        </div>

        {tampil.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <IconCheckCircle className="h-6 w-6" />
            </span>
            <p className="mt-4 text-sm font-semibold text-ink">Semua sudah dibaca</p>
            <p className="mt-1 text-sm text-muted-light">
              Tidak ada notifikasi baru untuk saat ini.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {tampil.map((n) => {
              const meta = JENIS[n.jenis] ?? JENIS.diterima;
              const Ikon = meta.icon;

              return (
                <li
                  key={n.id}
                  className={`flex gap-4 px-5 py-4 sm:px-6 ${
                    n.belumDibaca ? "bg-amber-50/40" : ""
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${meta.kelas}`}
                  >
                    <Ikon className="h-5 w-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start gap-2">
                      <p className="flex-1 text-sm font-semibold leading-5 text-ink">
                        {n.judul}
                      </p>
                      {n.belumDibaca && (
                        <span
                          className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400"
                          aria-label="Belum dibaca"
                        />
                      )}
                    </div>

                    <p className="mt-1 text-sm leading-[22px] text-muted">{n.isi}</p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className="text-xs text-slate-400">{n.waktu}</span>
                      <Link
                        to="/penulis/status"
                        className="text-xs font-semibold text-navy-700 hover:underline"
                      >
                        Lihat naskah
                      </Link>
                      {n.belumDibaca && (
                        <button
                          type="button"
                          onClick={() => tandaiSatu(n.id)}
                          className="text-xs font-semibold text-amber-700 hover:underline"
                        >
                          Tandai dibaca
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default Notifikasi;
