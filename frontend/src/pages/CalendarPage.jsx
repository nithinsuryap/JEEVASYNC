import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Clock3,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import { calendarApi } from "../api/calendar";
import { useAuth } from "../auth/useAuth";
import Alert from "../components/ui/Alert";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import PageHeader from "../components/ui/PageHeader";
import { addDays, addMonths, dateInTimezone, formatCalendarDate, monthGridStart, startOfWeek } from "../lib/calendar";
import { getErrorMessage } from "../lib/errors";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function eventTone(event) {
  if (event.type === "TASK") return "brand";
  if (event.overdue) return "danger";
  if (event.status === "COMPLETED") return "success";
  return "neutral";
}

function eventStatus(event) {
  if (event.overdue) return "OVERDUE";
  return event.status;
}

export default function CalendarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("MONTH");
  const [anchorDate, setAnchorDate] = useState(() => dateInTimezone(new Date(), user?.timezone));
  const [selectedDate, setSelectedDate] = useState(() => dateInTimezone(new Date(), user?.timezone));
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selectedEvent, setSelectedEvent] = useState(null);

  const range = useMemo(() => {
    const start = mode === "MONTH" ? monthGridStart(anchorDate) : startOfWeek(anchorDate);
    const end = addDays(start, mode === "MONTH" ? 41 : 6);
    return { start, end };
  }, [anchorDate, mode]);

  const requestKey = `${range.start}:${range.end}:${retry}`;
  const [loadedRequestKey, setLoadedRequestKey] = useState("");
  const loading = loadedRequestKey !== requestKey;

  useEffect(() => {
    let active = true;
    calendarApi.events(range.start, range.end)
      .then((data) => {
        if (active) {
          setEvents(Array.isArray(data) ? data : []);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setEvents([]);
          setError(getErrorMessage(requestError, "Could not load calendar events."));
        }
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey);
      });
    return () => { active = false; };
  }, [range.start, range.end, requestKey]);

  const days = useMemo(
    () => Array.from({ length: mode === "MONTH" ? 42 : 7 }, (_, index) => addDays(range.start, index)),
    [mode, range.start]
  );
  const eventsByDate = useMemo(() => {
    const grouped = new Map();
    events.forEach((event) => {
      const current = grouped.get(event.date) ?? [];
      current.push(event);
      grouped.set(event.date, current);
    });
    return grouped;
  }, [events]);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  function move(step) {
    const next = mode === "MONTH" ? addMonths(anchorDate, step) : addDays(anchorDate, step * 7);
    setAnchorDate(next);
    setSelectedDate(next);
  }

  function goToToday() {
    const today = dateInTimezone(new Date(), user?.timezone);
    setAnchorDate(today);
    setSelectedDate(today);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader title="Calendar" description={`Your reminders and task deadlines${user?.timezone ? ` · ${user.timezone}` : ""}.`} />

      {error && (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><Alert>{error}</Alert></div>
          <Button variant="secondary" onClick={() => setRetry((value) => value + 1)}>Retry</Button>
        </div>
      )}

      <Card>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="h-10 w-10 px-0" aria-label="Previous period" onClick={() => move(-1)}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button variant="secondary" className="h-10 w-10 px-0" aria-label="Next period" onClick={() => move(1)}>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <h2 className="ml-1 text-lg font-semibold text-ink">
              {mode === "MONTH"
                ? formatCalendarDate(`${anchorDate.slice(0, 7)}-01`, { month: "long", year: "numeric" })
                : `${formatCalendarDate(range.start, { month: "short", day: "numeric" })} – ${formatCalendarDate(range.end, { month: "short", day: "numeric", year: "numeric" })}`}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" className="h-10 px-3" onClick={goToToday}>Today</Button>
            <div className="flex rounded-xl bg-canvas p-1" role="group" aria-label="Calendar view">
              {["MONTH", "WEEK"].map((item) => (
                <button key={item} type="button" aria-pressed={mode === item}
                  onClick={() => setMode(item)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium ${mode === item ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                  {item === "MONTH" ? "Month" : "Week"}
                </button>
              ))}
            </div>
            <Button variant="secondary" className="h-10 px-3" onClick={() => setRetry((value) => value + 1)} disabled={loading} aria-label="Refresh calendar">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 border-b border-line">
              {WEEKDAYS.map((day) => <div key={day} className="px-2 py-2 text-center text-xs font-semibold uppercase text-muted">{day}</div>)}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day) => {
                const inCurrentMonth = day.slice(0, 7) === anchorDate.slice(0, 7);
                const today = day === dateInTimezone(new Date(), user?.timezone);
                const dayEvents = eventsByDate.get(day) ?? [];
                return (
                  <div key={day} className={`min-h-28 border-b border-r border-line p-2 ${!inCurrentMonth && mode === "MONTH" ? "bg-canvas/60" : ""} ${selectedDate === day ? "bg-brand-soft/40" : ""}`}>
                    <button type="button" onClick={() => setSelectedDate(day)} aria-pressed={selectedDate === day}
                      aria-label={`Select ${formatCalendarDate(day, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}`}
                      className={`flex h-8 w-8 items-center justify-center rounded-full text-sm ${today ? "bg-brand font-semibold text-white" : "text-ink hover:bg-brand-soft"} ${!inCurrentMonth && mode === "MONTH" ? "opacity-50" : ""}`}>
                      {Number(day.slice(-2))}
                    </button>
                    <div className="mt-1 space-y-1">
                      {loading ? (
                        <div className="h-4 animate-pulse rounded bg-canvas" />
                      ) : (
                        <>
                          {dayEvents.slice(0, mode === "MONTH" ? 2 : 4).map((event) => (
                            <button key={`${event.type}-${event.id}`} type="button"
                              onClick={() => setSelectedEvent(event)}
                              title={`${event.type}: ${event.title}`}
                              className={`block w-full truncate rounded-md px-1.5 py-1 text-left text-[11px] font-medium ${
                                event.overdue ? "bg-danger-soft text-danger" : event.type === "TASK" ? "bg-brand-soft text-brand" : "bg-canvas text-ink"
                              }`}>
                              {event.type === "REMINDER" && event.time ? `${event.time.slice(0, 5)} ` : ""}
                              {event.title}
                            </button>
                          ))}
                          {dayEvents.length > (mode === "MONTH" ? 2 : 4) && (
                            <p className="px-1 text-[11px] text-muted">+{dayEvents.length - (mode === "MONTH" ? 2 : 4)} more</p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">{formatCalendarDate(selectedDate, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}</h2>
            <p className="mt-1 text-sm text-muted">Events scheduled for this date.</p>
          </div>
          <Button onClick={() => navigate("/reminders", { state: { createReminderDate: selectedDate } })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add reminder
          </Button>
        </div>
        {loading ? (
          <div role="status" aria-label="Loading selected date" className="mt-4 h-16 animate-pulse rounded-xl bg-canvas" />
        ) : error ? (
          <p role="status" className="mt-4 text-sm text-muted">Calendar events could not be loaded.</p>
        ) : selectedEvents.length === 0 ? (
          <EmptyState icon={CalendarDays} title="Nothing scheduled" description="No reminders or task deadlines on this date." />
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {selectedEvents.map((event) => (
              <li key={`${event.type}-${event.id}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <button type="button" onClick={() => setSelectedEvent(event)} className="min-w-0 flex-1 text-left">
                  <span className="block truncate text-sm font-semibold text-ink">{event.title}</span>
                  <span className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <Clock3 className="h-3 w-3" />{event.time ? event.time.slice(0, 5) : "All day"}
                  </span>
                </button>
                <div className="flex items-center gap-2">
                  {event.overdue && <Badge tone="danger">OVERDUE</Badge>}
                  <Badge tone={eventTone(event)}>{event.type}</Badge>
                  <Badge>{eventStatus(event)}</Badge>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedEvent(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="calendar-event-title" className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-card ring-1 ring-line">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-brand">{selectedEvent.type}</p>
                <h2 id="calendar-event-title" className="mt-1 text-lg font-semibold text-ink">{selectedEvent.title}</h2>
              </div>
              <button type="button" aria-label="Close event details" onClick={() => setSelectedEvent(null)} className="rounded-lg p-2 text-muted hover:bg-canvas"><X className="h-5 w-5" /></button>
            </div>
            {selectedEvent.description && <p className="mt-3 whitespace-pre-wrap text-sm text-muted">{selectedEvent.description}</p>}
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-muted">Date</dt><dd className="text-right font-medium text-ink">{formatCalendarDate(selectedEvent.date, { year: "numeric", month: "short", day: "numeric" })}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Time</dt><dd className="text-right font-medium text-ink">{selectedEvent.time ? selectedEvent.time.slice(0, 5) : "All day"}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Status</dt><dd className="text-right font-medium text-ink">{eventStatus(selectedEvent)}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-muted">Priority</dt><dd className="text-right font-medium text-ink">{selectedEvent.priority}</dd></div>
            </dl>
            <div className="mt-5 flex justify-end"><Button variant="secondary" onClick={() => setSelectedEvent(null)}>Close</Button></div>
          </section>
        </div>
      )}
    </div>
  );
}
