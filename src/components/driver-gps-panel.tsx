"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getSocket } from "@/lib/socket";
import { Button } from "./ui/button";

export function DriverGpsPanel({ busId, tripId }: { busId?: string; tripId?: string }) {
  const [tracking, setTracking] = useState(false);

  useEffect(() => {
    if (!tracking || !busId || !navigator.geolocation) return;

    const interval = window.setInterval(() => {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const payload = {
            busId,
            tripId,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            speedKph: position.coords.speed ? position.coords.speed * 3.6 : 0,
            heading: position.coords.heading ?? 0,
            etaMinutes: 8
          };
          await fetch("/api/trips/location", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          getSocket().emit("bus:location", payload);
        },
        () => toast.error("Location permission is required for live tracking"),
        { enableHighAccuracy: true }
      );
    }, 5000);

    return () => window.clearInterval(interval);
  }, [busId, tracking, tripId]);

  return (
    <div className="rounded-lg border border-border bg-white p-4 dark:bg-slate-950">
      <div className="font-semibold">Browser GPS sharing</div>
      <p className="mt-1 text-sm text-muted-foreground">Driver phone sends coordinates every 5 seconds using Socket.IO.</p>
      <Button className="mt-4" onClick={() => setTracking((value) => !value)} disabled={!busId}>
        {tracking ? "Stop live GPS" : "Start live GPS"}
      </Button>
    </div>
  );
}
