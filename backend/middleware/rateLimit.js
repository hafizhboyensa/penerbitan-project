import rateLimit from "express-rate-limit";

const pesan = { message: "Terlalu banyak percobaan. Silakan coba lagi nanti." };

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: pesan,
});

export const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: pesan,
});

export default { authLimiter, resetLimiter };
