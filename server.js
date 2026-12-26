const path = require("path");
const express = require("express");
const { buildPlan } = require("./lib/planner");
const db = require("./lib/db");

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Calculate a plan without saving it.
app.post("/api/plan", (req, res) => {
  res.json(buildPlan(req.body || {}));
});

// Save a trip plan to the SQLite database.
app.post("/api/trips", (req, res) => {
  const plan = buildPlan(req.body || {});
  const id = db.saveTrip(req.body || {}, plan);
  res.status(201).json({ id, plan });
});

// List saved trip plans.
app.get("/api/trips", (req, res) => {
  res.json(db.listTrips());
});

// Delete a saved trip plan.
app.delete("/api/trips/:id", (req, res) => {
  const ok = db.deleteTrip(parseInt(req.params.id));
  if (!ok) return res.status(404).json({ error: "Trip not found" });
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`SmartTrip running at http://localhost:${PORT}`));
