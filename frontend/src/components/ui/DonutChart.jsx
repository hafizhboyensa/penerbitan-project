const SIZE = 176;
const STROKE = 22;
const RADIUS = (SIZE - STROKE) / 2;
const CIRC = 2 * Math.PI * RADIUS;
const GAP = 4; // jarak antar-segmen (satuan keliling)

/**
 * Grafik donut berbasis SVG. `data`: [{ label, value, color }].
 * `total` ditampilkan di tengah (default: jumlah value).
 */
const DonutChart = ({ data, total, centerLabel = "Total", className = "" }) => {
  const jumlah = data.reduce((acc, d) => acc + d.value, 0) || 1;
  const totalTampil = total ?? jumlah;

  let akumulasi = 0;

  return (
    <div className={`relative h-44 w-44 shrink-0 ${className}`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-44 w-44 -rotate-90">
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={STROKE}
        />
        {data.map((d) => {
          const panjang = (d.value / jumlah) * CIRC;
          const tampil = Math.max(panjang - GAP, 0);
          const el = (
            <circle
              key={d.label}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={d.color}
              strokeWidth={STROKE}
              strokeDasharray={`${tampil} ${CIRC - tampil}`}
              strokeDashoffset={-akumulasi}
            />
          );
          akumulasi += panjang;
          return el;
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold leading-9 text-ink">{totalTampil}</span>
        <span className="text-xs leading-4 text-muted-light">{centerLabel}</span>
      </div>
    </div>
  );
};

export const DonutLegend = ({ data }) => (
  <ul className="flex-1 space-y-2">
    {data.map((d) => (
      <li key={d.label} className="flex items-center gap-2 text-sm leading-5">
        <span
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: d.color }}
        />
        <span className="flex-1 text-muted">{d.label}</span>
        <span className="font-semibold text-ink">{d.value}</span>
      </li>
    ))}
  </ul>
);

export default DonutChart;
