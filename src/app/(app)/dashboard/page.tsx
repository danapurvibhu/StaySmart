import Link from "next/link";
import { ArrowUpRight, Plus, RadioTower, Route } from "lucide-react";
import { IssueBoard } from "@/components/issue-board";
import { KpiGrid } from "@/components/kpi-grid";
import { MotionPanel } from "@/components/motion-panel";
import { RealtimeNotifications } from "@/components/realtime-notifications";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/data";

export default async function DashboardPage() {
  const user = await requireUser();
  const data = await getDashboardData(user);

  return (
    <MotionPanel className="space-y-6">
      <section className="overflow-hidden rounded-lg border border-slate-900 bg-slate-950 text-white shadow-soft">
        <div className="grid gap-6 p-6 md:grid-cols-[1fr_320px] md:items-center lg:p-8">
          <div>
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-cyan-100">
              <RadioTower size={14} />
              Live campus intelligence
            </div>
            <h1 className="max-w-3xl text-4xl font-bold tracking-normal lg:text-5xl">Campus operations command center</h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">
              Report issues, track work, monitor transport, and keep every campus team moving from one live workspace.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <span className="rounded-md bg-white/10 px-3 py-2">AI triage</span>
              <span className="rounded-md bg-white/10 px-3 py-2">Realtime votes</span>
              <span className="rounded-md bg-white/10 px-3 py-2">Transit feed</span>
            </div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-4">
            <div className="text-sm font-semibold text-cyan-100">Today's pulse</div>
            <div className="mt-4 space-y-3 text-sm text-slate-200">
              <div className="flex items-center justify-between"><span>Open response queue</span><strong>Live</strong></div>
              <div className="flex items-center justify-between"><span>Campus routes</span><strong>Tracked</strong></div>
              <div className="flex items-center justify-between"><span>Demo mode</span><strong>On</strong></div>
            </div>
            <div className="mt-5 flex gap-2">
              <Link href="/issues/new">
                <Button>
                  <Plus size={18} />
                  Report
                </Button>
              </Link>
              <Link href="/buses">
                <Button variant="secondary">
                  <Route size={18} />
                  Transit
                </Button>
              </Link>
              <Link href="/admin">
                <Button variant="ghost" className="text-white hover:bg-white/10">
                  <ArrowUpRight size={18} />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <KpiGrid items={data.kpis} />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <IssueBoard issues={data.issues} title="Student issue board" />
        <Card className="border-white/70 bg-white/90 backdrop-blur">
          <CardHeader className="bg-cyan-50/70">
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <RealtimeNotifications initial={data.notifications} />
          </CardContent>
        </Card>
      </div>
    </MotionPanel>
  );
}
