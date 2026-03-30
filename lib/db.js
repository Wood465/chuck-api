import { Pool } from "pg";

let pool;
let schemaReadyPromise;

function getPool() {
  if (!pool) {
    const connectionString = process.env.POSTGRES_URL || process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error("Missing POSTGRES_URL (or DATABASE_URL) environment variable");
    }

    pool = new Pool({ connectionString });
  }

  return pool;
}

async function ensureSchema() {
  if (!schemaReadyPromise) {
    const currentPool = getPool();

    schemaReadyPromise = (async () => {
      await currentPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          username TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL
        )
      `);

      await currentPool.query(`
        CREATE TABLE IF NOT EXISTS jokes (
          id SERIAL PRIMARY KEY,
          text TEXT NOT NULL,
          created_by INTEGER REFERENCES users(id) ON DELETE SET NULL
        )
      `);

      await currentPool.query(
        `INSERT INTO jokes (text, created_by)
         SELECT $1, NULL
         WHERE NOT EXISTS (SELECT 1 FROM jokes WHERE text = $1)`,
        ["Chuck Norris can divide by zero."]
      );

      await currentPool.query(
        `INSERT INTO jokes (text, created_by)
         SELECT $1, NULL
         WHERE NOT EXISTS (SELECT 1 FROM jokes WHERE text = $1)`,
        ["Chuck Norris counted to infinity. Twice."]
      );
    })();
  }

  await schemaReadyPromise;
}

export async function run(queryText, params = []) {
  const currentPool = getPool();
  await ensureSchema();

  const result = await currentPool.query(queryText, params);

  return {
    lastID: result.rows[0]?.id ?? null,
    changes: result.rowCount ?? 0,
  };
}

export async function get(queryText, params = []) {
  const currentPool = getPool();
  await ensureSchema();

  const result = await currentPool.query(queryText, params);
  return result.rows[0] ?? null;
}

export async function all(queryText, params = []) {
  const currentPool = getPool();
  await ensureSchema();

  const result = await currentPool.query(queryText, params);
  return result.rows;
}
