/** Pola email sederhana, cukup untuk mencegah salah ketik yang jelas. */
export const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalisasi nomor WhatsApp ke format lokal Indonesia (08xxxxxxxxxx).
 * Menerima 08…, 8…, 62…, dan +62… beserta spasi/strip/titik.
 */
export const normalisasiNomorWhatsApp = (nomor = "") => {
  let digit = String(nomor).replace(/\D/g, "");

  if (digit.startsWith("62")) {
    digit = "0" + digit.slice(2);
  } else if (digit.startsWith("8")) {
    digit = "0" + digit;
  }

  return digit;
};

/** Nomor WhatsApp Indonesia: 08, diawali 1-9, total 10-14 digit. */
export const POLA_NOMOR_WA = /^08[1-9]\d{7,11}$/;

export const validasiNomorWhatsApp = (nomor) =>
  POLA_NOMOR_WA.test(normalisasiNomorWhatsApp(nomor));

/**
 * Menentukan jenis kredensial yang diketik di form login.
 * @returns {"email" | "whatsapp" | "tidak-valid"}
 */
export const deteksiIdentifier = (nilai = "") => {
  const teks = String(nilai).trim();

  if (!teks) return "tidak-valid";
  if (teks.includes("@")) return POLA_EMAIL.test(teks) ? "email" : "tidak-valid";
  return validasiNomorWhatsApp(teks) ? "whatsapp" : "tidak-valid";
};
