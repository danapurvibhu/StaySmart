"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getSocket } from "@/lib/socket";

type NotificationItem = {
  id: string;
  title: string;
  body: string;
};

export function RealtimeNotifications({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);

  useEffect(() => {
    const socket = getSocket();
    socket.on("notification:new", (item: NotificationItem) => {
      setItems((current) => [item, ...current].slice(0, 8));
      toast.info(item.title, { description: item.body });
    });
    socket.on("issue:update", (payload: { title?: string; status?: string }) => {
      toast.success("Issue updated", { description: `${payload.title ?? "Issue"} is now ${payload.status ?? "updated"}` });
    });
    return () => {
      socket.off("notification:new");
      socket.off("issue:update");
    };
  }, []);

  return (
    <div id="notifications" className="space-y-3">
      {items.map((item) => (
        <div key={item.id} className="rounded-md border border-border bg-white p-4 dark:bg-slate-950">
          <div className="text-sm font-semibold">{item.title}</div>
          <div className="mt-1 text-sm text-muted-foreground">{item.body}</div>
        </div>
      ))}
    </div>
  );
}
