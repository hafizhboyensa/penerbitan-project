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

export default api;
