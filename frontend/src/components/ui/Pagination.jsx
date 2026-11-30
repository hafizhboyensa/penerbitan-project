import { IconChevronLeft, IconChevronRight } from "../icons";

/**
 * Footer pagination seragam untuk tabel panel.
 * `page` dimulai dari 1.
 */
const Pagination = ({ page, totalPages, onChange, from, to, total }) => {
  const halaman = Array.from({ length: Math.max(totalPages, 1) }, (_, i) => i + 1);

  return (
    <div className="flex flex-col gap-3 border-t border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-light">
        Menampilkan {total === 0 ? 0 : from}–{to} dari {total} data
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onChange(page - 1)}
          disabled={page <= 1}
          aria-label="Halaman sebelumnya"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-200"
        >
          <IconChevronLeft className="h-4 w-4" />
        </button>

        {halaman.map((n) => (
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
        ))}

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
