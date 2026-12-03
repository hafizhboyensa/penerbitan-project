import axios from "axios";

/**
 * Instance axios terpusat.
 * - `withCredentials` agar cookie httpOnly ikut terkirim.
 * - `baseURL: "/api"` diproksi ke backend (lihat "proxy" di package.json).
 */
const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

/** Ambil pesan error yang ramah dari respons backend. */
export const getErrorMessage = (err, fallback = "Terjadi kesalahan. Silakan coba lagi.") =>
  err?.response?.data?.message || err?.message || fallback;

/**
 * Unduh file dari API dengan cookie sesi (autentikasi).
 * Mengatasi masalah 401 Unauthorized saat membuka link langsung dengan target="_blank".
 */
export const downloadBlob = async (url, fallbackName = "berkas") => {
  try {
    // api instance sudah pakai baseURL "/api", jadi hilangkan prefix "/api"
    // agar URL tidak menjadi "/api/api/admin/..." (404).
    const cleanUrl = url.replace(/^\/api/, "");
    const res = await api.get(cleanUrl, { responseType: "blob" });
    const blob = new Blob([res.data]);
    const disposition = res.headers?.["content-disposition"];
    let nama = fallbackName;
    if (disposition) {
      const cocok = /filename="?([^"]+)"?/.exec(disposition);
      if (cocok?.[1]) nama = cocok[1];
    }
    const urlObj = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = urlObj;
    a.download = nama;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(urlObj);
  } catch (err) {
    alert(getErrorMessage(err, "Gagal mengunduh berkas."));
  }
};

export default api;
