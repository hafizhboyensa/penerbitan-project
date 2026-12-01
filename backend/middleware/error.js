import multer from "multer";
import env from "../config/env.js";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route ${req.method} ${req.originalUrl} tidak ditemukan`, 404));
};

export const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || "Terjadi kesalahan pada server";
  let details = err.details || null;

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    const pesanMulter = {
      LIMIT_FILE_SIZE: "Ukuran file terlalu besar",
      LIMIT_FILE_COUNT: "Jumlah file terlalu banyak",
      LIMIT_UNEXPECTED_FILE: "Field file tidak dikenali",
      LIMIT_PART_COUNT: "Jumlah bagian form terlalu banyak",
      LIMIT_FIELD_KEY: "Nama field terlalu panjang",
      LIMIT_FIELD_VALUE: "Nilai field terlalu panjang",
      LIMIT_FIELD_COUNT: "Jumlah field terlalu banyak",
    };
    message = pesanMulter[err.code] || "Upload file gagal";
  }

  if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Body JSON tidak valid";
  }

  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Sesi tidak valid atau sudah kedaluwarsa";
  }

  if (err.code === "23505") {
    statusCode = 409;
    message = "Data sudah digunakan";
    details = env.isProduction ? null : err.detail;
  } else if (err.code === "23503") {
    statusCode = 409;
    message = "Data masih digunakan oleh data lain";
    details = env.isProduction ? null : err.detail;
  } else if (err.code === "23502") {
    statusCode = 400;
    message = "Ada field wajib yang belum diisi";
    details = env.isProduction ? null : err.detail;
  } else if (err.code === "23514") {
    statusCode = 400;
    message = "Nilai data tidak memenuhi aturan database";
    details = env.isProduction ? null : err.detail;
  } else if (err.code === "22P02") {
    statusCode = 400;
    message = "Format data tidak valid";
    details = env.isProduction ? null : err.detail;
  }

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  const body = { message };
  if (details) body.details = details;
  if (!env.isProduction && statusCode >= 500) body.stack = err.stack;

  res.status(statusCode).json(body);
};

export default { notFoundHandler, errorHandler };
