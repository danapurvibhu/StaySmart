import { UserRole } from "@prisma/client";
import { startTrip, stopTrip, updateTripStatus } from "@/app/actions/transit";
import { DriverGpsPanel } from "@/components/driver-gps-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { requireUser } from "@/lib/auth";
import { getAdminLookups, getBusFeed } from "@/lib/data";

export default async function DriverPage() {
  await requireUser([UserRole.DRIVER, UserRole.ADMIN]);
  const [buses, lookups] = await Promise.all([getBusFeed(), getAdminLookups()]);
  const currentBus = buses[0];
  const currentTripId = currentBus && "tripId" in currentBus ? currentBus.tripId : undefined;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">Driver console</h1>
        <p className="mt-2 text-sm text-muted-foreground">Start trips, update delay status, and share browser GPS every 5 seconds.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Trip controls</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <form action={startTrip} className="space-y-3">
              <Label>Assigned bus</Label>
              <select name="busId" defaultValue={currentBus?.id} className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm dark:bg-slate-950">
                {lookups.buses.map((bus) => (
                  <option key={bus.id} value={bus.id}>{bus.name}</option>
                ))}
                {!lookups.buses.length && currentBus ? <option value={currentBus.id}>{currentBus.name}</option> : null}
              </select>
              <Button type="submit">Start trip</Button>
            </form>

            {currentTripId ? (
              <>
                <form action={updateTripStatus} className="space-y-3">
                  <input type="hidden" name="tripId" value={currentTripId} />
                  <Label>Status</Label>
                  <select name="status" className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm dark:bg-slate-950">
                    <option value="ACTIVE">Active</option>
                    <option value="DELAYED">Delayed</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  <Input name="delayReason" placeholder="Delay reason" />
                  <Button type="submit" variant="secondary">Update trip</Button>
                </form>
                <form action={stopTrip}>
                  <input type="hidden" name="tripId" value={currentTripId} />
                  <Button type="submit" variant="danger">Stop trip</Button>
                </form>
              </>
            ) : null}
          </CardContent>
        </Card>

        <DriverGpsPanel busId={currentBus?.id} tripId={currentTripId} />
      </div>
    </div>
  );
}
