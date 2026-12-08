import { useNavigate } from "react-router-dom";
import { Bell, LogOut, Menu, Moon, Search, Settings, Sun, User } from "lucide-react";
import Dropdown, { MenuItem } from "../ui/Dropdown";
import { initials } from "../../lib/format";
import { useTheme } from "../../theme/useTheme";

export default function Topbar({ title, user, onOpenMenu, onLogout, onThemeChange }) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const iconBtn = "flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-brand-soft hover:text-ink";

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onOpenMenu} aria-label="Open navigation menu" className={`${iconBtn} lg:hidden`}>
        <Menu className="h-5 w-5" />
      </button>

      <h2 className="text-base font-semibold text-ink">{title}</h2>

      <div className="relative ml-auto hidden max-w-sm flex-1 md:block">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
        <input type="search" disabled aria-label="Search (coming soon)" placeholder="Search — coming soon"
          className="h-10 w-full cursor-not-allowed rounded-xl border border-line bg-bg pl-10 pr-3 text-sm placeholder:text-muted/70" />
      </div>

      <div className="ml-auto flex items-center gap-1 md:ml-0">
        <button type="button" className={iconBtn} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => { toggleTheme(); onThemeChange?.(theme === "dark" ? "light" : "dark"); }}>
          {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
        </button>
        <button type="button" className={iconBtn} aria-label="Notifications" onClick={() => navigate("/notifications")}>
          <Bell className="h-5 w-5" />
        </button>

        <Dropdown label="Account menu"
          trigger={({ open, toggle }) => (
            <button type="button" onClick={toggle} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
              className="ml-1 flex h-10 w-10 items-center justify-center rounded-full bg-brand text-xs font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              {initials(user?.fullName)}
            </button>
          )}>
          {(close) => (
            <>
              <div className="border-b border-line px-3 pb-2 pt-1">
                <p className="truncate text-sm font-semibold text-ink">{user?.fullName}</p>
                <p className="truncate text-xs text-muted">{user?.email}</p>
              </div>
              <div className="pt-1.5">
                <MenuItem icon={User} onClick={() => { close(); navigate("/profile"); }}>Profile</MenuItem>
                <MenuItem icon={Settings} onClick={() => { close(); navigate("/settings"); }}>Settings</MenuItem>
                <MenuItem icon={LogOut} danger onClick={() => { close(); onLogout(); }}>Sign out</MenuItem>
              </div>
            </>
          )}
        </Dropdown>
      </div>
    </header>
  );
}
