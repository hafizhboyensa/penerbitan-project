import { IconChevronLeft, IconChevronRight } from "../icons";

/**
 * Footer pagination seragam untuk tabel panel.
 * `page` dimulai dari 1.
 */
const Pagination = ({ page, totalPages, onChange, from, to, total }) => {
  const totalHal = Math.max(totalPages, 1);

  // Halaman sedikit: tampil semua. Halaman banyak: jendela di sekitar
  // halaman aktif + halaman pertama/terakhir, sisanya penanda "…".
  const daftar = [];
  if (totalHal <= 7) {
    for (let n = 1; n <= totalHal; n++) daftar.push(n);
  } else {
    const unik = [
      ...new Set(
        [1, totalHal, page - 1, page, page + 1].filter((n) => n >= 1 && n <= totalHal)
      ),
    ].sort((a, b) => a - b);
    let sebelumnya = 0;
    for (const n of unik) {
      if (sebelumnya && n - sebelumnya > 1) daftar.push("…");
      daftar.push(n);
      sebelumnya = n;
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-light">
        Menampilkan {total === 0 ? 0 : from}–{to} dari {total} data
      </p>

      <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-end">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-200"
        >
          <IconChevronLeft className="h-4 w-4" />
        </button>

        {daftar.map((n, i) =>
          n === "…" ? (
            <span
              key={`jeda-${i}`}
              aria-hidden="true"
              className="select-none px-1 text-sm text-muted-light"
            >
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              onClick={() => onChange(n)}
              aria-current={n === page ? "page" : undefined}
              className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors ${
                n === page
                  ? "bg-navy-700 text-white"
                  : "text-muted hover:bg-slate-100"
              }`}
            >
              {n}
            </button>
          )
        )}

        <button
          type="button"
          onClick={() => onChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Halaman berikutnya"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-200"
        >
          <IconChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
