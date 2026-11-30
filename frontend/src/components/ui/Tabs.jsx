/**
 * Tab sederhana dengan garis bawah amber untuk tab aktif.
 * `items`: [{ value, label, count? }]
 */
const Tabs = ({ items, value, onChange, className = "" }) => (
  <div
    role="tablist"
    className={`flex flex-wrap items-center gap-1 border-b border-line ${className}`}
  >
    {items.map((item) => {
      const aktif = item.value === value;

      return (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={aktif}
          onClick={() => onChange(item.value)}
          className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
            aktif
              ? "border-amber-400 text-navy-700"
              : "border-transparent text-muted-light hover:text-navy-700"
          }`}
        >
          {item.label}
          {typeof item.count === "number" && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold leading-4 ${
                aktif ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
              }`}
            >
              {item.count}
            </span>
          )}
        </button>
      );
    })}
  </div>
);

export default Tabs;
