import { useEffect } from "react";
import { IconX } from "../icons";

/**
 * Modal ringkas: tutup lewat tombol, klik latar, atau tombol Escape.
 */
const Modal = ({ open, onClose, title, subtitle, children, footer, size = "md", kelasZ = "z-[60]" }) => {
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={`fixed inset-0 ${kelasZ} flex items-end justify-center sm:items-center sm:p-4`}
    >
      <div className="absolute inset-0 bg-navy-950/50" onClick={onClose} />

      <div
        className={`relative w-full ${
          size === "lg" ? "max-w-2xl" : "max-w-lg"
        } overflow-hidden rounded-t-2xl bg-white shadow-panel sm:rounded-2xl`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h3 className="card-title">{title}</h3>
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="rounded-lg p-2 text-muted hover:bg-slate-100"
          >
            <IconX className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>

        {footer && <div className="border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
