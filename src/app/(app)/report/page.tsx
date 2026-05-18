import { IssueForm } from "@/components/issue-form";
import { requireUser } from "@/lib/auth";
import { getRoomPrefill } from "@/lib/data";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ room?: string }> }) {
  await requireUser();
  const { room } = await searchParams;
  const prefill = room ? await getRoomPrefill(room) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-normal">QR-based reporting</h1>
        <p className="mt-2 text-sm text-muted-foreground">Room and building fields are prefilled from the QR code URL.</p>
      </div>
      <IssueForm prefill={prefill} />
    </div>
  );
}
