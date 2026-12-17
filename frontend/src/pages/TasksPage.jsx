import { useCallback, useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  Clock3,
  ListChecks,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useLocation } from "react-router-dom";

import { tasksApi } from "../api/tasks";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import Select from "../components/ui/Select";
import StatCard from "../components/ui/StatCard";
import { getErrorMessage } from "../lib/errors";

const STATUSES = [
  { value: "", label: "All" },
  { value: "TODO", label: "To Do" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "OVERDUE", label: "Overdue" },
];

const PRIORITIES = [
  { value: "", label: "All priorities" },
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

const EMPTY_FORM = {
  title: "",
  description: "",
  priority: "MEDIUM",
  dueDate: "",
};

function priorityTone(priority) {
  if (priority === "HIGH") return "danger";
  if (priority === "LOW") return "neutral";
  return "brand";
}

function statusTone(status) {
  if (status === "COMPLETED") return "success";
  if (status === "IN_PROGRESS") return "brand";
  return "neutral";
}

function statusLabel(status) {
  return STATUSES.find((item) => item.value === status)?.label ?? status;
}

function formatDueDate(value) {
  if (!value) return "No due date";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? "Invalid due date"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

export default function TasksPage() {
  const location = useLocation();
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState({ status: "", priority: "", search: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(
    () => Boolean(location.state?.openCreateTask)
  );
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState(null);
  const requestSequence = useRef(0);

  const loadTasks = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");

    try {
      const params = Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value)
      );
      if (params.status === "OVERDUE") {
        delete params.status;
        params.overdue = true;
      }
      const [taskData, statsData] = await Promise.all([
        tasksApi.list(params),
        tasksApi.stats(),
      ]);
      if (requestId !== requestSequence.current) return;
      setTasks(Array.isArray(taskData) ? taskData : []);
      setStats(statsData);
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setError(getErrorMessage(requestError, "Could not load your tasks."));
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTasks();
    }, filters.search ? 250 : 0);

    return () => window.clearTimeout(timer);
  }, [filters.search, loadTasks, refreshKey]);

  function openCreateDialog() {
    setError("");
    setEditingTask(null);
    setForm(EMPTY_FORM);
    setDialogOpen(true);
  }

  function openEditDialog(task) {
    setError("");
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description ?? "",
      priority: task.priority,
      dueDate: task.dueDate ?? "",
    });
    setDialogOpen(true);
  }

  function closeForm() {
    if (!saving) setDialogOpen(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      priority: form.priority,
      dueDate: form.dueDate || null,
    };

    try {
      if (editingTask) {
        await tasksApi.update(editingTask.id, payload);
        setNotice("Task updated.");
      } else {
        await tasksApi.create(payload);
        setNotice("Task created.");
      }
      setDialogOpen(false);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not save this task."));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(task, status) {
    setBusyTaskId(task.id);
    setError("");
    setNotice("");
    try {
      await tasksApi.updateStatus(task.id, status);
      setNotice("Task status updated.");
      await loadTasks();
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not update task status."));
    } finally {
      setBusyTaskId(null);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError("");
    setNotice("");
    try {
      await tasksApi.delete(pendingDelete.id);
      setPendingDelete(null);
      setNotice("Task deleted.");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not delete this task."));
    } finally {
      setDeleting(false);
    }
  }

  const setFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Tasks"
        description="Plan your work and keep track of what needs to get done."
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create task
          </Button>
        }
      />

      {error && (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><Alert>{error}</Alert></div>
          <Button
            variant="secondary"
            className="shrink-0"
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            Retry
          </Button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-700"
        >
          {notice}
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Total tasks" value={stats?.total} icon={ListChecks} loading={loading} />
        <StatCard label="Pending tasks" value={stats?.todo} icon={CircleDashed} loading={loading} />
        <StatCard label="In progress" value={stats?.inProgress} icon={Clock3} loading={loading} />
        <StatCard label="Completed" value={stats?.completed} icon={CheckCircle2} loading={loading} />
        <StatCard label="Overdue" value={stats?.overdue} icon={CalendarDays} loading={loading} />
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" aria-label="Filter tasks by status">
              {STATUSES.map((status) => (
                <button
                  key={status.value || "all"}
                  type="button"
                  aria-pressed={filters.status === status.value}
                  onClick={() => setFilter("status", status.value)}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    filters.status === status.value
                      ? "bg-brand text-white"
                      : "bg-canvas text-muted hover:bg-brand-soft hover:text-ink"
                  }`}
                >
                  {status.label}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={filters.search}
                  onChange={(event) => setFilter("search", event.target.value)}
                  placeholder="Search task titles..."
                  aria-label="Search tasks by title"
                  className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <Select
                aria-label="Filter tasks by priority"
                value={filters.priority}
                onChange={(event) => setFilter("priority", event.target.value)}
                className="sm:w-44"
              >
                {PRIORITIES.map((priority) => (
                  <option key={priority.value || "all"} value={priority.value}>
                    {priority.label}
                  </option>
                ))}
              </Select>
              <Button
                variant="secondary"
                className="shrink-0 px-3"
                onClick={() => setRefreshKey((key) => key + 1)}
                disabled={loading}
                aria-label="Refresh tasks"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted">
            Overdue tasks keep their To Do or In Progress status and appear in the Overdue filter instead.
            Completing a task removes it from Overdue.
          </p>

          {loading ? (
            <div role="status" aria-label="Loading tasks" className="space-y-3 py-2">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-20 animate-pulse rounded-xl bg-canvas" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="rounded-2xl bg-brand-soft p-4 text-brand">
                <ListChecks className="h-8 w-8" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-semibold text-ink">
                {filters.search || filters.status || filters.priority
                  ? "No matching tasks"
                  : "No tasks yet"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted">
                {filters.search || filters.status || filters.priority
                  ? "Try changing your search or filters."
                  : "Create your first task to start organizing your day."}
              </p>
              {!filters.search && !filters.status && !filters.priority && (
                <Button className="mt-4" onClick={openCreateDialog}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Create your first task
                </Button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {tasks.map((task) => (
                <li key={task.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words text-sm font-semibold text-ink">{task.title}</h2>
                      <Badge tone={priorityTone(task.priority)}>{task.priority}</Badge>
                      <Badge tone={statusTone(task.status)}>{statusLabel(task.status)}</Badge>
                      {task.overdue && <Badge tone="danger">OVERDUE</Badge>}
                    </div>
                    {task.description && (
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">
                        {task.description}
                      </p>
                    )}
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      Due {formatDueDate(task.dueDate)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      disabled={busyTaskId === task.id}
                      onChange={(event) => handleStatusChange(task, event.target.value)}
                      className="h-10 min-w-36 rounded-lg border border-line bg-surface px-2 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30 disabled:opacity-60"
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                    <Button
                      variant="secondary"
                      className="h-10 px-3"
                      onClick={() => openEditDialog(task)}
                      disabled={busyTaskId === task.id}
                      aria-label={`Edit ${task.title}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="secondary"
                      className="h-10 px-3 text-danger"
                      onClick={() => setPendingDelete(task)}
                      disabled={busyTaskId === task.id}
                      aria-label={`Delete ${task.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

      {dialogOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-navy/60 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-form-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="task-form-title" className="text-lg font-semibold text-ink">
                  {editingTask ? "Edit task" : "Create task"}
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Add the details you need to stay on track.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close task form"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                label="Title"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="What needs to be done?"
                maxLength={150}
                required
                autoFocus
              />
              <div>
                <label htmlFor="task-description" className="mb-1.5 block text-sm font-medium text-ink">
                  Description
                </label>
                <textarea
                  id="task-description"
                  value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  rows={4}
                  maxLength={5000}
                  placeholder="Add any useful details..."
                  className="w-full resize-y rounded-xl border border-line bg-surface p-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  label="Priority"
                  value={form.priority}
                  onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
                >
                  {PRIORITIES.filter((priority) => priority.value).map((priority) => (
                    <option key={priority.value} value={priority.value}>
                      {priority.label}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Due date"
                  type="date"
                  value={form.dueDate}
                  onChange={(event) => setForm((current) => ({ ...current, dueDate: event.target.value }))}
                />
              </div>
              {error && <Alert>{error}</Alert>}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={closeForm} disabled={saving}>
                  Cancel
                </Button>
                <Button type="submit" loading={saving}>
                  {editingTask ? "Save changes" : "Create task"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete task?"
        description={pendingDelete ? `“${pendingDelete.title}” will be permanently deleted.` : ""}
        confirmLabel="Delete task"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => !deleting && setPendingDelete(null)}
      />
    </div>
  );
}
