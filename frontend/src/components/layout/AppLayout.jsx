import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { X } from "lucide-react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../auth/useAuth";
import { titleFor } from "../../lib/navigation";
import { useThemePreference } from "../../hooks/useThemePreference";

const COLLAPSE_KEY = "jeevasync_sidebar_collapsed";

function readCollapsed() {
  try { return window.localStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; }
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const saveTheme = useThemePreference();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const toggleCollapse = () => {
    setCollapsed((c) => {
      try { window.localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1"); } catch { /* ignore */ }
      return !c;
    });
  };

  return (
    <div className="min-h-screen bg-bg">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-white">
        Skip to content
      </a>

      {/* Desktop sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-20 hidden border-r border-line transition-[width] duration-200 lg:block ${collapsed ? "w-[72px]" : "w-64"}`}>
        <Sidebar user={user} collapsed={collapsed} onToggleCollapse={toggleCollapse} />
      </aside>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/60" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="animate-fade-up absolute inset-y-0 left-0 w-72 max-w-[85%] border-r border-line shadow-card" aria-label="Navigation drawer">
            <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation menu"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg text-muted hover:bg-brand-soft">
              <X className="h-5 w-5" />
            </button>
            <Sidebar user={user} collapsed={false} onNavigate={() => setDrawerOpen(false)} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? "lg:pl-[72px]" : "lg:pl-64"}`}>
        <Topbar title={titleFor(pathname)} user={user} onOpenMenu={() => setDrawerOpen(true)}
          onLogout={logout} onThemeChange={saveTheme} />
        <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
