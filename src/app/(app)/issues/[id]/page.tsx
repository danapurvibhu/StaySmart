import { notFound } from "next/navigation";
import { UserRole } from "@prisma/client";
import { AdminIssueForm } from "@/components/admin-issue-form";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireUser } from "@/lib/auth";
import { getAdminLookups, getIssueById } from "@/lib/data";
import { demoIssues } from "@/lib/demo-data";

export default async function IssueDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const issue = await getIssueById(id);
  const demo = demoIssues.find((item) => item.id === id);
  const departments =
    user.role === UserRole.ADMIN
      ? (await getAdminLookups()).departments.map((department) => ({ id: department.id, name: department.name }))
      : [];

  if (!issue && !demo) {
    notFound();
  }

  const title = issue?.title ?? demo!.title;
  const status = issue?.status ?? demo!.status;
  const priority = issue?.priority ?? demo!.priority;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">{title}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <StatusBadge value={status} />
          <StatusBadge value={priority} />
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Issue timeline</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="text-sm font-semibold">Category</div>
            <div className="text-sm text-muted-foreground">{issue?.category ?? demo!.category}</div>
          </div>
          <div>
            <div className="text-sm font-semibold">Location</div>
            <div className="text-sm text-muted-foreground">{issue?.buildingName ?? demo!.buildingName} · {issue?.roomNumber ?? demo!.roomNumber}</div>
          </div>
          {issue?.aiExplanation ? (
            <div>
              <div className="text-sm font-semibold">AI triage</div>
              <div className="text-sm text-muted-foreground">
                {issue.aiExplanation} Department: {issue.aiDepartment}. Confidence: {Math.round((issue.aiConfidence ?? 0) * 100)}%
              </div>
            </div>
          ) : null}
          <div className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
            {issue?.description ?? "Demo issue loaded. Connect PostgreSQL for full details and comments."}
          </div>
        </CardContent>
      </Card>
      {user.role === UserRole.ADMIN && issue ? (
        <Card>
          <CardHeader><CardTitle>Admin controls</CardTitle></CardHeader>
          <CardContent>
            <AdminIssueForm issueId={issue.id} departments={departments} />
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
