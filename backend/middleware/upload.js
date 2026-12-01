import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import env from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { SUBFOLDER_UPLOAD, pastikanFolderUpload } from "../utils/file.js";

pastikanFolderUpload();

const MIME_NASKAH = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream",
]);
const EXT_NASKAH = new Set([".pdf", ".doc", ".docx"]);
const MIME_GAMBAR = new Set(["image/jpeg", "image/jpg", "image/png"]);
const EXT_GAMBAR = new Set([".jpg", ".jpeg", ".png"]);

const ambilEkstensi = (nama) => path.extname(nama || "").toLowerCase();
const namaAman = (asli) => `${Date.now()}-${crypto.randomUUID()}${ambilEkstensi(asli)}`;

const simpanKe = (folder) =>
  multer.diskStorage({
    destination: (req, file, cb) => {
      const tujuan = path.join(env.uploadDir, folder);
      fs.mkdir(tujuan, { recursive: true }, (error) => cb(error, tujuan));
    },
    filename: (req, file, cb) => cb(null, namaAman(file.originalname)),
  });

const validasiBerkas = (file, jenis) => {
  const ext = ambilEkstensi(file.originalname);

  if (jenis === "naskah") {
    if (!EXT_NASKAH.has(ext) || !MIME_NASKAH.has(file.mimetype)) {
      return "Berkas naskah harus PDF, DOC, atau DOCX";
    }
    return null;
  }

  if (jenis === "gambar") {
    if (!EXT_GAMBAR.has(ext) || !MIME_GAMBAR.has(file.mimetype)) {
      return "Berkas harus berupa gambar JPG atau PNG";
    }
    return null;
  }

  return "Jenis berkas tidak didukung";
};

const buatUploader = ({ folder, jenis, maxMb }) =>
  multer({
    storage: simpanKe(folder),
    limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      const pesan = validasiBerkas(file, jenis);
      if (pesan) return cb(new AppError(pesan, 400));
      cb(null, true);
    },
  });

export const uploadNaskah = buatUploader({
  folder: SUBFOLDER_UPLOAD.naskah,
  jenis: "naskah",
  maxMb: env.batasUpload.naskahMb,
});

export const uploadBukti = buatUploader({
  folder: SUBFOLDER_UPLOAD.pembayaran,
  jenis: "gambar",
  maxMb: env.batasUpload.buktiMb,
});

export const uploadLogo = buatUploader({
  folder: SUBFOLDER_UPLOAD.logo,
  jenis: "gambar",
  maxMb: env.batasUpload.logoMb,
});

/**
 * Satu form pesanan berisi naskah + bukti transfer.
 * Batas total memakai batas naskah; route wajib mengecek ukuran bukti transfer.
 */
export const uploadPesanan = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      const folder =
        file.fieldname === "bukti_transfer"
          ? SUBFOLDER_UPLOAD.pembayaran
          : SUBFOLDER_UPLOAD.naskah;
      const tujuan = path.join(env.uploadDir, folder);
      fs.mkdir(tujuan, { recursive: true }, (error) => cb(error, tujuan));
    },
    filename: (req, file, cb) => cb(null, namaAman(file.originalname)),
  }),
  limits: {
    fileSize: Math.max(env.batasUpload.naskahMb, env.batasUpload.buktiMb) * 1024 * 1024,
    files: 2,
  },
  fileFilter: (req, file, cb) => {
    const jenis = file.fieldname === "bukti_transfer" ? "gambar" : "naskah";
    const pesan = validasiBerkas(file, jenis);
    if (pesan) return cb(new AppError(pesan, 400));
    cb(null, true);
  },
});

export const uploadPesananFields = uploadPesanan.fields([
  { name: "naskah", maxCount: 1 },
  { name: "bukti_transfer", maxCount: 1 },
]);

export default {
  uploadNaskah,
  uploadBukti,
  uploadLogo,
  uploadPesanan,
  uploadPesananFields,
};
