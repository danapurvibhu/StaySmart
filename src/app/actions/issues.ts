"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { IssuePriority, IssueStatus, UserRole } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { categorizeIssue } from "@/lib/ai/categorize";
import { prisma } from "@/lib/prisma";

const issueSchema = z.object({
  title: z.string().min(5),
  description: z.string().min(10),
  roomNumber: z.string().min(2),
  buildingName: z.string().min(2),
  category: z.string().optional(),
  imageUrl: z.string().url().optional().or(z.literal("")),
  imagePublicId: z.string().optional(),
  isAnonymous: z.coerce.boolean().default(false)
});

export async function createIssue(_: unknown, formData: FormData) {
  const user = await requireUser([UserRole.STUDENT, UserRole.ADMIN]);
  const input = issueSchema.parse(Object.fromEntries(formData));
  const ai = await categorizeIssue(input);
  const department = await prisma.department.findFirst({ where: { name: ai.department } });
  const room = await prisma.room.findUnique({ where: { roomNumber: input.roomNumber } });

  const issue = await prisma.issue.create({
    data: {
      title: input.title,
      description: input.description,
      roomNumber: input.roomNumber,
      buildingName: input.buildingName,
      category: input.category || ai.category,
      imageUrl: input.imageUrl || undefined,
      imagePublicId: input.imagePublicId || undefined,
      isAnonymous: input.isAnonymous,
      reporterId: input.isAnonymous ? undefined : user.id,
      departmentId: department?.id,
      roomId: room?.id,
      priority: ai.priority,
      aiCategory: ai.category,
      aiDepartment: ai.department,
      aiUrgency: ai.priority,
      aiConfidence: ai.confidence,
      aiExplanation: ai.explanation
    }
  });

  revalidatePath("/dashboard");
  revalidatePath("/admin/issues");
  return { ok: true, id: issue.id, issue };
}

export async function updateIssueStatus(formData: FormData) {
  const user = await requireUser([UserRole.ADMIN]);
  const issueId = String(formData.get("issueId"));
  const status = z.nativeEnum(IssueStatus).parse(formData.get("status"));
  const note = String(formData.get("note") ?? "");
  const fixProofImageUrl = String(formData.get("fixProofImageUrl") ?? "");
  const fixProofPublicId = String(formData.get("fixProofPublicId") ?? "");
  const departmentId = String(formData.get("departmentId") ?? "");

  await prisma.issue.update({
    where: { id: issueId },
    data: {
      status,
      fixedAt: status === IssueStatus.FIXED ? new Date() : null,
      fixProofImageUrl: fixProofImageUrl || undefined,
      fixProofPublicId: fixProofPublicId || undefined,
      departmentId: departmentId || undefined,
      adminNotes: note
        ? {
            create: {
              body: note,
              adminId: user.id
            }
          }
        : undefined
    }
  });

  revalidatePath("/admin/issues");
  revalidatePath(`/issues/${issueId}`);
}

export async function upvoteIssue(issueId: string) {
  const user = await requireUser([UserRole.STUDENT, UserRole.ADMIN]);
  await prisma.upvote.upsert({
    where: { issueId_userId: { issueId, userId: user.id } },
    update: {},
    create: { issueId, userId: user.id }
  });
  revalidatePath("/dashboard");
}
