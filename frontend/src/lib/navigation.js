import {
  Bell, CalendarRange, FileText, Inbox, LayoutDashboard, ListChecks, RefreshCw, Settings, Sparkles, Wallet,
} from "lucide-react";

// `phase` = the roadmap phase that builds the page. No phase = built already.
export const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/documents", label: "My Documents", icon: FileText, phase: 4 },
  { to: "/tasks", label: "Tasks", icon: ListChecks, phase: 6 },
  { to: "/reminders", label: "Reminders", icon: Bell, phase: 6 },
  { to: "/subscriptions", label: "Subscriptions", icon: RefreshCw, phase: 7 },
  { to: "/expenses", label: "Expenses", icon: Wallet, phase: 7 },
  { to: "/timeline", label: "Life Timeline", icon: CalendarRange, phase: 8 },
  { to: "/assistant", label: "Intelligence Assistant", icon: Sparkles, phase: 8 },
  { to: "/notifications", label: "Notifications", icon: Inbox, phase: 6 },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function titleFor(pathname) {
  if (pathname.startsWith("/profile")) return "Profile";
  return NAV_ITEMS.find((i) => pathname.startsWith(i.to))?.label ?? "JEEVASYNC";
}
