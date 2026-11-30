import { Link } from "react-router-dom";
import { IconSparkle } from "../../components/icons";

/**
 * Halaman sementara untuk menu yang desainnya belum tersedia.
 * Dipakai agar seluruh tautan sidebar tetap bisa diklik tanpa error.
 */
const PlaceholderPage = ({ title, description, backTo, backLabel = "Kembali ke Dashboard" }) => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="card w-full max-w-xl p-8 text-center sm:p-10">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
        <IconSparkle className="h-7 w-7" />
      </div>
      <h2 className="mt-5 text-xl font-semibold leading-7 text-ink">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-muted-light">
        {description ?? "Halaman ini sedang disiapkan dan akan segera tersedia."}
      </p>
      {backTo && (
        <Link to={backTo} className="btn-outline mt-6">
          {backLabel}
        </Link>
      )}
    </div>
  </div>
);

export default PlaceholderPage;
