import { Link } from "react-router-dom";
import { IconArrowLeft } from "./icons";

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-6 text-center">
    <p className="font-lora text-7xl font-bold text-navy-700">404</p>
    <h1 className="mt-4 text-2xl font-semibold text-ink">Halaman tidak ditemukan</h1>
    <p className="mt-2 max-w-md text-base leading-6 text-muted-light">
      Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan.
    </p>
    <Link to="/" className="btn-primary mt-8">
      <IconArrowLeft className="h-4 w-4" />
      Kembali ke Beranda
    </Link>
  </div>
);

export default NotFound;
