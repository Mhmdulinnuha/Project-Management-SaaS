"use client";

import { useParams } from "next/navigation";

import { AppShell } from "@/components/AppShell";
import { ChatWorkspace } from "@/components/ChatWorkspace";

export default function ChatDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <AppShell>
      <ChatWorkspace activeConversationId={params.id} />
    </AppShell>
  );
}
