import fs from "node:fs/promises";
import path from "node:path";
import pool from "../config/db.js";
import { rootDir } from "../config/env.js";

const folderSql = path.join(rootDir, "sql");

const jalankan = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      nama_file character varying(255) PRIMARY KEY,
      dijalankan_pada timestamp without time zone NOT NULL DEFAULT now()
    )
  `);

  const semuaFile = (await fs.readdir(folderSql))
    .filter((nama) => nama.endsWith(".sql"))
    .sort();

  if (semuaFile.length === 0) {
    console.log("Tidak ada file migration di folder sql/.");
    return;
  }

  for (const namaFile of semuaFile) {
    const sudah = await pool.query(
      "SELECT 1 FROM schema_migrations WHERE nama_file = $1",
      [namaFile]
    );

    if (sudah.rows.length > 0) {
      console.log(`[skip] ${namaFile} sudah pernah dijalankan`);
      continue;
    }

    const sql = await fs.readFile(path.join(folderSql, namaFile), "utf8");
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(
        "INSERT INTO schema_migrations (nama_file) VALUES ($1)",
        [namaFile]
      );
      await client.query("COMMIT");
      console.log(`[ok] ${namaFile}`);
    } catch (error) {
      await client.query("ROLLBACK");
      console.error(`[gagal] ${namaFile}`);
      throw error;
    } finally {
      client.release();
    }
  }
};

jalankan()
  .then(async () => {
    console.log("Migration selesai.");
    await pool.end();
  })
  .catch(async (error) => {
    console.error(error);
    await pool.end();
    process.exitCode = 1;
  });
