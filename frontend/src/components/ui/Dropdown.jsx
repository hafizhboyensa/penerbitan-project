import { useEffect, useRef, useState } from "react";
import { IconCheck, IconChevronDown } from "../icons";

/**
 * Dropdown custom reusable. Dipakai sebagai pengganti <select className="input">.
 *
 * Props:
 * - id: id tombol pemicu (untuk label).
 * - label: teks label di atas, opsional (gaya .label).
 * - value: nilai terpilih.
 * - onChange: dipanggil dengan nilai baru (bukan event).
 * - options: [{ value, label, disabled? }] atau string[].
 * - placeholder: tampil bila belum ada nilai terpilih.
 * - disabled: nonaktifkan dropdown.
 * - className: lebar/kelas wrapper luar (mis. "sm:w-52").
 * - ariaLabel: aria-label tombol pemicu bila tanpa label.
 */
const Dropdown = ({
  id,
  label,
  value,
  onChange,
  options = [],
  placeholder = "Pilih…",
  disabled = false,
  className = "",
  ariaLabel,
}) => {
  const [terbuka, setTerbuka] = useState(false);
  const [aktif, setAktif] = useState(-1);
  const wrapperRef = useRef(null);
  const tombolRef = useRef(null);

  const daftar = options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o
  );

  const indeksTerpilih = daftar.findIndex(
    (o) => String(o.value) === String(value)
  );
  const terpilih = indeksTerpilih >= 0 ? daftar[indeksTerpilih] : null;

  const buka = () => {
    if (disabled) return;
    setAktif(indeksTerpilih >= 0 ? indeksTerpilih : 0);
    setTerbuka(true);
  };

  const tutup = () => setTerbuka(false);

  const pilih = (opsi) => {
    if (opsi.disabled) return;
    onChange(opsi.value);
    tutup();
    tombolRef.current?.focus();
  };

  // Klik di luar wrapper menutup panel.
  useEffect(() => {
    if (!terbuka) return;
    const diLuar = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        tutup();
      }
    };
    document.addEventListener("mousedown", diLuar);
    return () => document.removeEventListener("mousedown", diLuar);
  }, [terbuka]);

  const tanganiTombol = (e) => {
    if (disabled) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!terbuka) buka();
    } else if (e.key === "Escape" && terbuka) {
      tutup();
    } else if ((e.key === "Enter" || e.key === " ") && terbuka) {
      // Enter/Space: pilih opsi aktif, bukan toggle tutup bawaan button.
      e.preventDefault();
      const opsi = daftar[aktif];
      if (opsi) pilih(opsi);
    }
  };

  const tanganiPanel = (e) => {
    if (e.key === "Escape") {
      tutup();
      tombolRef.current?.focus();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setAktif((i) => Math.min(i + 1, daftar.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAktif((i) => Math.max(i - 1, 0));
    }
  };

  const labelId = id ? `${id}-label` : undefined;

  return (
    <div
      ref={wrapperRef}
      className={`relative ${className}`}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) tutup();
      }}
      onKeyDown={tanganiPanel}
    >
      {label && (
        <label id={labelId} htmlFor={id} className="label">
          {label}
        </label>
      )}

      <button
        ref={tombolRef}
        type="button"
        id={id}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={terbuka}
        aria-label={ariaLabel}
        aria-labelledby={label ? labelId : undefined}
        onClick={() => (terbuka ? tutup() : buka())}
        onKeyDown={tanganiTombol}
        className={`input flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
          terbuka ? "border-navy-700 ring-2 ring-navy-700/15" : ""
        }`}
      >
        <span
          className={`truncate ${
            terpilih ? "text-ink" : "text-slate-400"
          }`}
        >
          {terpilih ? terpilih.label : placeholder}
        </span>
        <IconChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            terbuka ? "rotate-180" : ""
          }`}
        />
      </button>

      {terbuka && (
        <div
          role="listbox"
          aria-labelledby={labelId}
          className="absolute left-0 top-full z-30 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-line bg-white py-1.5 shadow-lg shadow-slate-900/5"
        >
          {daftar.length === 0 ? (
            <p className="px-3.5 py-2 text-sm text-muted-light">
              Tidak ada pilihan
            </p>
          ) : (
            daftar.map((opsi, i) => {
              const aktifDipilih = String(opsi.value) === String(value);
              return (
                <button
                  key={String(opsi.value)}
                  type="button"
                  role="option"
                  aria-selected={aktifDipilih}
                  disabled={opsi.disabled}
                  onMouseEnter={() => setAktif(i)}
                  onClick={() => pilih(opsi)}
                  className={`flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    aktifDipilih
                      ? "bg-navy-50 font-semibold text-navy-700"
                      : aktif === i
                        ? "bg-slate-50 text-ink"
                        : "text-slate-700"
                  }`}
                >
                  <span className="truncate">{opsi.label}</span>
                  {aktifDipilih && (
                    <IconCheck className="h-4 w-4 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
