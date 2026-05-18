import { UserRole } from "@prisma/client";
import { IssueBoard } from "@/components/issue-board";
import { requireUser } from "@/lib/auth";
import { getAllIssues } from "@/lib/data";

export default async function AdminIssuesPage() {
  await requireUser([UserRole.ADMIN]);
  const issues = await getAllIssues();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">Issue queue</h1>
        <p className="mt-2 text-sm text-muted-foreground">Triage, assign, and monitor issue resolution across campus departments.</p>
      </div>
      <IssueBoard issues={issues} title="Admin issue queue" admin />
    </div>
  );
}
