import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import env from "./config/env.js";
import pool from "./config/db.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import penulisRoutes from "./routes/penulis.js";
import publikRoutes from "./routes/publik.js";
import { notFoundHandler, errorHandler } from "./middleware/error.js";
import { pastikanFolderUpload } from "./utils/file.js";

pastikanFolderUpload();

const app = express();

app.disable("x-powered-by");
// Selalu percayai satu hop proxy: react-scripts dev server (port 3000) dan
// reverse proxy production menambahkan header X-Forwarded-For. Tanpa ini,
// express-rate-limit melempar ERR_ERL_UNEXPECTED_X_FORWARDED_FOR.
app.set("trust proxy", 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Request tanpa body (mis. PATCH tanpa Content-Type) membuat req.body undefined
// pada Express 5. Normalkan menjadi objek kosong agar handler bisa membaca
// body.field tanpa pengecekan berulang.
app.use((req, _res, next) => {
  if (req.body === undefined || req.body === null) req.body = {};
  next();
});

app.use(cookieParser());

app.get("/api/health", async (req, res, next) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "ok",
      env: env.nodeEnv,
      waktu: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/penulis", penulisRoutes);
app.use("/api", publikRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

let server = null;

if (env.nodeEnv !== "test") {
  server = app.listen(env.port, () => {
    console.log(`Server berjalan di http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

const matikan = async (sinyal) => {
  console.log(`\nMenerima ${sinyal}, menutup server...`);

  if (server) {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  } else {
    await pool.end();
    process.exit(0);
  }

  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on("SIGINT", () => matikan("SIGINT"));
process.on("SIGTERM", () => matikan("SIGTERM"));

export default app;
