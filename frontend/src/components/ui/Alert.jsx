import { AlertCircle, CheckCircle2 } from "lucide-react";

const styles = {
  error: { box: "bg-danger-soft text-danger", Icon: AlertCircle },
  success: { box: "bg-success-soft text-success", Icon: CheckCircle2 },
};

export default function Alert({ type = "error", children }) {
  const { box, Icon } = styles[type];
  return (
    <div role={type === "error" ? "alert" : "status"} className={`flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm font-medium ${box}`}>
      <Icon className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
