import { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { subscriptionsApi } from "../api/subscriptions";
import { useAuth } from "../auth/useAuth";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import Select from "../components/ui/Select";
import StatCard from "../components/ui/StatCard";
import { getErrorMessage } from "../lib/errors";
import { formatMoney } from "../lib/format";
import { dateInTimezone } from "../lib/calendar";

const CATEGORIES = ["FOOD", "TRAVEL", "SHOPPING", "EDUCATION", "HEALTH", "BILLS", "ENTERTAINMENT", "OTHER"];
const PAYMENTS = ["CASH", "CARD", "BANK_TRANSFER", "UPI", "WALLET", "OTHER"];
const CYCLES = ["WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY"];
const EMPTY_FORM = {
  name: "",
  amount: "",
  billingCycle: "MONTHLY",
  nextBillingDate: "",
  category: "OTHER",
  paymentMethod: "CARD",
  status: "ACTIVE",
  description: "",
};

function label(value) {
  return value?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";
}

function statusTone(status) {
  if (status === "ACTIVE") return "success";
  if (status === "PAUSED") return "brand";
  return "neutral";
}

export default function SubscriptionsPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [subscriptions, setSubscriptions] = useState([]);
  const [upcoming, setUpcoming] = useState([]);
  const [stats, setStats] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(() => location.state?.openCreateSubscription
    ? { ...EMPTY_FORM, nextBillingDate: dateInTimezone(new Date(), user?.timezone) }
    : EMPTY_FORM);
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(location.state?.openCreateSubscription));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const sequence = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const [rows, upcomingRows, statsData] = await Promise.all([
        subscriptionsApi.list(params),
        subscriptionsApi.upcoming(30),
        subscriptionsApi.stats(),
      ]);
      if (requestId !== sequence.current) return;
      setSubscriptions(Array.isArray(rows) ? rows : []);
      setUpcoming(Array.isArray(upcomingRows) ? upcomingRows : []);
      setStats(statsData);
    } catch (requestError) {
      if (requestId === sequence.current) setError(getErrorMessage(requestError, "Could not load subscriptions."));
    } finally {
      if (requestId === sequence.current) setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [loadData, refresh, search]);

  useEffect(() => {
    if (location.state?.openCreateSubscription) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, nextBillingDate: dateInTimezone(new Date(), user?.timezone) });
    setError("");
    setDialogOpen(true);
  }

  function openEdit(subscription) {
    setEditing(subscription);
    setForm({
      name: subscription.name,
      amount: subscription.amount,
      billingCycle: subscription.billingCycle,
      nextBillingDate: subscription.nextBillingDate,
      category: subscription.category,
      paymentMethod: subscription.paymentMethod,
      status: subscription.status,
      description: subscription.description ?? "",
    });
    setError("");
    setDialogOpen(true);
  }

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      name: form.name.trim(),
      amount: Number(form.amount),
      description: form.description.trim() || null,
    };
    try {
      if (editing) await subscriptionsApi.update(editing.id, payload);
      else await subscriptionsApi.create(payload);
      setDialogOpen(false);
      setNotice(editing ? "Subscription updated." : "Subscription added.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not save this subscription."));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(subscription, status) {
    if (status === "CANCELLED" && !window.confirm(`Cancel ${subscription.name}?`)) return;
    setBusyId(subscription.id);
    setError("");
    setNotice("");
    try {
      await subscriptionsApi.updateStatus(subscription.id, status);
      setNotice(`${subscription.name} ${status === "ACTIVE" ? "resumed" : status.toLowerCase()}.`);
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not update subscription status."));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteSubscription(subscription) {
    if (!window.confirm(`Delete "${subscription.name}"? This cannot be undone.`)) return;
    setError("");
    try {
      await subscriptionsApi.delete(subscription.id);
      setNotice("Subscription deleted.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not delete this subscription."));
    }
  }

  const currency = user?.currency ?? "INR";

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Subscriptions"
        description="Keep track of recurring services and upcoming renewals."
        actions={<Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Add subscription</Button>}
      />
      {error && (
        <div className="mb-4 flex items-start gap-3">
          <div className="min-w-0 flex-1"><Alert>{error}</Alert></div>
          <Button variant="secondary" className="shrink-0" onClick={() => setRefresh((value) => value + 1)} disabled={loading}>
            Retry
          </Button>
        </div>
      )}
      {notice && <p role="status" className="mb-4 text-sm font-medium text-emerald-700">{notice}</p>}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active subscriptions" value={stats?.activeCount} loading={loading} />
        <StatCard label="Monthly subscription cost" value={stats ? formatMoney(stats.activeMonthlyCost, currency) : null} loading={loading} />
        <StatCard label="Renewing in 7 days" value={stats?.renewalsNext7Days} loading={loading} />
        <StatCard label="Renewing in 30 days" value={stats?.renewalsNext30Days} loading={loading} />
      </div>

      <Card className="mt-4">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-5 w-5 text-brand" aria-hidden="true" />
          <h2 className="font-semibold text-ink">Upcoming renewals · next 30 days</h2>
        </div>
        {loading ? <p className="py-6 text-sm text-muted">Loading renewals…</p>
          : error && upcoming.length === 0 ? <p role="status" className="py-6 text-sm text-muted">Upcoming renewals could not be loaded.</p>
          : upcoming.length === 0 ? <p className="py-6 text-sm text-muted">No active renewals in the next 30 days.</p>
            : <ul className="mt-3 divide-y divide-line">
              {upcoming.map((subscription) => (
                <li key={subscription.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div><p className="font-medium text-ink">{subscription.name}</p><p className="text-xs text-muted">Renews {subscription.nextBillingDate} · {label(subscription.billingCycle)}</p></div>
                  <p className="font-semibold text-ink">{formatMoney(subscription.amount, currency)}</p>
                </li>
              ))}
            </ul>}
      </Card>

      <Card className="mt-4">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <Input label="Search subscriptions" type="search" placeholder="Search by name" value={search} onChange={(event) => setSearch(event.target.value)} />
          <Select label="Status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>
        {loading ? <p className="py-10 text-center text-sm text-muted">Loading subscriptions…</p>
          : error && subscriptions.length === 0 ? <p role="status" className="py-10 text-center text-sm text-muted">Subscriptions could not be loaded.</p>
          : subscriptions.length === 0 ? <EmptyState title="No subscriptions found" description="Add a subscription or adjust your filters." />
            : <div className="grid gap-3 md:grid-cols-2">
              {subscriptions.map((subscription) => (
                <article key={subscription.id} className="rounded-xl border border-line p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-ink">{subscription.name}</h3>
                      <p className="mt-1 text-sm text-muted">{label(subscription.category)} · {label(subscription.billingCycle)}</p>
                    </div>
                    <Badge tone={statusTone(subscription.status)}>{label(subscription.status)}</Badge>
                  </div>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-xl font-bold text-ink">{formatMoney(subscription.amount, currency)}<span className="ml-1 text-xs font-normal text-muted">/ {label(subscription.billingCycle).toLowerCase()}</span></p>
                      <p className="mt-1 text-xs text-muted">{formatMoney(subscription.monthlyEquivalent, currency)} monthly equivalent · next {subscription.nextBillingDate}</p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1">
                      <Button variant="ghost" className="h-9 px-2" aria-label={`Edit ${subscription.name}`} onClick={() => openEdit(subscription)}><Pencil className="h-4 w-4" /></Button>
                      {subscription.status === "ACTIVE" && <Button variant="secondary" className="h-9 px-3" disabled={busyId === subscription.id} onClick={() => changeStatus(subscription, "PAUSED")}>Pause</Button>}
                      {subscription.status === "PAUSED" && <Button variant="secondary" className="h-9 px-3" disabled={busyId === subscription.id} onClick={() => changeStatus(subscription, "ACTIVE")}>Resume</Button>}
                      {subscription.status !== "CANCELLED" && <Button variant="ghost" className="h-9 px-3" disabled={busyId === subscription.id} onClick={() => changeStatus(subscription, "CANCELLED")}>Cancel</Button>}
                      <Button variant="ghost" className="h-9 px-2" aria-label={`Delete ${subscription.name}`} onClick={() => deleteSubscription(subscription)}><Trash2 className="h-4 w-4 text-danger" /></Button>
                    </div>
                  </div>
                  {subscription.description && <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{subscription.description}</p>}
                </article>
              ))}
            </div>}
      </Card>

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialogOpen(false); }}>
          <form role="dialog" aria-modal="true" aria-labelledby="subscription-dialog-title" onSubmit={submit} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-surface p-5 shadow-card sm:p-6">
            <h2 id="subscription-dialog-title" className="text-lg font-semibold text-ink">{editing ? "Edit subscription" : "Add subscription"}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Subscription name" required maxLength={150} value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} />
              <Input label="Amount per billing cycle" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => setForm((value) => ({ ...value, amount: event.target.value }))} />
              <Select label="Billing cycle" value={form.billingCycle} onChange={(event) => setForm((value) => ({ ...value, billingCycle: event.target.value }))}>{CYCLES.map((cycle) => <option key={cycle} value={cycle}>{label(cycle)}</option>)}</Select>
              <Input label="Next billing date" type="date" required value={form.nextBillingDate} onChange={(event) => setForm((value) => ({ ...value, nextBillingDate: event.target.value }))} />
              <Select label="Category" value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}>{CATEGORIES.map((category) => <option key={category} value={category}>{label(category)}</option>)}</Select>
              <Select label="Payment method" value={form.paymentMethod} onChange={(event) => setForm((value) => ({ ...value, paymentMethod: event.target.value }))}>{PAYMENTS.map((method) => <option key={method} value={method}>{label(method)}</option>)}</Select>
              {editing && <Select label="Status" value={form.status} onChange={(event) => setForm((value) => ({ ...value, status: event.target.value }))}>
                <option value="ACTIVE">Active</option><option value="PAUSED">Paused</option><option value="CANCELLED">Cancelled</option>
              </Select>}
              <label className="text-sm font-medium text-ink sm:col-span-2">Description
                <textarea maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30" />
              </label>
            </div>
            {error && <div className="mt-3"><Alert>{error}</Alert></div>}
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add subscription"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
