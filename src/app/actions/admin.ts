"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const busSchema = z.object({
  name: z.string().min(2),
  registrationNo: z.string().min(3),
  capacity: z.coerce.number().int().min(1).max(120),
  routeId: z.string().optional()
});

const routeSchema = z.object({
  name: z.string().min(2),
  code: z.string().min(2).max(12),
  startPoint: z.string().min(2),
  endPoint: z.string().min(2)
});

export async function createBus(formData: FormData) {
  await requireUser([UserRole.ADMIN]);
  const input = busSchema.parse(Object.fromEntries(formData));
  await prisma.bus.upsert({
    where: { registrationNo: input.registrationNo },
    update: input,
    create: input
  });
  revalidatePath("/admin/buses");
}

export async function createRoute(formData: FormData) {
  await requireUser([UserRole.ADMIN]);
  const input = routeSchema.parse(Object.fromEntries(formData));
  await prisma.route.upsert({
    where: { code: input.code.toUpperCase() },
    update: { ...input, code: input.code.toUpperCase() },
    create: { ...input, code: input.code.toUpperCase() }
  });
  revalidatePath("/admin/buses");
}
