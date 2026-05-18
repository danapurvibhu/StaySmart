import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ body: z.string().min(2).max(800) });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const input = schema.parse(await request.json());

  const comment = await prisma.comment.create({
    data: { issueId: id, userId: user.id, body: input.body },
    include: { user: true }
  });

  return NextResponse.json({
    id: comment.id,
    issueId: id,
    body: comment.body,
    author: comment.user.name,
    createdAt: comment.createdAt
  });
}
