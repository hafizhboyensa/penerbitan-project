import fs from "node:fs";
import path from "node:path";
import env from "../config/env.js";

export const SUBFOLDER_UPLOAD = {
  naskah: "naskah",
  pembayaran: "pembayaran",
  laporan: "laporan",
  logo: "logo",
};

export const pastikanFolderUpload = () => {
  fs.mkdirSync(env.uploadDir, { recursive: true });
  for (const folder of Object.values(SUBFOLDER_UPLOAD)) {
    fs.mkdirSync(path.join(env.uploadDir, folder), { recursive: true });
  }
};

export const pathAbsolutUpload = (pathRelatif) => {
  if (!pathRelatif) return null;
  const akar = path.resolve(env.uploadDir);
  const absolut = path.resolve(akar, pathRelatif);
  const dalamUpload = absolut === akar || absolut.startsWith(akar + path.sep);

  if (!dalamUpload) {
    throw new Error("Path file tidak valid");
  }

  return absolut;
};

/** Ubah path absolut dari multer menjadi path relatif terhadap folder upload. */
export const pathRelatifUpload = (file) => {
  if (!file?.path) return null;
  const akar = path.resolve(env.uploadDir);
  const relatif = path.relative(akar, path.resolve(file.path));

  if (relatif.startsWith("..") || path.isAbsolute(relatif)) {
    throw new Error("Path file di luar folder upload");
  }

  return relatif.replace(/\\/g, "/");
};

export const hapusFileUpload = async (pathRelatif) => {
  if (!pathRelatif) return;

  try {
    const absolut = pathAbsolutUpload(pathRelatif);
    await fs.promises.unlink(absolut);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`Gagal menghapus file upload ${pathRelatif}:`, error.message);
    }
  }
};

export const urlFileUpload = (pathRelatif) =>
  pathRelatif ? `/api/files/${pathRelatif.replace(/\\/g, "/")}` : null;
