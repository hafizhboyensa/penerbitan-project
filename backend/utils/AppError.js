export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const badRequest = (message, details = null) => new AppError(message, 400, details);
export const unauthorized = (message = "Tidak diizinkan") => new AppError(message, 401);
export const forbidden = (message = "Akses ditolak") => new AppError(message, 403);
export const notFound = (message = "Data tidak ditemukan") => new AppError(message, 404);
export const conflict = (message, details = null) => new AppError(message, 409, details);
