
import { useEffect, useState } from "react";
import {
  Bell,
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

const BUILD_PROGRESS = [
  { label: "Secure sign-in and accounts", done: true },
  { label: "App layout, dashboard, profile and settings", done: true },
  { label: "Document Vault", done: false },
  { label: "Tasks and reminders", done: false },
  { label: "Subscriptions and expenses", done: false },
  { label: "Timeline and intelligence", done: false },
];

const QUICK_ACTIONS = [
  { label: "Upload document", icon: Upload },
  { label: "Add task", icon: ListChecks },
  { label: "Add reminder", icon: Bell },
  { label: "Add expense", icon: Wallet },
  { label: "Track subscription", icon: RefreshCw },
  { label: "Ask assistant", icon: Sparkles },
];

export default function DashboardPage() {
  const { user } = useAuth();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  // Load dashboard data and reload when the user selects Retry.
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

      {/* Dashboard statistics */}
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

      {/* Quick actions and build progress */}
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="text-base font-semibold text-ink">
            Quick actions
          </h2>

          <p className="mt-1 text-sm text-muted">
            These unlock as each module is built.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {QUICK_ACTIONS.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                disabled
                aria-label={`${label} (coming soon)`}
                className="flex cursor-not-allowed flex-col items-start gap-2 rounded-xl border border-line p-3.5 text-left opacity-70"
              >
                <Icon
                  className="h-5 w-5 text-brand"
                  aria-hidden="true"
                />

                <span className="text-sm font-medium text-ink">
                  {label}
                </span>

                <Badge>Soon</Badge>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-base font-semibold text-ink">
            Build progress
          </h2>

          <ul className="mt-4 space-y-3">
            {BUILD_PROGRESS.map((item) => (
              <li
                key={item.label}
                className="flex items-start justify-between gap-3 text-sm"
              >
                <span
                  className={item.done ? "text-ink" : "text-muted"}
                >
                  {item.label}
                </span>

                <Badge tone={item.done ? "success" : "neutral"}>
                  {item.done ? "Done" : "Planned"}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
