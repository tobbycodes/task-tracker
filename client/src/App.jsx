import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

async function request(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    throw new Error(`Request failed (${response.status}). Please try again.`);
  }
  return response.json();
}

function Icon({ name, className = "" }) {
  const sharedProps = {
    "aria-hidden": true,
    className: `icon ${className}`.trim(),
    fill: "none",
    stroke: "currentColor",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    strokeWidth: 2,
    viewBox: "0 0 24 24",
  };

  switch (name) {
    case "plus":
      return <svg {...sharedProps}><path d="M12 5v14M5 12h14" /></svg>;
    case "search":
      return <svg {...sharedProps}><circle cx="10.8" cy="10.8" r="6.3" /><path d="m16 16 4 4" /></svg>;
    case "check":
      return <svg {...sharedProps}><path d="m6 12 4 4 8-8" /></svg>;
    case "clock":
      return <svg {...sharedProps}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "warning":
      return <svg {...sharedProps}><path d="M12 3 2.8 20h18.4L12 3Z" /><path d="M12 9v4m0 3h.01" /></svg>;
    case "edit":
      return <svg {...sharedProps}><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></svg>;
    case "trash":
      return <svg {...sharedProps}><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>;
    case "close":
      return <svg {...sharedProps}><path d="m6 6 12 12M18 6 6 18" /></svg>;
    default:
      return null;
  }
}

