import pg from "pg";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost")
    ? false
    : { rejectUnauthorized: false },
});

export async function initDb() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await pool.query(schema);
}

export async function getRecentMessages(limit = 50) {
  const { rows } = await pool.query(
    "SELECT id, sender_name, text, created_at FROM messages ORDER BY id DESC LIMIT $1",
    [limit]
  );
  return rows.reverse();
}

export async function insertMessage(senderName, text) {
  const { rows } = await pool.query(
    "INSERT INTO messages (sender_name, text) VALUES ($1, $2) RETURNING id, sender_name, text, created_at",
    [senderName, text]
  );
  return rows[0];
}
