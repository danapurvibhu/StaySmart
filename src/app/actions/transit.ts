"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { TripStatus, UserRole } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const tripSchema = z.object({
  busId: z.string().min(1)
});

export async function startTrip(formData: FormData) {
  const user = await requireUser([UserRole.DRIVER, UserRole.ADMIN]);
  const input = tripSchema.parse(Object.fromEntries(formData));
  await prisma.trip.create({
    data: {
      busId: input.busId,
      driverId: user.id,
      status: TripStatus.ACTIVE,
      startedAt: new Date()
    }
  });
  revalidatePath("/driver");
}

export async function stopTrip(formData: FormData) {
  await requireUser([UserRole.DRIVER, UserRole.ADMIN]);
  const tripId = String(formData.get("tripId"));
  await prisma.trip.update({
    where: { id: tripId },
    data: { status: TripStatus.COMPLETED, stoppedAt: new Date() }
  });
  revalidatePath("/driver");
}

export async function updateTripStatus(formData: FormData) {
  await requireUser([UserRole.DRIVER, UserRole.ADMIN]);
  const tripId = String(formData.get("tripId"));
  const status = z.nativeEnum(TripStatus).parse(formData.get("status"));
  const delayReason = String(formData.get("delayReason") ?? "");
  await prisma.trip.update({
    where: { id: tripId },
    data: { status, delayReason: delayReason || undefined }
  });
  revalidatePath("/driver");
  revalidatePath("/buses");
}