function getToday() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function formatDueDate(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", priority: "low", due_date: "" });
  const [isSavingTask, setIsSavingTask] = useState(false);
  const addDialogRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: "", priority: "medium", due_date: "" });
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    request("/api/tasks")
      .then(setTasks)
      .catch((loadError) => setError(loadError.message))
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    const dialog = addDialogRef.current;
    if (!dialog) return;

    if (isAdding && !dialog.open) {
      dialog.showModal();
      document.body.classList.add("modal-open");
      dialog.querySelector('[name="task-title"]')?.focus();
    } else if (!isAdding && dialog.open) {
      dialog.close();
      document.body.classList.remove("modal-open");
    }

    return () => document.body.classList.remove("modal-open");
  }, [isAdding]);

  const completedCount = tasks.filter((task) => Boolean(task.done)).length;
  const activeCount = tasks.length - completedCount;
  const overdueCount = tasks.filter(
    (task) => !task.done && task.due_date && task.due_date < getToday(),
  ).length;
  const completionRate = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  const shownTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase();
    return tasks.filter((task) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "active" && !task.done) ||
        (filter === "done" && Boolean(task.done));
      const matchesSearch = task.title.toLocaleLowerCase().includes(normalizedSearch);
      return matchesFilter && matchesSearch;
    });
  }, [tasks, filter, search]);

  async function addTask(event) {
    event.preventDefault();
    const title = newTask.title.trim();
    setError("");
    if (!title) {
      setError("Please enter a task name.");
      return;
    }

    setIsSavingTask(true);
    try {
      const task = await request("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...newTask, title }),
      });
      setTasks((currentTasks) => [task, ...currentTasks]);
      setNewTask({ title: "", priority: "low", due_date: "" });
      setIsAdding(false);
      setFilter("all");
      setSearch("");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setIsSavingTask(false);
    }
  }

  function openAddTask() {
    setNewTask({ title: "", priority: "low", due_date: "" });
    setError("");
    setIsAdding(true);
  }

  function closeAddTask() {
    setIsAdding(false);
    setNewTask({ title: "", priority: "low", due_date: "" });
    setError("");
  }

  async function updateTask(task, changes) {
    setError("");
    try {
      const updatedTask = await request(`/api/tasks/${task.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: task.title,
          priority: task.priority,
          due_date: task.due_date,
          done: Boolean(task.done),
          ...changes,
        }),
      });
      setTasks((currentTasks) =>
        currentTasks.map((currentTask) =>
          currentTask.id === updatedTask.id ? updatedTask : currentTask,
        ),
      );
      return true;
    } catch (saveError) {
      setError(saveError.message);
      return false;
    }
  }

  async function toggleTask(task) {
    await updateTask(task, { done: !Boolean(task.done) });
  }

  async function saveEdit(task) {
    const title = editDraft.title.trim();
    if (!title) {
      setError("Please enter a task name.");
      return;
    }

    const saved = await updateTask(task, { ...editDraft, title });
    if (saved) setEditingId(null);
  }

  async function deleteTask(taskId) {
    setError("");
    try {
      await request(`/api/tasks/${taskId}`, { method: "DELETE" });
      setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
    } catch (deleteError) {
      setError(deleteError.message);
    }
  }

  function startEditing(task) {
    setEditingId(task.id);
    setEditDraft({
      title: task.title,
      priority: task.priority,
      due_date: task.due_date || "",
    });
  }

  const filters = [
    { id: "all", label: "All" },
    { id: "active", label: "Active" },
    { id: "done", label: "Done" },
  ];

  return (
    <main className="app">
      <header className="page-header">
        <h1>Task Tracker</h1>
        <p>Stay on top of your work, every day.</p>
      </header>

      <section className="summary-grid" aria-label="Task summary">
        <article className="summary-card summary-card-total">
          <span>Total Tasks</span>
          <strong>{tasks.length}</strong>
          <span className="summary-icon summary-icon-check"><Icon name="check" /></span>
        </article>
        <article className="summary-card summary-card-progress">
          <span>In Progress</span>
          <strong>{activeCount}</strong>
          <span className="summary-icon summary-icon-clock"><Icon name="clock" /></span>
        </article>
        <article className="summary-card summary-card-overdue">
          <span>Overdue</span>
          <strong>{overdueCount}</strong>
          <span className="summary-icon summary-icon-warning"><Icon name="warning" /></span>
        </article>
        <article className="summary-card summary-card-completed">
          <span>Completed</span>
          <strong>{completedCount}</strong>
          <span className="summary-icon summary-icon-check"><Icon name="check" /></span>
        </article>
      </section>

      <div className="dashboard-grid">
        <section className="tasks-panel" aria-labelledby="tasks-heading">
          <div className="panel-heading">
            <h2 id="tasks-heading">Your Tasks</h2>
            <button
              className="add-task-button"
              type="button"
              onClick={openAddTask}
              aria-haspopup="dialog"
              aria-expanded={isAdding}
            >
              <Icon name="plus" />
              Add task
            </button>
          </div>

          <div className="task-toolbar">
            <div className="filter-list" aria-label="Filter tasks">
              {filters.map(({ id, label }) => (
                <button
                  className={`filter-button${filter === id ? " is-active" : ""}`}
                  key={id}
                  type="button"
                  aria-pressed={filter === id}
                  onClick={() => setFilter(id)}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="search-field">
              <Icon name="search" />
              <input
                type="search"
                placeholder="Search tasks..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="Search tasks"
              />
            </label>
          </div>

          {error && !isAdding && <p className="error-message" role="alert">{error}</p>}

          <div className="table-scroll-region">
            <table className="task-table">
              <thead>
                <tr>
                  <th scope="col" className="checkbox-column"><span className="visually-hidden">Done</span></th>
                  <th scope="col">Task</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Due</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td className="empty-row" colSpan="5">Loading tasks...</td></tr>
                ) : shownTasks.length === 0 ? (
                  <tr><td className="empty-row" colSpan="5">No tasks to show.</td></tr>
                ) : (
                  shownTasks.map((task) => (
                    <tr className={task.done ? "is-completed" : ""} key={task.id}>
                      <td className="checkbox-column" data-label="Done">
                        <input
                          className="task-checkbox"
                          type="checkbox"
                          checked={Boolean(task.done)}
                          onChange={() => toggleTask(task)}
                          aria-label={`Mark "${task.title}" ${task.done ? "active" : "completed"}`}
                        />
                      </td>
                      <td className="task-name-cell" data-label="Task">
                        {editingId === task.id ? (
                          <input
                            className="edit-task-input"
                            autoFocus
                            required
                            aria-label="Edit task name"
                            value={editDraft.title}
                            onChange={(event) => setEditDraft({ ...editDraft, title: event.target.value })}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault();
                                saveEdit(task);
                              }
                            }}
                          />
                        ) : (
                          <span className="task-name">{task.title}</span>
                        )}
                      </td>
                      <td className="priority-cell" data-label="Priority">
                        {editingId === task.id ? (
                          <select
                            className="edit-priority-input"
                            aria-label="Edit task priority"
                            value={editDraft.priority}
                            onChange={(event) => setEditDraft({ ...editDraft, priority: event.target.value })}
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                          </select>
                        ) : (
                          <span className={`priority-badge priority-${task.priority}`}>
                            {task.priority}
                          </span>
                        )}
                      </td>
                      <td className="due-date-cell" data-label="Due">
                        {editingId === task.id ? (
                          <input
                            className="edit-date-input"
                            aria-label="Edit due date"
                            type="date"
                            value={editDraft.due_date}
                            onChange={(event) => setEditDraft({ ...editDraft, due_date: event.target.value })}
                          />
                        ) : formatDueDate(task.due_date)}
                      </td>
                      <td className="actions-cell" data-label="Actions">
                        {editingId === task.id ? (
                          <>
                            <button className="text-button" type="button" onClick={() => saveEdit(task)}>
                              Save
                            </button>
                            <button className="text-button" type="button" onClick={() => setEditingId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              className="icon-button"
                              type="button"
                              aria-label={`Edit "${task.title}"`}
                              onClick={() => startEditing(task)}
                            >
                              <Icon name="edit" />
                            </button>
                            <button
                              className="icon-button"
                              type="button"
                              aria-label={`Delete "${task.title}"`}
                              onClick={() => deleteTask(task.id)}
                            >
                              <Icon name="trash" />
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="stats-panel" aria-labelledby="stats-heading">
          <h2 id="stats-heading">Quick Stats</h2>
          <div
            className="completion-chart"
            role="img"
            aria-label={`${completionRate}% completion rate`}
          >
            <svg className="completion-ring" viewBox="0 0 100 100" aria-hidden="true">
              <circle className="ring-track" cx="50" cy="50" r="40" pathLength="100" />
              <circle
                className="ring-progress"
                cx="50"
                cy="50"
                r="40"
                pathLength="100"
                strokeDasharray={`${completionRate} ${100 - completionRate}`}
              />
            </svg>
            <div className="completion-label">
              <strong>{completionRate}%</strong>
              <span>Completion<br />Rate</span>
            </div>
          </div>
          <dl className="stats-legend">
            <div>
              <dt><span className="legend-dot legend-completed" />Completed</dt>
              <dd>{completedCount}</dd>
            </div>
            <div>
              <dt><span className="legend-dot legend-pending" />Pending</dt>
              <dd>{activeCount}</dd>
            </div>
          </dl>
        </aside>
      </div>

      <dialog
        ref={addDialogRef}
        className="task-dialog"
        aria-labelledby="new-task-heading"
        onCancel={closeAddTask}
        onClose={closeAddTask}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeAddTask();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeAddTask();
        }}
      >
        <div className="task-dialog-header">
          <h2 id="new-task-heading">New task</h2>
          <button
            className="dialog-close-button"
            type="button"
            aria-label="Close new task dialog"
            onClick={closeAddTask}
          >
            <Icon name="close" />
          </button>
        </div>
        <form className="task-modal-form" onSubmit={addTask}>
          <label className="modal-field modal-field-wide">
            <span>Task</span>
            <input
              autoFocus
              name="task-title"
              required
              placeholder="What needs doing?"
              value={newTask.title}
              onChange={(event) => setNewTask({ ...newTask, title: event.target.value })}
            />
          </label>
          <label className="modal-field">
            <span>Priority</span>
            <select
              value={newTask.priority}
              onChange={(event) => setNewTask({ ...newTask, priority: event.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label className="modal-field">
            <span>Due date</span>
            <input
              type="date"
              value={newTask.due_date}
              onChange={(event) => setNewTask({ ...newTask, due_date: event.target.value })}
            />
          </label>
          {error && <p className="modal-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="secondary-button" type="button" onClick={closeAddTask}>
              Cancel
            </button>
            <button
              className="primary-button"
              type="submit"
              disabled={!newTask.title.trim() || isSavingTask}
            >
              {isSavingTask ? "Adding..." : "Add task"}
            </button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
