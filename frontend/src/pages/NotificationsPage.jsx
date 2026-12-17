import { useEffect, useState } from "react";
import { Bell, Check, Inbox, RefreshCw } from "lucide-react";

import { notificationsApi } from "../api/notifications";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import { getErrorMessage } from "../lib/errors";

function displayDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loadedRetry, setLoadedRetry] = useState(-1);
  const loading = loadedRetry !== retry;

  useEffect(() => {
    let active = true;
    Promise.all([notificationsApi.list(), notificationsApi.unreadCount()])
      .then(([data, count]) => {
        if (active) {
          setNotifications(Array.isArray(data) ? data : []);
          setUnreadCount(count);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError, "Could not load your notifications."));
      })
      .finally(() => {
        if (active) setLoadedRetry(retry);
      });
    return () => { active = false; };
  }, [retry]);

  async function markRead(notification) {
    setBusy(true);
    setError("");
    try {
      const updated = await notificationsApi.markRead(notification.id);
      setNotifications((current) => current.map((item) => item.id === updated.id ? updated : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not mark this notification as read."));
    } finally {
      setBusy(false);
    }
  }

  async function markAllRead() {
    setBusy(true);
    setError("");
    try {
      await notificationsApi.markAllRead();
      const readAt = new Date().toISOString();
      setNotifications((current) => current.map((item) => item.readAt ? item : { ...item, readAt }));
      setUnreadCount(0);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "Could not mark notifications as read."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader title="Notifications" description={`${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}.`}
        actions={
          <div className="flex gap-2">
            <Button variant="secondary" className="px-3" onClick={() => setRetry((value) => value + 1)} disabled={loading} aria-label="Refresh notifications">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
            <Button variant="secondary" onClick={markAllRead} disabled={busy || unreadCount === 0}>
              <Check className="h-4 w-4" />Mark all read
            </Button>
          </div>
        } />

      {error && (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><Alert>{error}</Alert></div>
          <Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>Retry</Button>
        </div>
      )}
      <Card>
        {loading ? (
          <div role="status" aria-label="Loading notifications" className="space-y-3">
            {[1, 2, 3].map((item) => <div key={item} className="h-16 animate-pulse rounded-xl bg-canvas" />)}
          </div>
        ) : error && notifications.length === 0 ? (
          <p role="status" className="py-6 text-center text-sm text-muted">Notifications could not be loaded.</p>
        ) : notifications.length === 0 ? (
          <EmptyState icon={Inbox} title="You're all caught up" description="Due reminder notifications will appear here." />
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((notification) => (
              <li key={notification.id} className={`flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between ${notification.readAt ? "" : "bg-brand-soft/20"}`}>
                <div className="flex min-w-0 gap-3">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Bell className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-semibold text-ink">{notification.title}</h2>
                      {!notification.readAt && <Badge tone="brand">NEW</Badge>}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{notification.message}</p>
                    <p className="mt-2 text-xs text-muted">{displayDate(notification.createdAt)}</p>
                  </div>
                </div>
                {!notification.readAt && (
                  <Button variant="secondary" className="shrink-0 self-start px-3" onClick={() => markRead(notification)} disabled={busy}>
                    <Check className="h-4 w-4" />Mark read
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
