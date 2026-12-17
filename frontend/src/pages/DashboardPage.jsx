
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  CalendarRange,
  FileText,
  ListChecks,
  RefreshCw,
  Sparkles,
  Upload,
  Wallet,
} from "lucide-react";

import { dashboardApi } from "../api/dashboard";
import { useAuth } from "../auth/useAuth";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import StatCard from "../components/ui/StatCard";
import { getErrorMessage } from "../lib/errors";
import { formatMoney, formatToday, greetingFor } from "../lib/format";
import { dateInTimezone } from "../lib/calendar";

const QUICK_ACTIONS = [
  { label: "Upload document", icon: Upload },
  { label: "Add task", icon: ListChecks },
  { label: "Add reminder", icon: Bell },
  { label: "View calendar", icon: CalendarRange },
  { label: "Add expense", icon: Wallet },
  { label: "Track subscription", icon: RefreshCw },
  { label: "Ask assistant", icon: Sparkles },
];

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    dashboardApi
      .summary()
      .then((data) => {
        if (active) {
          setSummary(data);
          setError("");
        }
      })
      .catch((e) => {
        if (active) {
          setError(
            getErrorMessage(e, "Could not load your dashboard.")
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  const handleRetry = () => {
    setLoading(true);
    setError("");
    setRetryCount((count) => count + 1);
  };

  const firstName = (user?.fullName ?? "").split(" ")[0];

  return (
    <div className="animate-fade-up">
      <PageHeader
        title={`${greetingFor()}, ${firstName}`}
        description={formatToday()}
      />

      {error && (
        <div className="mb-6 space-y-3">
          <Alert>{error}</Alert>
          <Button variant="secondary" onClick={handleRetry}>
            Retry
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total documents"
          icon={FileText}
          value={summary?.totalDocuments}
          loading={loading}
        />

        <StatCard
          label="Pending tasks"
          icon={ListChecks}
          value={summary?.pendingTasks}
          loading={loading}
        />

        <StatCard
          label="Upcoming reminders"
          icon={Bell}
          value={summary?.upcomingReminders}
          loading={loading}
        />

        <StatCard
          label="This month's expenses"
          icon={Wallet}
          loading={loading}
          value={
            summary?.monthlyExpenses == null
              ? null
              : formatMoney(
                  summary.monthlyExpenses,
                  summary.currency
                )
          }
        />
      </div>

      <div className="mt-6">
        <Card>
          <h2 className="text-base font-semibold text-ink">
            Quick actions
          </h2>

          <p className="mt-1 text-sm text-muted">Open a module or start a new item.</p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {QUICK_ACTIONS.map(({ label, icon: Icon }) => {
              const openAction = () => {
                if (label === "Upload document") navigate("/documents");
                if (label === "Add task") navigate("/tasks", { state: { openCreateTask: true } });
                if (label === "Add reminder") navigate("/reminders", {
                  state: { createReminderDate: dateInTimezone(new Date(), user?.timezone) },
                });
                if (label === "View calendar") navigate("/calendar");
                if (label === "Add expense") navigate("/expenses", { state: { openCreateExpense: true } });
                if (label === "Track subscription") navigate("/subscriptions", { state: { openCreateSubscription: true } });
                if (label === "Ask assistant") navigate("/assistant");
              };
              return (
              <button
                key={label}
                type="button"
                onClick={openAction}
                aria-label={label}
                className="flex min-h-24 flex-col items-start justify-between gap-3 rounded-xl border border-line p-3.5 text-left transition-colors hover:border-brand hover:bg-brand-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Icon
                  className="h-5 w-5 text-brand"
                  aria-hidden="true"
                />

                <span className="text-sm font-medium text-ink">
                  {label}
                </span>
              </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="font-semibold text-ink">Monthly budget</h2>
          {summary?.currentBudget?.amount == null ? (
            <p className="mt-3 text-sm text-muted">No budget set for this month yet.</p>
          ) : (
            <>
              <p className="mt-3 text-xl font-bold text-ink">
                {formatMoney(summary.currentBudget.remaining, summary.currency)} remaining
              </p>
              <p className="mt-1 text-sm text-muted">
                {formatMoney(summary.currentBudget.spent, summary.currency)} of{" "}
                {formatMoney(summary.currentBudget.amount, summary.currency)} spent
              </p>
              {summary.currentBudget.warning !== "NONE" && (
                <Badge tone={summary.currentBudget.warning === "EXCEEDED" ? "danger" : "warning"}>
                  {summary.currentBudget.warning === "EXCEEDED" ? "Budget exceeded" : "Near budget limit"}
                </Badge>
              )}
            </>
          )}
          <Button className="mt-4" variant="secondary" onClick={() => navigate("/expenses")}>Manage expenses</Button>
        </Card>

        <Card>
          <h2 className="font-semibold text-ink">Subscription renewals</h2>
          <p className="mt-2 text-sm text-muted">
            {summary?.subscriptionStats
              ? `${formatMoney(summary.subscriptionStats.activeMonthlyCost, summary.currency)} monthly · ${summary.subscriptionStats.activeCount} active`
              : "Loading subscription summary"}
          </p>
          {summary?.upcomingSubscriptions?.length ? (
            <ul className="mt-3 divide-y divide-line">
              {summary.upcomingSubscriptions.slice(0, 3).map((subscription) => (
                <li key={subscription.id} className="flex justify-between gap-2 py-2 text-sm">
                  <span className="truncate text-ink">{subscription.name}</span>
                  <span className="shrink-0 text-muted">{subscription.nextBillingDate}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-muted">No upcoming renewals in the next 30 days.</p>}
          <Button className="mt-4" variant="secondary" onClick={() => navigate("/subscriptions")}>Manage subscriptions</Button>
        </Card>

        <Card>
          <h2 className="font-semibold text-ink">Spending trend</h2>
          {summary?.spendingTrend?.length ? (
            <div className="mt-3 h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.spendingTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatMoney(value, summary.currency)} />
                  <Bar dataKey="totalSpent" name="Spent" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-12 text-center text-sm text-muted">No spending trend available.</p>}
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="font-semibold text-ink">Recent expenses</h2>
        {summary?.recentExpenses?.length ? (
          <ul className="mt-3 divide-y divide-line">
            {summary.recentExpenses.map((expense) => (
              <li key={expense.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                <span className="font-medium text-ink">{expense.title}</span>
                <span className="text-muted">{expense.expenseDate}</span>
                <span className="font-semibold text-ink">{formatMoney(expense.amount, summary.currency)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="py-6 text-sm text-muted">No expenses recorded this month.</p>}
      </Card>
    </div>
  );
}
