import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Phone, User } from "lucide-react";
import { usersApi } from "../api/users";
import { useAuth } from "../auth/useAuth";
import { useToast } from "../components/feedback/toast-context";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import Input from "../components/ui/Input";
import PageHeader from "../components/ui/PageHeader";
import Select from "../components/ui/Select";
import { getErrorMessage } from "../lib/errors";
import { CURRENCIES, timezoneOptions } from "../lib/format";
import { profileSchema } from "../lib/validation";

const ZONES = timezoneOptions();

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const [serverError, setServerError] = useState("");

  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user.fullName,
      phone: user.phone ?? "",
      timezone: user.timezone,
      currency: user.currency,
    },
  });

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const saved = await usersApi.updateMe({ ...values, theme: user.theme });
      updateUser(saved);
      reset({ fullName: saved.fullName, phone: saved.phone ?? "", timezone: saved.timezone, currency: saved.currency });
      toast.success("Profile updated.");
    } catch (e) {
      setServerError(getErrorMessage(e, "Could not save your profile."));
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title="Profile" description="Your personal details and regional preferences." />
      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
          {serverError && <Alert>{serverError}</Alert>}
          <Input label="Full name" icon={User} autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
          <Input label="Email" icon={Mail} value={user.email} readOnly hint="Email cannot be changed yet." />
          <Input label="Phone (optional)" icon={Phone} type="tel" autoComplete="tel" error={errors.phone?.message} {...register("phone")} />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select label="Timezone" error={errors.timezone?.message} {...register("timezone")}>
              {!ZONES.includes(user.timezone) && <option value={user.timezone}>{user.timezone}</option>}
              {ZONES.map((z) => <option key={z} value={z}>{z}</option>)}
            </Select>
            <Select label="Currency" error={errors.currency?.message} {...register("currency")}>
              {CURRENCIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <Button type="submit" loading={isSubmitting} disabled={!isDirty}>Save changes</Button>
        </form>
      </Card>
    </div>
  );
}
