/**
 * Kartu paket penerbitan bersama untuk Landing Page dan Pesan Naskah.
 * Urutan tampilan: nama paket (+ HOT SALE bila bestseller), deskripsi,
 * harga, benefit (satu poin per baris;
 * awalan ✓ = termasuk, - = tidak termasuk, tanpa awalan = poin biasa),
 * ketentuan (satu poin per baris),
 * lalu area tombol (children).
 * Bila onPilih diberikan, seluruh kartu berperan sebagai radio button:
 * klik / Enter / Space memilih kartu, indikator radio tampil di kiri nama.
 * paket: { nama, deskripsi, harga, ketentuan, benefit, bestseller }
 */

export const barisPoin = (teks) =>
  String(teks ?? "")
    .split("\n")
    .map((baris) => baris.trim().replace(/^[-•*·]\s*/, "").trim())
    .filter(Boolean);

/**
 * Pecah benefit per baris dengan status awalan:
 * ✓/✔ → termasuk true, -/–/— → termasuk false, bullet lain/tanpa awalan → null.
 */
export const barisBenefit = (teks) =>
  String(teks ?? "")
    .split("\n")
    .map((baris) => {
      const bersih = baris.trim();
      const centang = bersih.match(/^[✓✔]\s*(.*)$/);
      if (centang) return { teks: centang[1].trim(), termasuk: true };
      const minus = bersih.match(/^[-–—]\s*(.*)$/);
      if (minus) return { teks: minus[1].trim(), termasuk: false };
      return { teks: bersih.replace(/^[•*·]\s*/, "").trim(), termasuk: null };
    })
    .filter((item) => item.teks.length > 0);

export const IkonBenefit = ({ termasuk }) => {
  if (termasuk === true) {
    return (
      <span className="mt-0.5 flex w-4 shrink-0 justify-center" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 12.5l5 5L20 6.5" />
        </svg>
      </span>
    );
  }
  if (termasuk === false) {
    return (
      <span className="mt-0.5 flex w-4 shrink-0 justify-center" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round">
          <path d="M5 12h14" />
        </svg>
      </span>
    );
  }
  return (
    <span className="mt-0.5 flex w-4 shrink-0 justify-center" aria-hidden="true">
      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1E3A5F]" />
    </span>
  );
};

const SeksiBenefit = ({ teks }) => {
  const poin = barisBenefit(teks);
  if (poin.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">Benefit</p>
      <ul className="mt-2 space-y-1.5">
        {poin.map((item, i) => (
          <li
            key={i}
            className={`flex items-start gap-2.5 text-sm leading-5 ${
              item.termasuk === false
                ? "text-[#94A3B8]"
                : item.termasuk === true
                  ? "text-[#1E293B]"
                  : "text-[#314158]"
            }`}
          >
            <IkonBenefit termasuk={item.termasuk} />
            <span>{item.teks}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const SeksiPoin = ({ judul, teks }) => {
  const poin = barisPoin(teks);
  if (poin.length === 0) return null;

  return (
    <div className="mt-4">
      <p className="text-xs font-bold uppercase tracking-wide text-[#1E3A5F]">{judul}</p>
      <ul className="mt-2 space-y-1.5">
        {poin.map((baris, i) => (
          <li key={i} className="flex items-start gap-2.5 text-sm leading-5 text-[#314158]">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#1E3A5F]" />
            <span>{baris}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default function PaketCard({ paket, aktif = false, className = "", children, onPilih }) {
  const bisaDipilih = Boolean(onPilih);

  const handleKey = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onPilih();
    }
  };

  return (
    <div
      onClick={bisaDipilih ? onPilih : undefined}
      onKeyDown={bisaDipilih ? handleKey : undefined}
      role={bisaDipilih ? "radio" : undefined}
      aria-checked={bisaDipilih ? aktif : undefined}
      tabIndex={bisaDipilih ? 0 : undefined}
      className={`flex flex-col rounded-2xl border bg-white p-6 shadow-[0_1px_2px_0_rgba(15,23,42,0.04),0_4px_16px_-4px_rgba(15,23,42,0.08)] transition-all ${
        aktif ? "border-amber-400 ring-2 ring-amber-300" : "border-slate-200"
      } ${bisaDipilih ? "cursor-pointer" : ""} ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        {bisaDipilih && (
          <span
            className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
              aktif ? "border-amber-500" : "border-slate-300"
            }`}
            aria-hidden="true"
          >
            {aktif && <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />}
          </span>
        )}
        <h3 className="flex-1 text-xl font-semibold leading-7 text-[#0F172B]">{paket.nama}</h3>
        {paket.bestseller && (
          <span className="mt-0.5 shrink-0 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-bold leading-4 text-[#92400E] ring-1 ring-inset ring-amber-500/40">
            HOT SALE
          </span>
        )}
      </div>

      {paket.deskripsi && (
        <p className="mt-2 text-sm leading-[22.75px] text-[#45556C]">{paket.deskripsi}</p>
      )}

      <p className="mt-4 text-[28px] font-bold leading-[42px] tracking-[-0.025em] text-[#172E4B]">
        {paket.harga}
      </p>

      <div className="flex-1">
        <SeksiBenefit teks={paket.benefit} />
        <SeksiPoin judul="Ketentuan" teks={paket.ketentuan} />
      </div>

      {children && <div className="mt-6 w-full">{children}</div>}
    </div>
  );
}
