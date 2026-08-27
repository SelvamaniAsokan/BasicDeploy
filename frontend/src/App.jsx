import { useEffect, useState } from "react";
import { supabase } from "./supabase";

const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [apiStatus, setApiStatus] = useState("Checking...");

  useEffect(() => {
    loadTasks();
    checkApi();
  }, []);

  async function checkApi() {
    try {
      const response = await fetch(`${API_URL}/health`);
      const data = await response.json();
      setApiStatus(data.status === "healthy" ? "Online" : "Offline");
    } catch {
      setApiStatus("Offline");
    }
  }

  async function loadTasks() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setTasks(data || []);
    }

    setLoading(false);
  }

  async function addTask(e) {
    e.preventDefault();

    if (!title.trim()) {
      setError("Task title is required");
      return;
    }

    setSaving(true);
    setError("");

    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title: title.trim(),
        description: description.trim(),
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      setError(error.message);
    } else {
      setTasks((current) => [data, ...current]);
      setTitle("");
      setDescription("");
    }

    setSaving(false);
  }

  async function toggleTask(task) {
    const status = task.status === "completed" ? "pending" : "completed";

    const { data, error } = await supabase
      .from("tasks")
      .update({ status })
      .eq("id", task.id)
      .select()
      .single();

    if (error) {
      setError(error.message);
      return;
    }

    setTasks((current) =>
      current.map((item) => (item.id === task.id ? data : item))
    );
  }

  async function deleteTask(id) {
    if (!window.confirm("Do you want to delete this task?")) return;

    const { error } = await supabase
      .from("tasks")
      .delete()
      .eq("id", id);

    if (error) {
      setError(error.message);
      return;
    }

    setTasks((current) => current.filter((task) => task.id !== id));
  }

  const completed = tasks.filter((task) => task.status === "completed").length;

  return (
    <main className="container">
      <header>
        <h1>Task Manager</h1>
        <p>React + FastAPI + Supabase</p>
        <small>FastAPI: {apiStatus}</small>
      </header>

      <section className="card">
        <h2>Create Task</h2>
        <form onSubmit={addTask}>
          <input
            type="text"
            placeholder="Enter task title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <textarea
            placeholder="Enter description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows="3"
          />

          <button disabled={saving}>
            {saving ? "Saving..." : "Add Task"}
          </button>
        </form>
      </section>

      <section className="summary">
        <div>Total: {tasks.length}</div>
        <div>Completed: {completed}</div>
        <div>Pending: {tasks.length - completed}</div>
      </section>

      {error && <div className="error">{error}</div>}

      <h2>My Tasks</h2>

      {loading ? (
        <div className="empty">Loading tasks...</div>
      ) : tasks.length === 0 ? (
        <div className="empty">No tasks found. Create your first task.</div>
      ) : (
        tasks.map((task) => (
          <article className="task" key={task.id}>
            <div className="task-info">
              <h3 className={task.status === "completed" ? "completed-text" : ""}>
                {task.title}
              </h3>
              {task.description && <p>{task.description}</p>}
              <span className={`status ${task.status}`}>{task.status}</span>
            </div>

            <div className="actions">
              <button onClick={() => toggleTask(task)}>
                {task.status === "completed" ? "Mark Pending" : "Complete"}
              </button>
              <button className="delete" onClick={() => deleteTask(task.id)}>
                Delete
              </button>
            </div>
          </article>
        ))
      )}
    </main>
  );
}

export default App;
