import type { IssuePriority, UserRole } from "@prisma/client";

export type SessionUser = {
  id: string;
  clerkId: string;
  email: string;
  fullName: string;
  role: UserRole;
  departmentId?: string | null;
};

export type IssueInput = {
  title: string;
  description: string;
  roomNumber: string;
  buildingName: string;
  category?: string;
};

export type AiIssueResult = {
  category: string;
  priority: IssuePriority;
  department: string;
  confidence: number;
  explanation: string;
};
