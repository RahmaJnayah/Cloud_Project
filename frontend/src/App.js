import React, { useEffect, useState } from "react";

// The browser talks to the API through a RELATIVE path "/api".
// nginx (see nginx.conf) forwards "/api" to the backend service, so the
// front-end does NOT need to know the API's address at build time — crucial,
// because that address differs in Compose vs Kubernetes.
const API = "/api";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [stats, setStats] = useState({ views: 0, taskCount: 0 });

  async function load() {
    const [t, s] = await Promise.all([
      fetch(`${API}/tasks`).then((r) => r.json()),
      fetch(`${API}/stats`).then((r) => r.json()),
    ]);
    setTasks(t);
    setStats(s);
  }

  async function add(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
    setTitle("");
    load();
  }

  async function toggle(id) {
    await fetch(`${API}/tasks/${id}`, { method: "PUT" });
    load();
  }

  async function remove(id) {
    await fetch(`${API}/tasks/${id}`, { method: "DELETE" });
    load();
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>✅ TaskFlow</h1>
      <p style={{ color: "#666" }}>React → Express API → MongoDB + Redis</p>

      <div
        style={{
          display: "flex",
          gap: 24,
          background: "#f4f4f8",
          padding: 16,
          borderRadius: 8,
          marginBottom: 20,
        }}
      >
        <div>
          <strong>{stats.taskCount}</strong> tasks (MongoDB)
        </div>
        <div>
          <strong>{stats.views}</strong> dashboard views (Redis)
        </div>
      </div>

      <form onSubmit={add} style={{ display: "flex", gap: 8 }}>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New task..."
          style={{ flex: 1, padding: 8 }}
        />
        <button type="submit" style={{ padding: "8px 16px" }}>
          Add
        </button>
      </form>

      <ul style={{ listStyle: "none", padding: 0 }}>
        {tasks.map((t) => (
          <li
            key={t._id}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              margin: "8px 0",
            }}
          >
            <input
              type="checkbox"
              checked={t.done}
              onChange={() => toggle(t._id)}
            />
            <span
              style={{
                flex: 1,
                textDecoration: t.done ? "line-through" : "none",
                color: t.done ? "#999" : "#000",
              }}
            >
              {t.title}
            </span>
            <button onClick={() => remove(t._id)}>✕</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
