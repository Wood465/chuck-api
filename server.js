const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const sqlite3 = require("sqlite3").verbose();
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const SECRET_KEY = process.env.SECRET_KEY || "skrivni_kljuc_123";

app.use(cors());
app.use(express.json());

const localDbPath = path.join(__dirname, "database.db");
const dbPath = process.env.VERCEL ? "/tmp/database.db" : localDbPath;

if (process.env.VERCEL && !fs.existsSync(dbPath) && fs.existsSync(localDbPath)) {
  fs.copyFileSync(localDbPath, dbPath);
}

const db = new sqlite3.Database(dbPath);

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

function authenticateToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token manjka" });
  }

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Neveljaven token" });
    }

    req.user = user;
    next();
  });
}

app.post("/register", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Uporabniško ime in geslo sta obvezna" });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      "INSERT INTO users (username, password) VALUES (?, ?)",
      [username, hashedPassword],
      function (err) {
        if (err) {
          return res.status(400).json({ message: "Uporabnik že obstaja" });
        }

        res.status(201).json({
          message: "Registracija uspešna",
          userId: this.lastID
        });
      }
    );
  } catch (error) {
    res.status(500).json({ message: "Napaka na strežniku" });
  }
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Uporabniško ime in geslo sta obvezna" });
  }

  db.get("SELECT * FROM users WHERE username = ?", [username], async (err, user) => {
    if (err) {
      return res.status(500).json({ message: "Napaka na strežniku" });
    }

    if (!user) {
      return res.status(401).json({ message: "Napačno uporabniško ime ali geslo" });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ message: "Napačno uporabniško ime ali geslo" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    res.json({
      message: "Prijava uspešna",
      token
    });
  });
});


app.get("/joke", (req, res) => {
  db.get("SELECT * FROM jokes ORDER BY RANDOM() LIMIT 1", [], (err, joke) => {
    if (err) {
      return res.status(500).json({ message: "Napaka na strežniku" });
    }

    res.json(joke);
  });
});

app.get("/jokes", (req, res) => {
  db.all("SELECT jokes.*, users.username FROM jokes left JOIN users ON jokes.created_by = users.id", [], (err, jokes) => {
    if (err) {
      return res.status(500).json({ message: "Napaka na strežniku" });
    }

    res.json(jokes);
  });
});

app.post("/jokes", authenticateToken, (req, res) => {
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ message: "Besedilo šale je obvezno" });
  }

  db.run(
    "INSERT INTO jokes (text, created_by) VALUES (?, ?)",
    [text, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ message: "Napaka pri dodajanju šale" });
      }

      res.status(201).json({
        message: "Šala dodana",
        jokeId: this.lastID
      });
    }
  );
});

app.put("/jokes/:id", authenticateToken, (req, res) => {
  const jokeId = req.params.id;
  const { text } = req.body;

  if (!text) {
    return res.status(400).json({ message: "Besedilo šale je obvezno" });
  }

  db.run(
    "UPDATE jokes SET text = ? WHERE id = ? AND created_by = ?",
    [text, jokeId, req.user.id],
    function (err) {
      if (err) {
        return res.status(500).json({ message: "Napaka pri posodobitvi šale" });
      }

      if (this.changes === 0) {
        return res.status(404).json({ message: "Šala ni bila najdena ali ni vaša" });
      }

      res.json({ message: "Šala posodobljena" });
    }
  );
});

app.delete("/jokes/:id", authenticateToken, (req, res) => {
  const jokeId = req.params.id;

  db.run("DELETE FROM jokes WHERE id = ?", [jokeId], function (err) {
    if (err) {
      return res.status(500).json({ message: "Napaka pri brisanju" });
    }

    if (this.changes === 0) {
      return res.status(404).json({ message: "Šala ni bila najdena" });
    }

    res.json({ message: "Šala izbrisana" });
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server deluje na http://localhost:${PORT}`);
  });
}

module.exports = app;
