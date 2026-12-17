import { NavLink } from "react-router-dom";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import Logo, { LogoMark } from "../ui/Logo";
import Badge from "../ui/Badge";
import { NAV_ITEMS } from "../../lib/navigation";
import { initials } from "../../lib/format";

export default function Sidebar({ user, collapsed, onToggleCollapse, onNavigate }) {
  return (
    <div className="flex h-full flex-col bg-surface">
      <div className={`flex h-16 items-center border-b border-line ${collapsed ? "justify-center" : "px-5"}`}>
        {collapsed ? <LogoMark className="h-9 w-9" /> : <Logo />}
      </div>

      <nav aria-label="Main" className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV_ITEMS.map(({ to, label, icon: Icon, planned }) => (
          <NavLink key={to} to={to} onClick={onNavigate} title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors
              ${collapsed ? "justify-center" : ""}
              ${isActive ? "bg-brand-soft text-brand" : "text-muted hover:bg-brand-soft hover:text-ink"}`
            }>
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {collapsed ? <span className="sr-only">{label}</span> : (
              <>
                <span className="flex-1 truncate">{label}</span>
                {planned && <Badge>Soon</Badge>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-line p-3">
        <NavLink to="/profile" onClick={onNavigate} title={collapsed ? "Profile" : undefined}
          className={`flex items-center gap-3 rounded-xl p-2 hover:bg-brand-soft ${collapsed ? "justify-center" : ""}`}>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
            {initials(user?.fullName)}
          </span>
          {!collapsed && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{user?.fullName}</span>
              <span className="block truncate text-xs text-muted">{user?.email}</span>
            </span>
          )}
        </NavLink>
        {onToggleCollapse && (
          <button type="button" onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-medium text-muted hover:bg-brand-soft hover:text-ink lg:flex">
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Collapse</>}
          </button>
        )}
      </div>
    </div>
  );
}
