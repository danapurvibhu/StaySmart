import { Activity, Clock3, RadioTower, ShieldCheck } from "lucide-react";

const icons = [Activity, ShieldCheck, Clock3, RadioTower];

export function KpiGrid({ items }: { items: Array<{ label: string; value: string; trend: string }> }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item, index) => {
        const Icon = icons[index % icons.length];
        return (
          <div key={item.label} className="rounded-lg border border-white/70 bg-white/85 p-4 shadow-soft backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="text-sm font-medium text-muted-foreground">{item.label}</div>
              <div className="grid size-10 place-items-center rounded-md bg-cyan-50 text-primary">
                <Icon size={18} />
              </div>
            </div>
            <div className="mt-4 text-3xl font-bold tracking-normal">{item.value}</div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-2/3 rounded-full bg-primary" />
            </div>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">{item.trend}</div>
          </div>
        );
      })}
    </div>
  );
}
