import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { budgetsApi } from "../api/budgets";
import { expensesApi } from "../api/expenses";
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
const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6", "#f97316", "#64748b"];
const EMPTY_FORM = {
  title: "",
  description: "",
  amount: "",
  category: "FOOD",
  expenseDate: "",
  paymentMethod: "UPI",
};

function currentMonth(timezone) {
  return dateInTimezone(new Date(), timezone).slice(0, 7);
}

function categoryLabel(value) {
  return value?.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()) ?? "";
}

export default function ExpensesPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => currentMonth(user?.timezone));
  const [expenses, setExpenses] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [budget, setBudget] = useState(null);
  const [filters, setFilters] = useState({ search: "", category: "", startDate: "", endDate: "" });
  const [form, setForm] = useState(() => location.state?.openCreateExpense
    ? { ...EMPTY_FORM, expenseDate: dateInTimezone(new Date(), user?.timezone) }
    : EMPTY_FORM);
  const [budgetAmount, setBudgetAmount] = useState("");
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(() => Boolean(location.state?.openCreateExpense));
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refresh, setRefresh] = useState(0);
  const sequence = useRef(0);

  const loadData = useCallback(async () => {
    const requestId = ++sequence.current;
    setLoading(true);
    setError("");
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
      if (!filters.startDate && !filters.endDate) {
        const [year, selectedMonth] = month.split("-").map(Number);
        const lastDay = new Date(year, selectedMonth, 0).getDate();
        params.startDate = `${month}-01`;
        params.endDate = `${month}-${String(lastDay).padStart(2, "0")}`;
      }
      const [expenseRows, analyticsData, budgetData] = await Promise.all([
        expensesApi.list(params),
        expensesApi.analytics({ month }),
        budgetsApi.current({ month }),
      ]);
      if (requestId !== sequence.current) return;
      setExpenses(Array.isArray(expenseRows) ? expenseRows : []);
      setAnalytics(analyticsData);
      setBudget(budgetData);
      setBudgetAmount(budgetData?.amount ?? "");
    } catch (requestError) {
      if (requestId === sequence.current) setError(getErrorMessage(requestError, "Could not load expenses."));
    } finally {
      if (requestId === sequence.current) setLoading(false);
    }
  }, [filters, month]);

  useEffect(() => {
    const timer = window.setTimeout(loadData, filters.search ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [filters.search, loadData, refresh]);

  useEffect(() => {
    if (location.state?.openCreateExpense) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, expenseDate: dateInTimezone(new Date(), user?.timezone) });
    setError("");
    setDialogOpen(true);
  }

  function openEdit(expense) {
    setEditing(expense);
    setForm({
      title: expense.title,
      description: expense.description ?? "",
      amount: expense.amount,
      category: expense.category,
      expenseDate: expense.expenseDate,
      paymentMethod: expense.paymentMethod,
    });
    setError("");
    setDialogOpen(true);
  }

  async function submitExpense(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim() || null,
      amount: Number(form.amount),
    };
    try {
      if (editing) await expensesApi.update(editing.id, payload);
      else await expensesApi.create(payload);
      setDialogOpen(false);
      setNotice(editing ? "Expense updated." : "Expense added.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not save this expense."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteExpense(expense) {
    if (!window.confirm(`Delete "${expense.title}"? This cannot be undone.`)) return;
    setError("");
    try {
      await expensesApi.delete(expense.id);
      setNotice("Expense deleted.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not delete this expense."));
    }
  }

  async function saveBudget(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const [year, selectedMonth] = month.split("-").map(Number);
    const payload = { year, month: selectedMonth, amount: Number(budgetAmount) };
    try {
      if (budget?.id) await budgetsApi.update(budget.id, payload);
      else await budgetsApi.create(payload);
      setNotice("Monthly budget saved.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not save the monthly budget."));
    } finally {
      setSaving(false);
    }
  }

  async function deleteBudget() {
    if (!budget?.id || !window.confirm(`Remove the budget for ${month}?`)) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await budgetsApi.delete(budget.id);
      setBudget(null);
      setBudgetAmount("");
      setNotice("Monthly budget removed.");
      setRefresh((value) => value + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not remove the monthly budget."));
    } finally {
      setSaving(false);
    }
  }

  const currency = user?.currency ?? "INR";
  const usage = Number(budget?.usagePercentage ?? 0);
  const budgetTone = budget?.warning === "EXCEEDED" ? "danger" : budget?.warning === "NEAR_LIMIT" ? "warning" : "success";

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Expenses"
        description="Track spending, monthly budgets, and trends."
        actions={<Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Add expense</Button>}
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

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Input label="Month" type="month" value={month}
          onChange={(event) => setMonth(event.target.value || currentMonth(user?.timezone))} />
        <Input label="Search expenses" type="search" value={filters.search} placeholder="Title or description"
          onChange={(event) => setFilters((value) => ({ ...value, search: event.target.value }))} />
        <Select label="Category" value={filters.category} onChange={(event) => setFilters((value) => ({ ...value, category: event.target.value }))}>
          <option value="">All categories</option>
          {CATEGORIES.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}
        </Select>
        <Input label="From" type="date" value={filters.startDate} onChange={(event) => setFilters((value) => ({ ...value, startDate: event.target.value }))} />
        <Input label="To" type="date" value={filters.endDate} onChange={(event) => setFilters((value) => ({ ...value, endDate: event.target.value }))} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Spent this month" value={analytics ? formatMoney(analytics.totalSpent, currency) : null} loading={loading} />
        <StatCard label="Monthly budget" value={budget?.amount == null ? "Not set" : formatMoney(budget.amount, currency)} loading={loading} />
        <StatCard label="Budget remaining" value={budget?.remaining == null ? "—" : formatMoney(budget.remaining, currency)} loading={loading} />
        <StatCard label="Expenses this month" value={analytics?.expenseCount} loading={loading} />
      </div>

      <Card className="mt-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold text-ink">Monthly budget</h2>
            <p className="mt-1 text-sm text-muted">
              {budget?.amount == null ? "Set a budget to track monthly spending." : `${formatMoney(budget.spent, currency)} spent of ${formatMoney(budget.amount, currency)}`}
            </p>
            {budget?.amount != null && (
              <>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line" role="progressbar"
                  aria-label="Monthly budget used" aria-valuenow={Math.min(usage, 100)} aria-valuemin={0} aria-valuemax={100}>
                  <div className={`h-full rounded-full ${budgetTone === "danger" ? "bg-danger" : budgetTone === "warning" ? "bg-amber-500" : "bg-brand"}`}
                    style={{ width: `${Math.min(usage, 100)}%` }} />
                </div>
                <p className={`mt-1 text-xs ${budgetTone === "danger" ? "text-danger" : "text-muted"}`}>
                  {budget.warning === "EXCEEDED" ? "Budget exceeded" : budget.warning === "NEAR_LIMIT" ? "80% or more of budget used" : `${usage.toFixed(2)}% used`}
                </p>
              </>
            )}
          </div>
          <form onSubmit={saveBudget} className="flex flex-wrap items-end gap-2">
            <Input label="Budget amount" type="number" min="0.01" step="0.01" required value={budgetAmount}
              onChange={(event) => setBudgetAmount(event.target.value)} />
            <Button type="submit" variant="secondary" disabled={saving || !budgetAmount}>{budget?.id ? "Update budget" : "Set budget"}</Button>
            {budget?.id && <Button type="button" variant="ghost" disabled={saving} onClick={deleteBudget}>Remove budget</Button>}
          </form>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-ink">Spending by category</h2>
          {analytics?.categories?.length ? (
            <div className="mt-3 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={analytics.categories} dataKey="amount" nameKey="category" outerRadius={90} label={({ category }) => categoryLabel(category)}>
                    {analytics.categories.map((entry, index) => <Cell key={entry.category} fill={COLORS[index % COLORS.length]} />)}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(value, currency)} />
                  <Legend formatter={categoryLabel} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-12 text-center text-sm text-muted">{loading ? "Loading chart…" : error ? "Category spending could not be loaded." : "No spending to chart for this month."}</p>}
        </Card>
        <Card>
          <h2 className="font-semibold text-ink">Monthly spending trend</h2>
          {analytics?.spendingTrend?.length ? (
            <div className="mt-3 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.spendingTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatMoney(value, currency)} />
                  <Bar dataKey="totalSpent" name="Spent" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-12 text-center text-sm text-muted">{loading ? "Loading chart…" : error ? "Spending trend could not be loaded." : "No spending trend available."}</p>}
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-ink">Expense history</h2>
            <p className="mt-1 text-sm text-muted">Search by title or description, or narrow by date and category.</p>
          </div>
          <Search className="h-5 w-5 text-muted" aria-hidden="true" />
        </div>
        {loading ? <p className="py-10 text-center text-sm text-muted">Loading expenses…</p>
          : error && expenses.length === 0 ? <p role="status" className="py-10 text-center text-sm text-muted">Expense history could not be loaded.</p>
          : expenses.length === 0 ? <EmptyState title="No expenses found" description="Add an expense or adjust your filters." />
            : <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-line text-xs uppercase text-muted">
                  <tr><th className="py-3 pr-4">Expense</th><th className="py-3 pr-4">Category</th><th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Payment</th><th className="py-3 pr-4 text-right">Amount</th><th className="py-3 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {expenses.map((expense) => (
                    <tr key={expense.id}>
                      <td className="py-3 pr-4"><p className="font-medium text-ink">{expense.title}</p>{expense.description && <p className="mt-0.5 max-w-xs truncate text-xs text-muted">{expense.description}</p>}</td>
                      <td className="py-3 pr-4"><Badge>{categoryLabel(expense.category)}</Badge></td>
                      <td className="py-3 pr-4">{expense.expenseDate}</td>
                      <td className="py-3 pr-4">{categoryLabel(expense.paymentMethod)}</td>
                      <td className="py-3 pr-4 text-right font-medium">{formatMoney(expense.amount, currency)}</td>
                      <td className="py-3 text-right">
                        <div className="inline-flex gap-2">
                          <Button variant="ghost" className="h-9 px-2" aria-label={`Edit ${expense.title}`} onClick={() => openEdit(expense)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" className="h-9 px-2" aria-label={`Delete ${expense.title}`} onClick={() => deleteExpense(expense)}><Trash2 className="h-4 w-4 text-danger" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>}
      </Card>

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialogOpen(false); }}>
          <form role="dialog" aria-modal="true" aria-labelledby="expense-dialog-title" onSubmit={submitExpense} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-surface p-5 shadow-card sm:p-6">
            <h2 id="expense-dialog-title" className="text-lg font-semibold text-ink">{editing ? "Edit expense" : "Add expense"}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input label="Title" required maxLength={150} value={form.title} onChange={(event) => setForm((value) => ({ ...value, title: event.target.value }))} />
              <Input label="Amount" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(event) => setForm((value) => ({ ...value, amount: event.target.value }))} />
              <Select label="Category" value={form.category} onChange={(event) => setForm((value) => ({ ...value, category: event.target.value }))}>{CATEGORIES.map((category) => <option key={category} value={category}>{categoryLabel(category)}</option>)}</Select>
              <Select label="Payment method" value={form.paymentMethod} onChange={(event) => setForm((value) => ({ ...value, paymentMethod: event.target.value }))}>{PAYMENTS.map((method) => <option key={method} value={method}>{categoryLabel(method)}</option>)}</Select>
              <Input label="Expense date" type="date" required value={form.expenseDate} onChange={(event) => setForm((value) => ({ ...value, expenseDate: event.target.value }))} />
              <label className="text-sm font-medium text-ink sm:col-span-2">Description
                <textarea maxLength={5000} rows={3} value={form.description} onChange={(event) => setForm((value) => ({ ...value, description: event.target.value }))} className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-brand/30" />
              </label>
            </div>
            {error && <div className="mt-3"><Alert>{error}</Alert></div>}
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={saving} onClick={() => setDialogOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Add expense"}</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
