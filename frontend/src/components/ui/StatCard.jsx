/**
 * Kartu statistik ringkas: label, angka besar, keterangan, dan ikon.
 */
const StatCard = ({ label, value, hint, icon: Ikon, tone = "blue" }) => {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    slate: "bg-slate-100 text-navy-700",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-red-50 text-red-600",
  };

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium leading-5 text-muted-light">{label}</p>
        {Ikon && (
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
              tones[tone] ?? tones.blue
            }`}
          >
            <Ikon className="h-5 w-5" />
          </span>
        )}
      </div>
      <p className="mt-2 text-[32px] font-bold leading-8 tracking-[-0.025em] text-ink">
        {value}
      </p>
      <p className="mt-2 text-xs leading-4 text-muted-light">{hint}</p>
    </div>
  );
};

export default StatCard;
