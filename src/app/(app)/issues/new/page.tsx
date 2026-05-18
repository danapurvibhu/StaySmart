import { IssueForm } from "@/components/issue-form";
import { requireUser } from "@/lib/auth";
import { UserRole } from "@prisma/client";

export default async function NewIssuePage() {
  await requireUser([UserRole.STUDENT, UserRole.ADMIN]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">Report a campus issue</h1>
        <p className="mt-2 text-sm text-muted-foreground">AI triage will suggest category, priority, and routing after submission.</p>
      </div>
      <IssueForm />
    </div>
  );
}
