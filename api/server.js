// ---------------------------------------------------------------------------
// TaskFlow Backend API micro-service
// Responsibilities:
//   - Expose a small REST API (/api/tasks) over HTTP
//   - Persist tasks in MongoDB (a separate micro-service / container)
//   - Use Redis (another container) to cache a "views" counter, which shows
//     inter-container communication with TWO data services
//   - Stay stateless itself, so Kubernetes can run many replicas of it
// ---------------------------------------------------------------------------

const express = require("express");
const mongoose = require("mongoose");
const { createClient } = require("redis");
const cors = require("cors");

const app = express();

// --- Configuration comes from ENVIRONMENT VARIABLES (12-factor principle) ---
// The SAME image runs locally, in Compose, and in Kubernetes; only the
// injected values change.
const PORT = process.env.PORT || 5000;
const MONGO_URL = process.env.MONGO_URL || "mongodb://localhost:27017/taskflow";
const REDIS_URL = process.env.REDIS_URL || "redis://localhost:6379";

app.use(cors());
app.use(express.json());

// --- MongoDB data model -----------------------------------------------------
const taskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  done: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
const Task = mongoose.model("Task", taskSchema);

// --- Redis client -----------------------------------------------------------
// Declared here; connected in start(). Used for a simple cached counter.
const redis = createClient({ url: REDIS_URL });
redis.on("error", (err) => console.log("[redis] error:", err.message));

// --- Routes -----------------------------------------------------------------

// Health endpoint: Compose & Kubernetes use this to know the container is alive
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    mongo: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    redis: redis.isOpen ? "connected" : "disconnected",
  });
});

// Stats: increment a Redis counter every time the dashboard loads.
// Demonstrates that the API talks to Redis (a second data container).
app.get("/api/stats", async (req, res) => {
  const views = await redis.incr("dashboard_views");
  const taskCount = await Task.countDocuments();
  res.json({ views, taskCount });
});

// List all tasks
app.get("/api/tasks", async (req, res) => {
  const tasks = await Task.find().sort({ createdAt: -1 });
  res.json(tasks);
});

// Create a task
app.post("/api/tasks", async (req, res) => {
  try {
    const task = await Task.create({ title: req.body.title });
    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Toggle done
app.put("/api/tasks/:id", async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) return res.status(404).json({ error: "not found" });
  task.done = !task.done;
  await task.save();
  res.json(task);
});

// Delete a task
app.delete("/api/tasks/:id", async (req, res) => {
  await Task.findByIdAndDelete(req.params.id);
  res.status(204).end();
});

// --- Startup ----------------------------------------------------------------
// Connect to MongoDB and Redis with retries, because in a cluster the data
// services may become ready a few seconds after the API.
async function connectMongo() {
  while (true) {
    try {
      await mongoose.connect(MONGO_URL);
      console.log("[api] connected to MongoDB");
      return;
    } catch (err) {
      console.log("[api] MongoDB not ready, retrying in 3s...", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

async function connectRedis() {
  while (true) {
    try {
      await redis.connect();
      console.log("[api] connected to Redis");
      return;
    } catch (err) {
      console.log("[api] Redis not ready, retrying in 3s...", err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

async function start() {
  await connectMongo();
  await connectRedis();
  app.listen(PORT, () => console.log(`[api] listening on port ${PORT}`));
}

start();
