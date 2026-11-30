// Builds the SQLite database from db/schema.sql, db/seed.sql and db/skills.sql.
//   npm run db:setup   creates it if it doesn't exist yet. If it does, only adds the
//                      skills from db/skills.sql that are missing (safe to run anytime)
//   npm run db:reset   deletes it and rebuilds it, losing all data in it
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { hashPassword } from "../lib/password.mjs";

const file = process.env.DB_PATH ?? path.join("data", "app.db");
const reset = process.argv.includes("--reset");

// Adds the skills in db/skills.sql that aren't in the database yet. Returns how many.
function addSkills(db) {
  const count = () => db.prepare("SELECT COUNT(*) AS n FROM skills").get().n;
  const before = count();
  db.exec(fs.readFileSync("db/skills.sql", "utf8"));
  return count() - before;
}

if (fs.existsSync(file) && !reset) {
  const db = new DatabaseSync(file);
  const added = addSkills(db);
  db.close();
  console.log(`${file} already exists, so only missing skills were added (${added} new).`);
  process.exit(0);
}

fs.mkdirSync(path.dirname(file), { recursive: true });
try {
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(file + suffix, { force: true });
  }
} catch (error) {
  // Windows won't delete a file another program has open.
  if (error.code === "EPERM" || error.code === "EBUSY") {
    console.error(`Can't replace ${file} while the app is using it. Stop npm run dev (Ctrl+C), then try again.`);
    process.exit(1);
  }
  throw error;
}

const db = new DatabaseSync(file);
db.exec("PRAGMA foreign_keys = ON");
db.exec(fs.readFileSync("db/schema.sql", "utf8"));

// The seed can't hash a password in plain SQL, so the demo account is created here.
const demoPassword = process.env.DEMO_PASSWORD ?? "demo-password";
db.prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)").run(
  "demo",
  hashPassword(demoPassword)
);

db.exec(fs.readFileSync("db/seed.sql", "utf8"));
addSkills(db);
db.close();

console.log(`Built ${file} with the sample data. Demo login: demo / ${demoPassword}`);