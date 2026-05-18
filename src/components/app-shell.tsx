import Link from "next/link";
import { Bell, Bus, ClipboardList, LayoutDashboard, ShieldCheck, Sparkles, UserRoundCog } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import type { SessionUser } from "@/lib/types";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ["STUDENT", "ADMIN", "DRIVER"] },
  { href: "/issues/new", label: "Report", icon: ClipboardList, roles: ["STUDENT", "ADMIN"] },
  { href: "/report", label: "QR Report", icon: ClipboardList, roles: ["STUDENT", "ADMIN"] },
  { href: "/buses", label: "Transit AI", icon: Bus, roles: ["STUDENT", "ADMIN", "DRIVER"] },
  { href: "/admin", label: "Admin", icon: ShieldCheck, roles: ["ADMIN"] },
  { href: "/driver", label: "Driver", icon: UserRoundCog, roles: ["DRIVER", "ADMIN"] }
];

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  const visibleNav = nav.filter((item) => item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-transparent">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-slate-950 p-5 text-white lg:block">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-md bg-cyan-400 text-sm font-bold text-slate-950">CF</div>
          <div>
            <div className="text-base font-bold">CAMPUSFIX AI</div>
            <div className="text-xs text-slate-400">Smart campus ops</div>
          </div>
        </Link>
        <div className="mt-6 rounded-lg border border-white/10 bg-white/5 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-200">
            <Sparkles size={14} />
            Demo command mode
          </div>
          <div className="mt-2 text-xs leading-5 text-slate-300">Live issue triage, transit monitoring, and admin tools in one workspace.</div>
        </div>
        <nav className="mt-7 space-y-1">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white">
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-white/70 bg-white/85 px-4 shadow-sm backdrop-blur dark:bg-slate-950/95 lg:px-8">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-primary">Live operations</div>
            <div className="text-sm text-muted-foreground">AI triage, realtime teams, campus mobility</div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/dashboard#notifications" className="grid size-10 place-items-center rounded-md border border-border bg-white shadow-sm transition hover:border-primary hover:text-primary">
              <Bell size={18} />
            </Link>
            <div className="hidden text-right sm:block">
              <div className="text-sm font-semibold">{user.fullName}</div>
              <div className="text-xs text-muted-foreground">{user.role}</div>
            </div>
            <div className="grid size-10 place-items-center rounded-md bg-slate-950 text-sm font-bold text-cyan-200">
              {user.fullName.slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
