import { Pool } from "pg";
import env from "./env.js";

const pool = new Pool({
  host: env.db.host,
  port: env.db.port,
  database: env.db.database,
  user: env.db.user,
  password: env.db.password,
});

pool.on("error", (err) => {
  console.error("Database error", err);
});

export default pool;
