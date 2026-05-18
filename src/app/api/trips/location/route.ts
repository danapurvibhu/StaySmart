import { NextResponse } from "next/server";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({
  busId: z.string(),
  tripId: z.string().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  speedKph: z.number().optional(),
  heading: z.number().optional(),
  etaMinutes: z.number().int().optional()
});

export async function POST(request: Request) {
  const user = await requireUser([UserRole.DRIVER, UserRole.ADMIN]);
  const input = schema.parse(await request.json());

  const location = await prisma.busLocation.create({
    data: {
      ...input,
      driverId: user.id
    }
  });

  return NextResponse.json(location);
}
