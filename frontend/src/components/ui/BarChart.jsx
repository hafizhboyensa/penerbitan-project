import Card, { CardHeader } from "./Card";

/**
 * Grafik batang vertikal sederhana (tanpa library chart).
 * `data`: [{ bulan, nilai, aktif }]
 */
const BarChart = ({
  data,
  max = 20,
  title = "Naskah Masuk per Bulan",
  subtitle = "6 bulan terakhir",
}) => (
  <Card>
    <CardHeader title={title} subtitle={subtitle} />
    <div className="px-6 py-5">
      <div className="flex gap-3">
        {/* Sumbu Y */}
        <div className="flex h-[220px] w-6 flex-col justify-between text-right text-xs leading-4 text-slate-400">
          <span>{max}</span>
          <span>{max / 2}</span>
          <span>0</span>
        </div>

        {/* Area plot */}
        <div className="min-w-0 flex-1">
          <div className="relative h-[220px]">
            <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
              <div className="border-t border-dashed border-line" />
              <div className="border-t border-dashed border-line" />
              <div className="border-t border-dashed border-line" />
            </div>

            <div className="relative flex h-full items-end gap-2 sm:gap-4">
              {data.map((d) => (
                <div key={d.bulan} className="flex h-full flex-1 items-end justify-center">
                  <div
                    className={`w-8 rounded-md sm:w-12 ${
                      d.aktif ? "bg-amber-300" : "bg-navy-600"
                    }`}
                    style={{ height: `${Math.max((d.nilai / max) * 100, 2)}%` }}
                    title={`${d.bulan}: ${d.nilai} naskah`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-2 flex gap-2 sm:gap-4">
            {data.map((d) => (
              <div
                key={d.bulan}
                className={`flex-1 text-center text-xs leading-4 ${
                  d.aktif ? "font-semibold text-ink" : "text-muted-light"
                }`}
              >
                {d.bulan}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </Card>
);

export default BarChart;
