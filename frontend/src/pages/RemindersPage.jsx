import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  CalendarClock,
  Check,
  CircleDashed,
  Clock3,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { remindersApi } from "../api/reminders";
import { useAuth } from "../auth/useAuth";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import EmptyState from "../components/ui/EmptyState";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import Select from "../components/ui/Select";
import StatCard from "../components/ui/StatCard";
import { formatReminderDateTime } from "../lib/calendar";
import { getErrorMessage } from "../lib/errors";

const TABS = [
  { value: "ALL", label: "All" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "OVERDUE", label: "Overdue" },
  { value: "COMPLETED", label: "Completed" },
  { value: "DISMISSED", label: "Dismissed" },
];

const EMPTY_FORM = { title: "", description: "", reminderDateTime: "", priority: "MEDIUM" };

function formForDate(date) {
  return { ...EMPTY_FORM, reminderDateTime: `${date}T09:00` };
}

function priorityTone(priority) {
  if (priority === "HIGH") return "danger";
  if (priority === "LOW") return "neutral";
  return "brand";
}

function statusTone(status) {
  if (status === "COMPLETED") return "success";
  if (status === "DISMISSED") return "neutral";
  return "brand";
}

export default function RemindersPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [reminders, setReminders] = useState([]);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState("UPCOMING");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(location.state?.createReminderDate));
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() =>
    location.state?.createReminderDate ? formForDate(location.state.createReminderDate) : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const requestSequence = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (tab === "COMPLETED" || tab === "DISMISSED") params.status = tab;
      if (tab === "ALL" && search.trim()) params.search = search.trim();
      const listRequest = tab === "UPCOMING"
        ? remindersApi.upcoming()
        : tab === "OVERDUE"
          ? remindersApi.overdue()
          : remindersApi.list(params);
      const [listData, statsData] = await Promise.all([listRequest, remindersApi.stats()]);
      if (requestId !== requestSequence.current) return;
      const searchTerm = search.trim().toLocaleLowerCase();
      setReminders((Array.isArray(listData) ? listData : []).filter((item) =>
        !searchTerm || item.title.toLocaleLowerCase().includes(searchTerm)
      ));
      setStats(statsData);
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setError(getErrorMessage(requestError, "Could not load your reminders."));
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [search, tab]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [loadData, refreshKey, search]);

  const openCreateDialog = useCallback((date) => {
    setError("");
    setEditing(null);
    setForm(date ? formForDate(date) : EMPTY_FORM);
    setDialogOpen(true);
  }, []);

  useEffect(() => {
    if (location.state?.createReminderDate) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  function openEditDialog(reminder) {
    setError("");
    setEditing(reminder);
    setForm({
      title: reminder.title,
      description: reminder.description ?? "",
      reminderDateTime: reminder.reminderDateTime?.slice(0, 16) ?? "",
      priority: reminder.priority,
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
      reminderDateTime: form.reminderDateTime,
      priority: form.priority,
    };
    try {
      if (editing) {
        await remindersApi.update(editing.id, payload);
        setNotice("Reminder updated.");
      } else {
        await remindersApi.create(payload);
        setNotice("Reminder created.");
      }
      setDialogOpen(false);
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not save this reminder."));
    } finally {
      setSaving(false);
    }
  }

  async function handleTransition(reminder, action) {
    setBusyId(reminder.id);
    setError("");
    setNotice("");
    try {
      await remindersApi[action](reminder.id);
      setNotice(action === "complete" ? "Reminder completed." : "Reminder dismissed.");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not update this reminder."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setError("");
    try {
      await remindersApi.delete(pendingDelete.id);
      setPendingDelete(null);
      setNotice("Reminder deleted.");
      setRefreshKey((key) => key + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not delete this reminder."));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Reminders"
        description={`Keep important moments on time${user?.timezone ? ` · ${user.timezone}` : ""}.`}
        actions={
          <Button onClick={() => openCreateDialog()}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create reminder
          </Button>
        }
      />

      {error && (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><Alert>{error}</Alert></div>
          <Button variant="secondary" className="shrink-0" onClick={() => setRefreshKey((key) => key + 1)}>
            Retry
          </Button>
        </div>
      )}
      {notice && (
        <div role="status" className="flex items-center justify-between rounded-xl border border-green-300 bg-green-50 p-4 text-sm text-green-700">
          {notice}
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}><X className="h-4 w-4" /></button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total reminders" value={stats?.total} icon={Bell} loading={loading} />
        <StatCard label="Upcoming" value={stats?.upcoming} icon={CalendarClock} loading={loading} />
        <StatCard label="Overdue" value={stats?.overdue} icon={Clock3} loading={loading} />
        <StatCard label="Completed" value={stats?.completed} icon={Check} loading={loading} />
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2" aria-label="Filter reminders">
              {TABS.map((item) => (
                <button key={item.value} type="button" aria-pressed={tab === item.value}
                  onClick={() => setTab(item.value)}
                  className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                    tab === item.value ? "bg-brand text-white" : "bg-canvas text-muted hover:bg-brand-soft hover:text-ink"
                  }`}>
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input type="search" value={search} onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search reminders..." aria-label="Search reminders"
                  className="h-11 w-full rounded-xl border border-line bg-surface pl-9 pr-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/30" />
              </div>
              <Button variant="secondary" className="shrink-0 px-3" onClick={() => setRefreshKey((key) => key + 1)}
                disabled={loading} aria-label="Refresh reminders">
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </Button>
            </div>
          </div>

          {loading ? (
            <div role="status" aria-label="Loading reminders" className="space-y-3 py-2">
              {[1, 2, 3].map((item) => <div key={item} className="h-20 animate-pulse rounded-xl bg-canvas" />)}
            </div>
          ) : reminders.length === 0 ? (
            <EmptyState
              icon={CircleDashed}
              title={search ? "No matching reminders" : `No ${tab.toLocaleLowerCase()} reminders`}
              description={search ? "Try a different title search." : "Create a reminder to keep track of what matters."}
              action={!search && tab === "UPCOMING" ? <Button onClick={() => openCreateDialog()}><Plus className="h-4 w-4" />Create reminder</Button> : null}
            />
          ) : (
            <ul className="divide-y divide-line">
              {reminders.map((reminder) => (
                <li key={reminder.id} className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="break-words text-sm font-semibold text-ink">{reminder.title}</h2>
                      <Badge tone={priorityTone(reminder.priority)}>{reminder.priority}</Badge>
                      <Badge tone={statusTone(reminder.status)}>{reminder.status}</Badge>
                      {reminder.overdue && <Badge tone="danger">OVERDUE</Badge>}
                    </div>
                    {reminder.description && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-muted">{reminder.description}</p>}
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                      <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatReminderDateTime(reminder.reminderDateTime)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {reminder.status === "PENDING" && (
                      <>
                        <Button variant="secondary" className="h-10 px-3" onClick={() => handleTransition(reminder, "complete")}
                          disabled={busyId === reminder.id} aria-label={`Complete ${reminder.title}`}>
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button variant="secondary" className="h-10 px-3" onClick={() => handleTransition(reminder, "dismiss")}
                          disabled={busyId === reminder.id} aria-label={`Dismiss ${reminder.title}`}>
                          <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </>
                    )}
                    <Button variant="secondary" className="h-10 px-3" onClick={() => openEditDialog(reminder)}
                      disabled={busyId === reminder.id} aria-label={`Edit ${reminder.title}`}>
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button variant="secondary" className="h-10 px-3 text-danger" onClick={() => setPendingDelete(reminder)}
                      disabled={busyId === reminder.id} aria-label={`Delete ${reminder.title}`}>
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
        <div className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-navy/60 p-4"
          onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="reminder-form-title"
            className="my-auto w-full max-w-lg rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 id="reminder-form-title" className="text-lg font-semibold text-ink">{editing ? "Edit reminder" : "Create reminder"}</h2>
                <p className="mt-1 text-sm text-muted">The date and time use your profile timezone.</p>
              </div>
              <button type="button" aria-label="Close reminder form" onClick={closeForm} disabled={saving}
                className="rounded-lg p-2 text-muted hover:bg-canvas hover:text-ink disabled:opacity-50"><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Title" value={form.title} onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="What should you remember?" maxLength={150} required autoFocus />
              <div>
                <label htmlFor="reminder-description" className="mb-1.5 block text-sm font-medium text-ink">Description</label>
                <textarea id="reminder-description" value={form.description}
                  onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
                  rows={4} maxLength={5000} placeholder="Add helpful details..."
                  className="w-full resize-y rounded-xl border border-line bg-surface p-3.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/30" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Date and time" type="datetime-local" value={form.reminderDateTime} required
                  onChange={(event) => setForm((current) => ({ ...current, reminderDateTime: event.target.value }))} />
                <Select label="Priority" value={form.priority}
                  onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}>
                  {["LOW", "MEDIUM", "HIGH"].map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                </Select>
              </div>
              {error && <Alert>{error}</Alert>}
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="secondary" onClick={closeForm} disabled={saving}>Cancel</Button>
                <Button type="submit" loading={saving}>{editing ? "Save changes" : "Create reminder"}</Button>
              </div>
            </form>
          </section>
        </div>
      )}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete reminder?"
        description={pendingDelete ? `"${pendingDelete.title}" will be permanently deleted.` : ""}
        confirmLabel="Delete reminder" danger loading={deleting} onConfirm={handleDelete}
        onCancel={() => !deleting && setPendingDelete(null)} />
    </div>
  );
}
