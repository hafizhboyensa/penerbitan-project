import { badRequest } from "./AppError.js";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POLA_NOMOR_WA = /^08[1-9]\d{7,11}$/;

export const teks = (nilai) => (typeof nilai === "string" ? nilai.trim() : "");

export const normalisasiNomor = (nomor = "") => {
  let digit = String(nomor).replace(/\D/g, "");

  if (digit.startsWith("62")) {
    digit = "0" + digit.slice(2);
  } else if (digit.startsWith("8")) {
    digit = "0" + digit;
  }

  return digit;
};

export const validasiEmail = (email) => POLA_EMAIL.test(teks(email));

export const validasiNomorWhatsApp = (nomor) => POLA_NOMOR_WA.test(normalisasiNomor(nomor));

export const bentukPencarianNomor = (nomor) => {
  const lokal = normalisasiNomor(nomor);
  if (!lokal) return [];
  return [lokal, "62" + lokal.slice(1), lokal.slice(1)];
};

export const wajibIsi = (data, daftarField) => {
  const kosong = daftarField.filter((field) => {
    const nilai = data?.[field];
    return nilai === undefined || nilai === null || (typeof nilai === "string" && nilai.trim() === "");
  });

  if (kosong.length > 0) {
    throw badRequest(`Field wajib belum diisi: ${kosong.join(", ")}`, { fields: kosong });
  }
};

export const keInteger = (nilai, namaField = "nilai") => {
  const angka = Number(nilai);
  if (!Number.isInteger(angka)) {
    throw badRequest(`${namaField} harus berupa bilangan bulat`);
  }
  return angka;
};

export const keAngka = (nilai, namaField = "nilai") => {
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) {
    throw badRequest(`${namaField} harus berupa angka`);
  }
  return angka;
};

export const pilihanValid = (nilai, daftar, namaField = "nilai") => {
  if (!daftar.includes(nilai)) {
    throw badRequest(`${namaField} tidak valid. Pilihan: ${daftar.join(", ")}`);
  }
  return nilai;
};

export const escapeLike = (nilai = "") => String(nilai).replace(/[\\%_]/g, "\\$&");

export const batasiTeks = (nilai, maksimal, namaField = "teks") => {
  const hasil = teks(nilai);
  if (hasil.length > maksimal) {
    throw badRequest(`${namaField} maksimal ${maksimal} karakter`);
  }
  return hasil;
};

export const tanggalValid = (nilai, namaField = "tanggal") => {
  if (!nilai) return null;
  const tanggal = new Date(nilai);
  if (Number.isNaN(tanggal.getTime())) {
    throw badRequest(`${namaField} tidak valid`);
  }
  return tanggal;
};
