import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  await prisma.upvote.upsert({
    where: { issueId_userId: { issueId: id, userId: user.id } },
    update: {},
    create: { issueId: id, userId: user.id }
  });

  const count = await prisma.upvote.count({ where: { issueId: id } });
  return NextResponse.json({ issueId: id, count });
}
