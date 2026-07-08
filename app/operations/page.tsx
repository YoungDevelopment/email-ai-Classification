"use client";

import { TicketsView } from "@/components/tickets-view";

export default function OperationsPage() {
  return (
    <TicketsView
      title="Operations Queue"
      description="Track operational follow-up items created from classified response activity."
      fixedFilters={{ escalation: "Operations" }}
      hideFilters={["escalation"]}
    />
  );
}
