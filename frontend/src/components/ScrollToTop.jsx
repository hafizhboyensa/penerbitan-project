import { useEffect } from "react";
import { useLocation } from "react-router-dom";

/**
 * Kembalikan posisi scroll ke atas setiap pindah halaman.
 * Dilewati bila URL punya hash (anchor, mis. /#paket) agar lompatan anchor tetap jalan.
 * Hanya bereaksi pada perubahan pathname, bukan query string.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) return;
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
