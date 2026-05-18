import { cn, formatEnum } from "@/lib/utils";

const statusStyles: Record<string, string> = {
  PENDING: "bg-blue-50 text-blue-700",
  IN_PROGRESS: "bg-amber-50 text-amber-700",
  FIXED: "bg-emerald-50 text-emerald-700",
  ESCALATED: "bg-red-50 text-red-700",
  LOW: "bg-slate-100 text-slate-700",
  MEDIUM: "bg-blue-50 text-blue-700",
  HIGH: "bg-orange-50 text-orange-700",
  URGENT: "bg-red-50 text-red-700",
  ACTIVE: "bg-emerald-50 text-emerald-700",
  IDLE: "bg-slate-100 text-slate-700",
  COMPLETED: "bg-emerald-50 text-emerald-700",
  CANCELLED: "bg-red-50 text-red-700",
  DELAYED: "bg-amber-50 text-amber-700",
  OFFLINE: "bg-slate-100 text-slate-700",
  MAINTENANCE: "bg-violet-50 text-violet-700"
};

export function StatusBadge({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", statusStyles[value] ?? "bg-slate-100 text-slate-700", className)}>
      {formatEnum(value)}
    </span>
  );
}
