"use client";

import dynamic from "next/dynamic";
import type { Bus } from "@/components/bus-map";

const BusMap = dynamic(() => import("@/components/bus-map").then((mod) => mod.BusMap), { ssr: false });

export function BusMapClient({ buses, admin = false }: { buses: Bus[]; admin?: boolean }) {
  return <BusMap buses={buses} admin={admin} />;
}
