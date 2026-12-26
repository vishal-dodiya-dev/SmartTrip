// SQLite storage for saved trip plans, using Node's built-in node:sqlite.
// No external database server is needed; data lives in data/smarttrip.db.
const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const dataDir = path.join(__dirname, "..", "data");
fs.mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(path.join(dataDir, "smarttrip.db"));

db.exec(`CREATE TABLE IF NOT EXISTS trips (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  from_city TEXT NOT NULL,
  to_city TEXT NOT NULL,
  people INTEGER NOT NULL,
  days INTEGER NOT NULL,
  budget INTEGER NOT NULL,
  mode TEXT NOT NULL,
  total INTEGER NOT NULL,
  plan_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
)`);

function saveTrip(input, plan) {
  const info = db.prepare(
    `INSERT INTO trips (from_city, to_city, people, days, budget, mode, total, plan_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(plan.from, plan.to, plan.people, plan.days, plan.budget, plan.mode, plan.total, JSON.stringify(plan));
  return Number(info.lastInsertRowid);
}

function listTrips() {
  return db.prepare("SELECT * FROM trips ORDER BY id DESC").all().map(row => ({
    id: row.id, from: row.from_city, to: row.to_city, people: row.people,
    days: row.days, budget: row.budget, mode: row.mode, total: row.total,
    createdAt: row.created_at, plan: JSON.parse(row.plan_json)
  }));
}

function deleteTrip(id) {
  const info = db.prepare("DELETE FROM trips WHERE id = ?").run(id);
  return info.changes > 0;
}

module.exports = { saveTrip, listTrips, deleteTrip };
