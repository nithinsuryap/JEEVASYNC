
import {
  Bell,
  CalendarDays,
  CalendarRange,
  FileText,
  Inbox,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  RefreshCw,
  Settings,
  Sparkles,
  Wallet,
} from "lucide-react";

export const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/documents", label: "My Documents", icon: FileText },
  { to: "/tasks", label: "Tasks", icon: ListChecks },
  { to: "/reminders", label: "Reminders", icon: Bell },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/subscriptions", label: "Subscriptions", icon: RefreshCw },
  { to: "/expenses", label: "Expenses", icon: Wallet },
  { to: "/timeline", label: "Life Timeline", icon: CalendarRange, planned: true },
  { to: "/assistant", label: "Intelligence Assistant", icon: Sparkles },
  { to: "/notifications", label: "Notifications", icon: Inbox },
  { to: "/support", label: "Help & Support", icon: LifeBuoy },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function titleFor(pathname) {
  if (pathname.startsWith("/profile")) return "Profile";
  return NAV_ITEMS.find((item) => pathname.startsWith(item.to))?.label ?? "JEEVASYNC";
}
