import { useEffect, useState } from "react";
import api from "./api";

/** Logo bawaan bila pengaturan belum punya logo unggahan. */
export const LOGO_BAWAAN = "/Image(1).png";

let cache = null;
let permintaan = null;

/**
 * Ambil URL logo penerbit dari pengaturan publik.
 * Hasil di-cache selama sesi agar navbar/footer tidak meminta berulang kali.
 */
const ambilLogo = async () => {
  if (cache !== null) return cache;
  if (permintaan) return permintaan;

  permintaan = api
    .get("/pengaturan")
    .then((res) => {
      const url = res.data?.pengaturan?.logo_url ?? null;
      cache = url ? `${url}?v=1` : null;
      return cache;
    })
    .catch(() => {
      cache = null;
      return null;
    })
    .finally(() => {
      permintaan = null;
    });

  return permintaan;
};

/**
 * Hook logo penerbit. Mengembalikan `LOGO_BAWAAN` selama memuat atau
 * bila admin belum mengunggah logo.
 */
export const useLogo = () => {
  const [src, setSrc] = useState(cache ?? LOGO_BAWAAN);

  useEffect(() => {
    let aktif = true;
    ambilLogo().then((url) => {
      if (aktif && url) setSrc(url);
    });
    return () => {
      aktif = false;
    };
  }, []);

  return src;
};

/** Paksa muat ulang logo (dipakai setelah admin mengganti logo). */
export const resetLogoCache = () => {
  cache = null;
  permintaan = null;
};

/* ------------------------------------------------------------------ */
/* Pengaturan publik                                                   */
/* ------------------------------------------------------------------ */

let cachePengaturan = null;
let permintaanPengaturan = null;

const ambilPengaturan = async () => {
  if (cachePengaturan !== null) return cachePengaturan;
  if (permintaanPengaturan) return permintaanPengaturan;

  permintaanPengaturan = api
    .get("/pengaturan")
    .then((res) => {
      cachePengaturan = res.data?.pengaturan ?? {};
      return cachePengaturan;
    })
    .catch(() => {
      cachePengaturan = {};
      return cachePengaturan;
    })
    .finally(() => {
      permintaanPengaturan = null;
    });

  return permintaanPengaturan;
};

/**
 * Hook pengaturan publik (kontak, alamat, rekening).
 * Mengembalikan `null` selama memuat agar pemanggil dapat memakai nilai bawaan.
 */
export const usePengaturan = () => {
  const [nilai, setNilai] = useState(cachePengaturan);

  useEffect(() => {
    let aktif = true;
    ambilPengaturan().then((data) => {
      if (aktif) setNilai(data);
    });
    return () => {
      aktif = false;
    };
  }, []);

  return nilai;
};

/** Paksa muat ulang pengaturan publik. */
export const resetPengaturanCache = () => {
  cachePengaturan = null;
  permintaanPengaturan = null;
};

export default useLogo;
