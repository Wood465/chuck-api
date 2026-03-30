import fs from "fs";
import path from "path";
import sqlite3 from "sqlite3";

const sqlite = sqlite3.verbose();

const localDbPath = path.join(process.cwd(), "database.db");
const dbPath = process.env.VERCEL ? "/tmp/database.db" : localDbPath;

if (process.env.VERCEL && !fs.existsSync(dbPath) && fs.existsSync(localDbPath)) {
  fs.copyFileSync(localDbPath, dbPath);
}

const db = new sqlite.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      password TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS jokes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      text TEXT NOT NULL,
      created_by INTEGER,
      FOREIGN KEY(created_by) REFERENCES users(id)
    )
  `);

  db.run(`
    INSERT INTO jokes (text, created_by)
    SELECT 'Chuck Norris can divide by zero.', NULL
    WHERE NOT EXISTS (
      SELECT 1 FROM jokes WHERE text = 'Chuck Norris can divide by zero.'
    )
  `);

  db.run(`
    INSERT INTO jokes (text, created_by)
    SELECT 'Chuck Norris counted to infinity. Twice.', NULL
    WHERE NOT EXISTS (
      SELECT 1 FROM jokes WHERE text = 'Chuck Norris counted to infinity. Twice.'
    )
  `);
});

export function run(query, params = []) {
  return new Promise((resolve, reject) => {
    db.run(query, params, function onRun(err) {
      if (err) {
        reject(err);
        return;
      }

      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function get(query, params = []) {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(row);
    });
  });
}

export function all(query, params = []) {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) {
        reject(err);
        return;
      }

      resolve(rows);
    });
  });
}
