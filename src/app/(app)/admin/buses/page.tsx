import { UserRole } from "@prisma/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BusMapClient } from "@/components/bus-map-client";
import { requireUser } from "@/lib/auth";
import { getBusFeed } from "@/lib/data";

export default async function AdminBusesPage() {
  await requireUser([UserRole.ADMIN]);
  const buses = await getBusFeed();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">Bus management</h1>
        <p className="mt-2 text-sm text-muted-foreground">Track live shuttle positions and route health.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Live fleet map</CardTitle></CardHeader>
        <CardContent>
          <BusMapClient buses={buses} admin />
        </CardContent>
      </Card>
    </div>
  );
}
