import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Moon, Sun } from "lucide-react";
import { usersApi } from "../api/users";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../components/feedback/toast-context";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import PageHeader from "../components/ui/PageHeader";
import PasswordInput from "../components/ui/PasswordInput";
import { useThemePreference } from "../hooks/useThemePreference";
import { getErrorMessage } from "../lib/errors";
import { changePasswordSchema } from "../lib/validation";
import { useTheme } from "../theme/useTheme";

function AppearanceCard() {
  const { theme, setTheme } = useTheme();
  const saveTheme = useThemePreference();
  const choose = (t) => { setTheme(t); saveTheme(t); };

  return (
    <Card>
      <h2 className="text-base font-semibold text-ink">Appearance</h2>
      <p className="mt-1 text-sm text-muted">Choose how JEEVASYNC looks. Saved to your account.</p>
      <div className="mt-4 grid max-w-md grid-cols-2 gap-3" role="radiogroup" aria-label="Theme">
        {[["light", "Light", Sun], ["dark", "Dark", Moon]].map(([value, label, Icon]) => (
          <button key={value} type="button" role="radio" aria-checked={theme === value} onClick={() => choose(value)}
            className={`flex items-center gap-3 rounded-xl border p-3.5 text-sm font-medium transition-colors
              ${theme === value ? "border-brand bg-brand-soft text-brand" : "border-line text-ink hover:bg-brand-soft"}`}>
            <Icon className="h-5 w-5" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
    </Card>
  );
}

function PasswordCard() {
  const toast = useToast();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ currentPassword, newPassword }) => {
    setServerError("");
    try {
      await usersApi.changePassword({ currentPassword, newPassword });
      reset();
      toast.success("Password changed.");
    } catch (e) {
      setServerError(getErrorMessage(e, "Could not change your password."));
    }
  };

  return (
    <Card>
      <h2 className="text-base font-semibold text-ink">Change password</h2>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 max-w-md space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <PasswordInput label="Current password" autoComplete="current-password" error={errors.currentPassword?.message} {...register("currentPassword")} />
        <PasswordInput label="New password" autoComplete="new-password" error={errors.newPassword?.message} {...register("newPassword")} />
        <PasswordInput label="Confirm new password" autoComplete="new-password" error={errors.confirmPassword?.message} {...register("confirmPassword")} />
        <Button type="submit" loading={isSubmitting}>Update password</Button>
      </form>
    </Card>
  );
}

function DangerCard() {
  const { logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const close = () => { setOpen(false); setPassword(""); setError(""); };

  const confirm = async () => {
    if (!password) { setError("Enter your password to confirm."); return; }
    setBusy(true);
    setError("");
    try {
      await usersApi.deleteAccount(password);
      logout();
    } catch (e) {
      setError(getErrorMessage(e, "Could not delete your account."));
      setBusy(false);
    }
  };

  return (
    <Card className="ring-danger/40">
      <h2 className="text-base font-semibold text-danger">Danger zone</h2>
      <p className="mt-1 text-sm text-muted">Permanently delete your account and all its data. This cannot be undone.</p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>Delete account</Button>
      <ConfirmDialog open={open} danger loading={busy} title="Delete your account?"
        description="Everything linked to your account will be removed permanently." confirmLabel="Delete forever"
        onConfirm={confirm} onCancel={close}>
        {error && <div className="mb-3"><Alert>{error}</Alert></div>}
        <PasswordInput label="Confirm with your password" autoComplete="current-password" value={password}
          onChange={(e) => setPassword(e.target.value)} />
      </ConfirmDialog>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="animate-fade-up">
      <PageHeader title="Settings" description="Appearance, security and account." />
      <div className="max-w-2xl space-y-6">
        <AppearanceCard />
        <PasswordCard />
        <DangerCard />
      </div>
    </div>
  );
}
