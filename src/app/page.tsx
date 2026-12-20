"use client";

import { AppShell } from "@/components/AppShell";
import { ChatInterface } from "@/components/ChatInterface";

export default function HomePage() {
  return (
    <AppShell>
      <ChatInterface />
    </AppShell>
  );
}
