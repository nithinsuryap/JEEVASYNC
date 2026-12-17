import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import AuthLayout from "../components/layout/AuthLayout";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import PasswordInput from "../components/ui/PasswordInput";
import { authApi } from "../api/auth";
import { getErrorMessage } from "../lib/errors";
import { resetPasswordSchema } from "../lib/validation";

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const [serverError, setServerError] = useState("");
  const [completed, setCompleted] = useState(false);
  const navigate = useNavigate();
  const token = searchParams.get("token") || "";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const onSubmit = async ({ newPassword }) => {
    setServerError("");
    if (!token) {
      setServerError("This reset link is invalid or has expired. Request a new link.");
      return;
    }
    try {
      await authApi.resetPassword({ token, newPassword });
      setCompleted(true);
    } catch (error) {
      setServerError(getErrorMessage(error, "Could not reset your password. Request a new link."));
    }
  };

  const returnToLogin = () => navigate("/login", { replace: true, state: { passwordReset: true } });

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Use at least 8 characters, including a letter and a number."
      footer={
        <>
          Need another link?{" "}
          <Link to="/forgot-password" className="font-semibold text-brand hover:underline">
            Request a reset
          </Link>
        </>
      }
    >
      {completed ? (
        <div className="space-y-5">
          <Alert type="success">Your password has been reset. You can now sign in.</Alert>
          <Button onClick={returnToLogin} className="w-full">Continue to sign in</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {serverError && <Alert>{serverError}</Alert>}
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
          <PasswordInput
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Re-enter your new password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />
          <Button type="submit" loading={isSubmitting} className="w-full">
            {isSubmitting ? "Resetting..." : "Reset password"}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
