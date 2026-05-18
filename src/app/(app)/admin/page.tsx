import Link from "next/link";
import { Bus, ClipboardList, Users } from "lucide-react";
import { UserRole } from "@prisma/client";
import { KpiGrid } from "@/components/kpi-grid";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getAdminLookups, getDashboardData } from "@/lib/data";

export default async function AdminPage() {
  const user = await requireUser([UserRole.ADMIN]);
  const [dashboard, lookups] = await Promise.all([getDashboardData(user), getAdminLookups()]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-normal">Admin management</h1>
          <p className="mt-2 text-sm text-muted-foreground">Manage operational queues, teams, departments, and campus transport.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/issues">
            <Button>
              <ClipboardList size={18} />
              Issues
            </Button>
          </Link>
          <Link href="/admin/buses">
            <Button variant="secondary">
              <Bus size={18} />
              Buses
            </Button>
          </Link>
        </div>
      </div>
      <KpiGrid items={dashboard.kpis} />
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>Departments</CardTitle></CardHeader>
          <CardContent className="text-3xl font-bold">{lookups.departments.length || 4}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Drivers</CardTitle></CardHeader>
          <CardContent className="text-3xl font-bold">{lookups.drivers.length || 1}</CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Routes</CardTitle></CardHeader>
          <CardContent className="flex items-center gap-3 text-3xl font-bold">
            <Users size={24} />
            {lookups.routes.length || 2}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
