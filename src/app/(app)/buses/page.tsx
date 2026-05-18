import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BusMapClient } from "@/components/bus-map-client";
import { requireUser } from "@/lib/auth";
import { getBusFeed } from "@/lib/data";

export default async function BusesPage() {
  await requireUser();
  const buses = await getBusFeed();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">Campus Transit AI</h1>
        <p className="mt-2 text-sm text-muted-foreground">Live campus shuttle positions from driver GPS pings.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Campus fleet</CardTitle></CardHeader>
        <CardContent>
          <BusMapClient buses={buses} />
        </CardContent>
      </Card>
    </div>
  );
}
