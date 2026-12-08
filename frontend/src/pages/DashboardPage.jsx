import { LogOut, ShieldCheck } from "lucide-react";
import Button from "../components/ui/Button";
import Logo from "../components/ui/Logo";
import { useAuth } from "../auth/useAuth";

// Temporary signed-in page. The real dashboard and app layout are built in Phase 3.
export default function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Logo />
          <Button variant="secondary" onClick={logout} className="h-10">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10">
        <div className="animate-fade-up rounded-2xl bg-surface p-8 shadow-card ring-1 ring-line">
          <h1 className="text-2xl font-bold tracking-tight">Welcome, {user.fullName}</h1>
          <p className="mt-1 text-sm text-muted">{user.email}</p>

          <div className="mt-6 flex items-start gap-3 rounded-xl bg-success-soft p-4 text-sm text-success">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>
              You are signed in with a real account stored in your MySQL database. The full dashboard
              (tasks, documents, reminders, expenses) arrives in the next phases.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
