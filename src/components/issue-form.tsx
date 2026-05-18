"use client";

import { useActionState, useState } from "react";
import { ImagePlus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createIssue } from "@/app/actions/issues";
import { getSocket } from "@/lib/socket";
import { Button } from "./ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Input, Label, Textarea } from "./ui/input";

type Prefill = {
  roomNumber?: string;
  buildingName?: string;
};

export function IssueForm({ prefill }: { prefill?: Prefill | null }) {
  const [state, action, pending] = useActionState(createIssue, null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [image, setImage] = useState<{ url: string; publicId: string } | null>(null);

  async function upload(file: File) {
    setUploadProgress(20);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("folder", "campusfix-ai/issues");
    setUploadProgress(55);
    const response = await fetch("/api/upload", { method: "POST", body: formData });
    const data = await response.json();
    if (!response.ok) {
      setUploadProgress(0);
      toast.error(data.error ?? "Image upload failed");
      return;
    }
    setImage({ url: data.url, publicId: data.publicId });
    setUploadProgress(100);
    toast.success("Image uploaded");
  }

  if (state?.ok && state.issue) {
    getSocket().emit("issue:update", state.issue);
    getSocket().emit("notification:new", {
      id: state.id,
      title: "New issue reported",
      body: `${state.issue.title} was routed by CAMPUSFIX AI.`
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Issue details</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={action} className="space-y-5">
          <input type="hidden" name="imageUrl" value={image?.url ?? ""} />
          <input type="hidden" name="imagePublicId" value={image?.publicId ?? ""} />
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" name="title" placeholder="WiFi not working in hostel" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" placeholder="Describe the issue, impact, and how long it has been happening." required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="roomNumber">Room number</Label>
              <Input id="roomNumber" name="roomNumber" defaultValue={prefill?.roomNumber ?? ""} placeholder="CSE-LAB-3" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="buildingName">Building</Label>
              <Input id="buildingName" name="buildingName" defaultValue={prefill?.buildingName ?? ""} placeholder="Computer Science Block" required />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input id="category" name="category" placeholder="Optional; AI can detect this" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="image">Image</Label>
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted text-sm text-muted-foreground">
              <ImagePlus size={24} />
              <span className="mt-2">{image ? "Image ready" : "Upload issue image"}</span>
              <input id="image" type="file" accept="image/*" className="hidden" onChange={(event) => event.target.files?.[0] && upload(event.target.files[0])} />
            </label>
            {uploadProgress > 0 ? <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${uploadProgress}%` }} /></div> : null}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="isAnonymous" value="true" className="size-4" />
            Report anonymously
          </label>
          <Button type="submit" disabled={pending}>
            <Sparkles size={18} />
            {pending ? "Submitting..." : "Submit with AI categorization"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
