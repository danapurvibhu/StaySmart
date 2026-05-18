"use client";

import { useEffect, useMemo, useState } from "react";
import { GoogleMap, MarkerF, PolylineF, useJsApiLoader } from "@react-google-maps/api";
import { getSocket } from "@/lib/socket";
import { StatusBadge } from "./status-badge";

export type Bus = {
  id: string;
  tripId?: string;
  name: string;
  registrationNo: string;
  route: string;
  driver: string;
  status: string;
  latitude: number;
  longitude: number;
  speedKph?: number | null;
  etaMinutes?: number | null;
  updatedAt?: string;
  stops: Array<{ name: string; latitude: number; longitude: number }>;
};

export function BusMap({ buses, admin = false }: { buses: Bus[]; admin?: boolean }) {
  const [liveBuses, setLiveBuses] = useState(buses);
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ""
  });
  const center = useMemo(() => ({ lat: liveBuses[0]?.latitude ?? 28.616, lng: liveBuses[0]?.longitude ?? 77.212 }), [liveBuses]);

  useEffect(() => {
    const socket = getSocket();
    socket.on("bus:location", (payload: { busId: string; latitude: number; longitude: number; speedKph?: number; etaMinutes?: number }) => {
      setLiveBuses((current) =>
        current.map((bus) =>
          bus.id === payload.busId
            ? { ...bus, latitude: payload.latitude, longitude: payload.longitude, speedKph: payload.speedKph, etaMinutes: payload.etaMinutes, updatedAt: "just now" }
            : bus
        )
      );
    });
    return () => {
      socket.off("bus:location");
    };
  }, []);

  if (!process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY) {
    return <div className="rounded-lg border border-border bg-muted p-6 text-sm text-muted-foreground">Add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to render the live Google map.</div>;
  }

  if (!isLoaded) {
    return <div className="rounded-lg border border-border bg-muted p-6 text-sm text-muted-foreground">Loading Google Maps...</div>;
  }

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      <GoogleMap center={center} zoom={15} mapContainerClassName="min-h-[440px] w-full rounded-lg">
        {liveBuses.map((bus) => (
          <MarkerF key={bus.id} position={{ lat: bus.latitude, lng: bus.longitude }} title={`${bus.name} · ETA ${bus.etaMinutes ?? 0}m`} />
        ))}
        {liveBuses.map((bus) =>
          bus.stops.length ? (
            <PolylineF key={`${bus.id}-route`} path={bus.stops.map((stop) => ({ lat: stop.latitude, lng: stop.longitude }))} options={{ strokeColor: "#0f766e", strokeWeight: 4 }} />
          ) : null
        )}
      </GoogleMap>
      <div className="space-y-3">
        {liveBuses.map((bus) => (
          <div key={bus.id} className="rounded-lg border border-border bg-white p-4 dark:bg-slate-950">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-semibold">{bus.name}</div>
                <div className="text-sm text-muted-foreground">{bus.registrationNo}</div>
              </div>
              <StatusBadge value={bus.status} />
            </div>
            <div className="mt-3 text-sm text-muted-foreground">{bus.route}</div>
            <div className="mt-2 text-sm">Driver: {bus.driver}</div>
            <div className="mt-2 text-sm font-semibold">{bus.etaMinutes ?? 0} min ETA · {bus.speedKph ?? 0} km/h</div>
            {admin ? <div className="mt-2 text-xs text-muted-foreground">Last update: {bus.updatedAt ?? "live"}</div> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
