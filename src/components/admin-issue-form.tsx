"use client";

import { useState } from "react";
import { toast } from "sonner";
import { updateIssueStatus } from "@/app/actions/issues";
import { getSocket } from "@/lib/socket";
import { Button } from "./ui/button";
import { Input, Label, Textarea } from "./ui/input";

export function AdminIssueForm({ issueId, departments }: { issueId: string; departments: Array<{ id: string; name: string }> }) {
  const [proof, setProof] = useState<{ url: string; publicId: string } | null>(null);

  async function upload(file: File) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "campusfix-ai/fix-proof");
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) return toast.error(data.error ?? "Proof upload failed");
    setProof({ url: data.url, publicId: data.publicId });
    toast.success("Fix proof uploaded");
  }

  return (
    <form
      action={async (formData) => {
        await updateIssueStatus(formData);
        getSocket().emit("issue:update", { id: issueId, status: formData.get("status") });
        toast.success("Issue updated");
      }}
      className="space-y-4"
    >
      <input type="hidden" name="issueId" value={issueId} />
      <input type="hidden" name="fixProofImageUrl" value={proof?.url ?? ""} />
      <input type="hidden" name="fixProofPublicId" value={proof?.publicId ?? ""} />
      <div className="space-y-2">
        <Label>Status</Label>
        <select name="status" className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm dark:bg-slate-950">
          <option value="PENDING">Pending</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="FIXED">Fixed</option>
          <option value="ESCALATED">Escalated</option>
        </select>
      </div>
      <div className="space-y-2">
        <Label>Department</Label>
        <select name="departmentId" className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm dark:bg-slate-950">
          <option value="">Keep current</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>{department.name}</option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label>Admin notes</Label>
        <Textarea name="note" placeholder="Add internal admin note" />
      </div>
      <div className="space-y-2">
        <Label>Fix proof image</Label>
        <Input type="file" accept="image/*" onChange={(event) => event.target.files?.[0] && upload(event.target.files[0])} />
      </div>
      <Button type="submit">Update issue</Button>
    </form>
  );
}
