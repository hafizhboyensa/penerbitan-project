import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

dotenv.config({ path: path.join(rootDir, ".env"), quiet: true });

const keAngka = (nilai, bawaan) => {
  const angka = Number(nilai);
  return Number.isFinite(angka) ? angka : bawaan;
};

const wajib = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD", "JWT_SECRET"];
const hilang = wajib.filter((kunci) => !process.env[kunci]);

if (hilang.length > 0) {
  throw new Error(`Environment wajib belum diisi: ${hilang.join(", ")}. Periksa file backend/.env`);
}

const nodeEnv = process.env.NODE_ENV || "development";

export const env = {
  nodeEnv,
  isProduction: nodeEnv === "production",
  port: keAngka(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",
  appUrl: process.env.APP_URL || process.env.CLIENT_URL || "http://localhost:3000",
  jwtSecret: process.env.JWT_SECRET,
  db: {
    host: process.env.DB_HOST,
    port: keAngka(process.env.DB_PORT, 5432),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
  uploadDir: path.resolve(rootDir, process.env.UPLOAD_DIR || "uploads"),
  batasUpload: {
    naskahMb: keAngka(process.env.MAX_NASKAH_MB, 20),
    buktiMb: keAngka(process.env.MAX_BUKTI_MB, 5),
    logoMb: keAngka(process.env.MAX_LOGO_MB, 2),
  },
  emailMode: process.env.EMAIL_MODE || "console",
  smtp: {
    host: process.env.SMTP_HOST || "",
    port: keAngka(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "noreply@penerbitan.com",
  },
  fonnteToken: process.env.FONNTE_TOKEN || "",
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  seed: {
    nama: process.env.SEED_SUPER_ADMIN_NAMA || "Super Admin",
    email: process.env.SEED_SUPER_ADMIN_EMAIL || "superadmin@example.com",
    kontak: process.env.SEED_SUPER_ADMIN_KONTAK || "081234567890",
    password: process.env.SEED_SUPER_ADMIN_PASSWORD || "",
  },
};

export default env;
