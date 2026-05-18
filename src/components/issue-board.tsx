"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { MapPin, MessageCircle, Search, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { getSocket } from "@/lib/socket";
import { StatusBadge } from "./status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

type IssueRow = {
  id: string;
  title: string;
  category: string;
  roomNumber: string;
  buildingName: string;
  priority: string;
  status: string;
  reporter?: string;
  upvotes: number;
  comments: number;
};

export function IssueBoard({ issues, title = "Issue Board", admin = false }: { issues: IssueRow[]; title?: string; admin?: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("ALL");
  const [rows, setRows] = useState(issues);

  const filtered = useMemo(
    () =>
      rows.filter((issue) => {
        const text = `${issue.title} ${issue.category} ${issue.roomNumber} ${issue.buildingName}`.toLowerCase();
        return text.includes(query.toLowerCase()) && (status === "ALL" || issue.status === status);
      }),
    [query, rows, status]
  );

  async function vote(issue: IssueRow) {
    const response = await fetch(`/api/issues/${issue.id}/vote`, { method: "POST" });
    if (!response.ok) return toast.error("Could not upvote issue");
    const data = await response.json();
    setRows((current) => current.map((item) => (item.id === issue.id ? { ...item, upvotes: data.count } : item)));
    getSocket().emit("issue:vote", data);
    toast.success("Upvote counted");
  }

  return (
    <Card className="overflow-hidden border-white/70 bg-white/90 backdrop-blur">
      <CardHeader className="bg-slate-950 text-white">
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <CardTitle>{title}</CardTitle>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 text-slate-400" size={16} />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} className="border-white/10 bg-white/10 pl-9 text-white placeholder:text-slate-400" placeholder="Search issues" />
            </div>
            <select className="h-10 rounded-md border border-white/10 bg-slate-900 px-3 text-sm text-white" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="ALL">All</option>
              <option value="PENDING">Pending</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="FIXED">Fixed</option>
              <option value="ESCALATED">Escalated</option>
            </select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {filtered.map((issue) => (
          <div key={issue.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-cyan-200 hover:shadow-soft dark:bg-slate-950">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <Link href={`/issues/${issue.id}`} className="font-semibold hover:text-primary">
                  {issue.title}
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <MapPin size={15} className="text-primary" />
                  <span>{issue.buildingName}</span>
                  <span>{issue.roomNumber}</span>
                  <span>{issue.category}</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <StatusBadge value={issue.status} />
                  <StatusBadge value={issue.priority} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="secondary" onClick={() => vote(issue)}>
                  <ThumbsUp size={16} />
                  {issue.upvotes}
                </Button>
                <Button variant="ghost">
                  <MessageCircle size={16} />
                  {issue.comments}
                </Button>
              </div>
            </div>
            {admin ? <div className="mt-3 text-xs text-muted-foreground">Reporter: {issue.reporter ?? "Anonymous"}</div> : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
